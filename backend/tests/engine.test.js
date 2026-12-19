import test from 'node:test';
import assert from 'node:assert/strict';

import { RATE_CARD, SYSTEM_PARAMETERS, TRAFFIC_TEMPLATES } from '../../config/cloudwise.config.js';
import { calculateInstancesNeeded, simulateElasticity } from '../src/engine/elasticity.js';
import { calculateCosts } from '../src/engine/cost.js';
import { evaluateWorkload } from '../src/engine/index.js';
import { validateWorkload } from '../src/engine/validate.js';

function flatCurve(rps) {
  return Array.from({ length: 24 }, () => rps);
}

test('calculateInstancesNeeded enforces 70% target utilisation and minimum 1 instance', () => {
  // Small VM: 100 req/s * 0.70 = 70 req/s effective capacity
  assert.equal(calculateInstancesNeeded(0, 100), 1); // never below 1
  assert.equal(calculateInstancesNeeded(1, 100), 1);
  assert.equal(calculateInstancesNeeded(70, 100), 1);
  assert.equal(calculateInstancesNeeded(71, 100), 2);
  assert.equal(calculateInstancesNeeded(140, 100), 2);
  assert.equal(calculateInstancesNeeded(141, 100), 3);

  // PaaS: 150 req/s * 0.70 = 105 req/s effective capacity
  assert.equal(calculateInstancesNeeded(0, 150), 1);
  assert.equal(calculateInstancesNeeded(105, 150), 1);
  assert.equal(calculateInstancesNeeded(106, 150), 2);

  // Large VM / On-Premise: 400 req/s * 0.70 = 280 req/s effective capacity
  assert.equal(calculateInstancesNeeded(280, 400), 1);
  assert.equal(calculateInstancesNeeded(281, 400), 2);
});

test('simulateElasticity models 1-hour scale-up delay and reports every SLA breach hour', () => {
  const curve = flatCurve(50);
  curve[3] = 280; // jump from 1 inst (70 eff) to 4 inst (280 eff) -> breach at 03:00
  curve[4] = 280; // booted +3 arrived at 04:00 -> OK
  curve[5] = 420; // jump from 4 inst to 6 inst -> breach at 05:00
  curve[6] = 50; // immediate scale down -> OK

  const sim = simulateElasticity(curve, RATE_CARD.iaas.small, SYSTEM_PARAMETERS);

  assert.equal(sim.peakInstances, 6);
  assert.equal(sim.slaBreachCount, 2);
  assert.deepEqual(
    sim.slaBreachHours.map((b) => b.hour),
    [3, 5]
  );

  // Hour 3: required 4, active 1, shortfall 3
  assert.equal(sim.hourly[3].requiredInstances, 4);
  assert.equal(sim.hourly[3].actualInstances, 1);
  assert.equal(sim.hourly[3].shortfallInstances, 3);
  assert.equal(sim.hourly[3].isSlaBreach, true);

  // Hour 4: required 4, active 4 -> recovered
  assert.equal(sim.hourly[4].actualInstances, 4);
  assert.equal(sim.hourly[4].isSlaBreach, false);

  // Hour 5: required 6, active 4, shortfall 2
  assert.equal(sim.hourly[5].requiredInstances, 6);
  assert.equal(sim.hourly[5].actualInstances, 4);
  assert.equal(sim.hourly[5].shortfallInstances, 2);

  // Over-provisioning waste % matches (fixedPeak - required) / fixedPeak * 100
  const expectedRequiredHours = 21 * 1 + 4 + 4 + 6; // 35
  const expectedFixedPeakHours = 6 * 24; // 144
  assert.equal(sim.requiredDailyInstanceHours, expectedRequiredHours);
  assert.equal(sim.fixedPeakDailyInstanceHours, expectedFixedPeakHours);
  assert.equal(
    sim.overProvisioningWastePct,
    Math.round(((expectedFixedPeakHours - expectedRequiredHours) / expectedFixedPeakHours) * 10000) / 100
  );
  assert.equal(sim.moneySavedByScaling, (expectedFixedPeakHours - expectedRequiredHours) * 30 * 4);
});

