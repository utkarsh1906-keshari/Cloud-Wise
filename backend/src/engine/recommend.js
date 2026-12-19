import { DECISION_RULES } from '../../../config/cloudwise.config.js';

/**
 * Deterministic, explainable recommendation engine.
 * Always recommends exactly ONE service model (IaaS | PaaS | SaaS)
 * and exactly ONE deployment model (Public | Private | Hybrid | Community).
 *
 * All rule definitions are mirrored on the "How We Decide" page.
 */
export function recommendModels(workload, trafficStats, costs) {
  const { osControlRequired, dataOnCampus, sharedCommunity } = workload;
  const { avgRps, peakRps, peakToAverageRatio } = trafficStats;

  const saasOption = costs.options.find((o) => o.id === 'saas');
  const cheapestServerCost = Math.min(
    ...costs.options
      .filter((o) => o.id === 'on-demand-iaas' || o.id === 'reserved-iaas' || o.id === 'paas')
      .map((o) => o.totalCost)
  );

  // ---- SERVICE MODEL (first matching rule S1..S5 wins) ----
  let serviceRuleId;
  let serviceModel;
  const serviceReasons = [];

  if (osControlRequired) {
    serviceRuleId = 'S1';
    serviceModel = 'IaaS';
    serviceReasons.push(
      'OS-level control is required, so you need full virtual machine access (root/kernel/runtime configuration) that only IaaS provides.'
    );
  } else if (peakRps <= 70 && saasOption.totalCost <= cheapestServerCost) {
    serviceRuleId = 'S2';
    serviceModel = 'SaaS';
    serviceReasons.push(
      `Peak traffic (${peakRps} req/s) is light and SaaS (₹${saasOption.totalCost.toLocaleString('en-IN')}/mo) is cheaper than or equal to the lowest self-managed cloud option (₹${cheapestServerCost.toLocaleString('en-IN')}/mo).`
    );
    serviceReasons.push(
      'With no OS-level control needed, a turnkey SaaS model eliminates server patching and scaling operations.'
    );
  } else if (peakToAverageRatio >= 1.8) {
    serviceRuleId = 'S3';
    serviceModel = 'PaaS';
    serviceReasons.push(
      `Traffic is spiky (peak-to-average ratio ${peakToAverageRatio}×: ${peakRps} req/s peak vs ${avgRps} req/s avg).`
    );
    serviceReasons.push(
      'PaaS scales one managed instance at a time (150 req/s each) without managing OS updates or VM sizing manually.'
    );
  } else if (avgRps >= 140) {
    serviceRuleId = 'S4';
    serviceModel = 'IaaS';
    serviceReasons.push(
      `Baseline demand is consistently high and steady (${avgRps} req/s avg, peak-to-average ratio ${peakToAverageRatio}×).`
    );
    serviceReasons.push(
      'Reserved IaaS VMs give predictable performance and unlock a 40% discount across all 720 monthly hours.'
    );
  } else {
    serviceRuleId = 'S5';
    serviceModel = 'PaaS';
    serviceReasons.push(
      'No OS-level control is required and traffic is moderate for a typical early-stage application.'
    );
    serviceReasons.push(
      'PaaS reduces DevOps overhead while providing elastic pay-as-you-go scaling aligned with measured usage.'
    );
  }

  // ---- DEPLOYMENT MODEL (first matching rule D1..D4 wins) ----
  let deploymentRuleId;
  let deploymentModel;
  const deploymentReasons = [];

  if (dataOnCampus && peakToAverageRatio >= 2.2) {
    deploymentRuleId = 'D1';
    deploymentModel = 'Hybrid';
    deploymentReasons.push(
      'Data must stay on campus, requiring private infrastructure for sensitive storage and databases.'
    );
    deploymentReasons.push(
      `Because traffic is bursty (${peakToAverageRatio}× peak-to-average), a Hybrid cloud keeps data local while bursting stateless compute peaks to public cloud.`
    );
  } else if (dataOnCampus) {
    deploymentRuleId = 'D2';
    deploymentModel = 'Private';
    deploymentReasons.push(
      'Data must remain on campus with strict residency control.'
    );
    deploymentReasons.push(
      `Traffic variation is predictable (${peakToAverageRatio}× peak-to-average), so dedicated Private infrastructure avoids public cloud spillover.`
    );
  } else if (sharedCommunity) {
    deploymentRuleId = 'D3';
    deploymentModel = 'Community';
    deploymentReasons.push(
      'This workload is shared across partner institutions or a consortium with common compliance goals.'
    );
    deploymentReasons.push(
      'A Community cloud shares cost and governance across member organizations without fully open multi-tenancy.'
    );
  } else {
    deploymentRuleId = 'D4';
    deploymentModel = 'Public';
    deploymentReasons.push(
      'No on-campus data residency or consortium constraint applies.'
    );
    deploymentReasons.push(
      'Public cloud delivers pay-as-you-go pricing, zero upfront hardware CapEx, and instant elasticity for startups.'
    );
  }

  const matchedServiceRule = DECISION_RULES.serviceModel.find((r) => r.id === serviceRuleId);
  const matchedDeploymentRule = DECISION_RULES.deploymentModel.find((r) => r.id === deploymentRuleId);

  const cheapestPlanNote =
    costs.cheapestOptionId !== 'on-premise'
      ? `Lowest-cost option overall is ${costs.cheapestOptionLabel} at ₹${costs.cheapestMonthlyCost.toLocaleString('en-IN')}/mo.`
      : `Note: On-premise amortised cost (₹${costs.cheapestMonthlyCost.toLocaleString('en-IN')}/mo) is lowest on paper, though it requires ₹${costs.options.find((o) => o.id === 'on-premise').details.upfrontCapex.toLocaleString('en-IN')} upfront.`;

  const serviceTrace = DECISION_RULES.serviceModel.map((rule) => ({
    id: rule.id,
    model: rule.model,
    title: rule.title,
    matched: rule.id === serviceRuleId,
  }));

  const deploymentTrace = DECISION_RULES.deploymentModel.map((rule) => ({
    id: rule.id,
    model: rule.model,
    title: rule.title,
    matched: rule.id === deploymentRuleId,
  }));

  return {
    serviceModel,
    deploymentModel,
    serviceRule: matchedServiceRule,
    deploymentRule: matchedDeploymentRule,
    serviceReasons,
    deploymentReasons,
    costAdvisoryNote: cheapestPlanNote,
    trace: {
      serviceRules: serviceTrace,
      deploymentRules: deploymentTrace,
    },
  };
}