test('cost engine matches exact ABES Cloud rate card for flat workload', () => {
  const workload = {
    users: 100,
    hourlyRps: flatCurve(70), // exactly 1 Small VM, 1 PaaS, 1 On-Prem server
    storageGb: 100,
    dataOutGb: 50,
    osControlRequired: false,
    dataOnCampus: false,
    sharedCommunity: false,
  };

  const costs = calculateCosts(workload, 70, RATE_CARD, SYSTEM_PARAMETERS);

  // Shared costs: 100 * ₹2 = ₹200 storage, 50 * ₹5 = ₹250 transfer
  assert.equal(costs.sharedCosts.storageCost, 200);
  assert.equal(costs.sharedCosts.transferCost, 250);

  const byId = Object.fromEntries(costs.options.map((o) => [o.id, o]));

  // On-demand IaaS Small: 1 inst * 24 * 30 * ₹4 = ₹2,880
  assert.equal(byId['on-demand-iaas'].computeCost, 2880);
  assert.equal(byId['on-demand-iaas'].totalCost, 2880 + 200 + 250);

  // Reserved IaaS Small: 1 inst * 720 * ₹4 * 0.60 = ₹1,728
  assert.equal(byId['reserved-iaas'].computeCost, 1728);
  assert.equal(byId['reserved-iaas'].totalCost, 1728 + 200 + 250);

  // PaaS: 1 inst * 24 * 30 * ₹6 = ₹4,320
  assert.equal(byId.paas.computeCost, 4320);
  assert.equal(byId.paas.totalCost, 4320 + 200 + 250);

  // SaaS: 100 users * ₹150 = ₹15,000
  assert.equal(byId.saas.computeCost, 15000);
  assert.equal(byId.saas.totalCost, 15000 + 200 + 250);

  // On-premise: 1 server * (240000/36 + 3000) = 9666.67
  assert.equal(byId['on-premise'].computeCost, 9666.67);
  assert.equal(byId['on-premise'].totalCost, 9666.67 + 200 + 250);

  // Mixed plan on flat curve should choose 1 reserved + 0 burst = ₹1,728
  assert.equal(costs.mixedPlan.details.reservedInstances, 1);
  assert.equal(costs.mixedPlan.details.peakOnDemandInstances, 0);
  assert.equal(costs.mixedPlan.computeCost, 1728);

  // On-premise running cost (3000 + 200 + 250 = 3450) > Reserved IaaS total (2178) => never breaks even
  assert.equal(costs.breakEven.breaksEvenWithinHorizon, false);
  assert.equal(costs.breakEven.breakEvenMonth, null);
});

test('mixed plan beats both pure on-demand and pure reserved on spiky traffic', () => {
  const spiky = [
    ...Array(20).fill(70), // base = 1 Small VM
    ...Array(4).fill(700), // spike = 10 Small VMs for 4 hrs/day
  ];
  const workload = {
    users: 500,
    hourlyRps: spiky,
    storageGb: 100,
    dataOutGb: 100,
    osControlRequired: false,
    dataOnCampus: false,
    sharedCommunity: false,
  };
  const costs = calculateCosts(workload, 700, RATE_CARD, SYSTEM_PARAMETERS);
  const byId = Object.fromEntries(costs.options.map((o) => [o.id, o]));

  assert.ok(costs.mixedPlan.totalCost <= byId['on-demand-iaas'].totalCost);
  assert.ok(costs.mixedPlan.totalCost <= byId['reserved-iaas'].totalCost);
  assert.ok(costs.mixedPlan.details.reservedInstances >= 1);
  assert.ok(costs.mixedPlan.details.peakOnDemandInstances >= 1);
});

test('break-even detects exact month when on-premise becomes cheaper than cloud', () => {
  // Very high steady load (1000 req/s) => cloud is much more expensive monthly than 4 servers' upkeep
  const workload = {
    users: 5000,
    hourlyRps: flatCurve(1000),
    storageGb: 200,
    dataOutGb: 200,
    osControlRequired: true,
    dataOnCampus: false,
    sharedCommunity: false,
  };
  const costs = calculateCosts(workload, 1000, RATE_CARD, SYSTEM_PARAMETERS);
  // Best Reserved IaaS selects Small VMs (15 * 4 * 0.6 * 720 = 25920) because finer bin-packing beats 4 Large VMs (27648)
  const reservedOpt = costs.options.find((o) => o.id === 'reserved-iaas');
  assert.equal(reservedOpt.details.vmSize, 'small');
  assert.equal(reservedOpt.computeCost, 25920);
  // On-Prem: 4 servers => 9,60,000 upfront + (4*3000 + 1400 = 13400)/mo
  // Advantage vs Reserved = (25920 + 1400) - 13400 = 13920/mo => theoretical break-even month 69
  assert.equal(costs.breakEven.monthlyOperatingAdvantage, 13920);
  assert.equal(costs.breakEven.breaksEvenWithinHorizon, false);
  assert.equal(costs.breakEven.theoreticalBreakEvenMonth, Math.ceil(960000 / 13920));
  // Against On-Demand IaaS (15 * 4 * 720 = 43200 + 1400 = 44600), breaks even within 48 months!
  assert.equal(costs.breakEven.onDemandBreakEvenMonth, Math.ceil(960000 / (44600 - 13400)));
  // Verify mathematical consistency across all 49 series points (Month 0..48)
  assert.equal(costs.breakEven.series.length, 49);
  assert.equal(costs.breakEven.series[0].cloudCumulative, 0);
  assert.equal(costs.breakEven.series[0].onPremCumulative, 960000);
});

test('recommendation engine is deterministic and covers all 3 service and 4 deployment models', () => {
  // 1. OS control -> IaaS
  const iaas = evaluateWorkload({
    users: 100,
    hourlyRps: flatCurve(100),
    storageGb: 50,
    dataOutGb: 50,
    osControlRequired: true,
    dataOnCampus: false,
  });
  assert.equal(iaas.ok, true);
  assert.equal(iaas.data.recommendation.serviceModel, 'IaaS');
  assert.equal(iaas.data.recommendation.deploymentModel, 'Public');

  // 2. Small team turnkey -> SaaS + Public
  const saas = evaluateWorkload({
    users: 8,
    hourlyRps: flatCurve(5),
    storageGb: 10,
    dataOutGb: 10,
    osControlRequired: false,
    dataOnCampus: false,
  });
  assert.equal(saas.ok, true);
  assert.equal(saas.data.recommendation.serviceModel, 'SaaS');
  assert.equal(saas.data.recommendation.deploymentModel, 'Public');

  // 3. Spiky + on campus -> PaaS + Hybrid
  const foodTemplate = TRAFFIC_TEMPLATES.find((t) => t.id === 'food-delivery');
  const hybrid = evaluateWorkload({
    users: 400,
    hourlyRps: foodTemplate.hourlyRps,
    storageGb: 200,
    dataOutGb: 200,
    osControlRequired: false,
    dataOnCampus: true,
  });
  assert.equal(hybrid.ok, true);
  assert.equal(hybrid.data.recommendation.serviceModel, 'PaaS');
  assert.equal(hybrid.data.recommendation.deploymentModel, 'Hybrid');

  // 4. Steady + on campus -> Private
  const priv = evaluateWorkload({
    users: 200,
    hourlyRps: flatCurve(160),
    storageGb: 200,
    dataOutGb: 100,
    osControlRequired: false,
    dataOnCampus: true,
  });
  assert.equal(priv.ok, true);
  assert.equal(priv.data.recommendation.serviceModel, 'IaaS');
  assert.equal(priv.data.recommendation.deploymentModel, 'Private');

  // 5. Shared consortium -> Community
  const community = evaluateWorkload({
    users: 200,
    hourlyRps: flatCurve(90),
    storageGb: 200,
    dataOutGb: 100,
    osControlRequired: false,
    dataOnCampus: false,
    sharedCommunity: true,
  });
  assert.equal(community.ok, true);
  assert.equal(community.data.recommendation.serviceModel, 'PaaS');
  assert.equal(community.data.recommendation.deploymentModel, 'Community');
});

test('validateWorkload rejects invalid, zero, negative, and wrong-length inputs', () => {
  // Negative users
  assert.equal(
    validateWorkload({ users: -5, hourlyRps: flatCurve(10), storageGb: 10, dataOutGb: 10 }).ok,
    false
  );
  // Zero users
  assert.equal(
    validateWorkload({ users: 0, hourlyRps: flatCurve(10), storageGb: 10, dataOutGb: 10 }).ok,
    false
  );
  // Wrong number of traffic entries
  assert.equal(
    validateWorkload({ users: 10, hourlyRps: [1, 2, 3], storageGb: 10, dataOutGb: 10 }).ok,
    false
  );
  // Negative RPS entry
  const badCurve = flatCurve(10);
  badCurve[12] = -1;
  assert.equal(
    validateWorkload({ users: 10, hourlyRps: badCurve, storageGb: 10, dataOutGb: 10 }).ok,
    false
  );
  // Negative storage & transfer
  assert.equal(
    validateWorkload({ users: 10, hourlyRps: flatCurve(10), storageGb: -1, dataOutGb: -5 }).ok,
    false
  );
  // Non-boolean flag
  assert.equal(
    validateWorkload({
      users: 10,
      hourlyRps: flatCurve(10),
      storageGb: 10,
      dataOutGb: 10,
      osControlRequired: 'yes',
    }).ok,
    false
  );
  // Zero RPS / storage / transfer IS valid (minimum 1 instance still enforced)
  const zeroTraffic = evaluateWorkload({
    users: 1,
    hourlyRps: flatCurve(0),
    storageGb: 0,
    dataOutGb: 0,
  });
  assert.equal(zeroTraffic.ok, true);
  assert.equal(zeroTraffic.data.elasticity.primary.minInstancesUsed, 1);
  assert.equal(zeroTraffic.data.costs.sharedCosts.storageCost, 0);
  assert.equal(zeroTraffic.data.costs.sharedCosts.transferCost, 0);
});

test('all built-in traffic templates evaluate cleanly without errors', () => {
  for (const tpl of TRAFFIC_TEMPLATES) {
    const result = evaluateWorkload({
      ...tpl.defaults,
      hourlyRps: tpl.hourlyRps,
      templateId: tpl.id,
    });
    assert.equal(result.ok, true, `Template ${tpl.id} failed validation`);
    assert.equal(result.data.elasticity.primary.hourly.length, 24);
    assert.equal(result.data.costs.options.length, 5);
  }
});
