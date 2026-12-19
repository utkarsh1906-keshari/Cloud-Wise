/**
 * CloudWise — Single Source of Truth Configuration
 *
 * All system parameters and fictional ABES Cloud rate card values from
 * Cloud Hackathon 2026 — Problem 2 (CloudWise) Page 1 live here.
 *
 * Change values ONLY in this file during live evaluation / viva.
 */

export const SYSTEM_PARAMETERS = Object.freeze({
  targetUtilisation: 0.7, // 70% per instance
  minInstances: 1, // Minimum 1 instance at every hour
  scaleUpDelayHours: 1, // New instance serves traffic only from the next hour
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720, // 24 * 30
  onPremiseAmortisationMonths: 36,
  breakEvenHorizonMonths: 48,
});

export const RATE_CARD = Object.freeze({
  currency: 'INR',
  currencySymbol: '₹',
  iaas: Object.freeze({
    small: Object.freeze({
      id: 'small',
      label: 'IaaS VM Small',
      spec: '2 vCPU, 4 GB RAM',
      hourlyRate: 4,
      capacityRps: 100,
    }),
    medium: Object.freeze({
      id: 'medium',
      label: 'IaaS VM Medium',
      spec: '4 vCPU, 8 GB RAM',
      hourlyRate: 8,
      capacityRps: 200,
    }),
    large: Object.freeze({
      id: 'large',
      label: 'IaaS VM Large',
      spec: '8 vCPU, 16 GB RAM',
      hourlyRate: 16,
      capacityRps: 400,
    }),
  }),
  reservedDiscount: 0.4, // 40% off on-demand rate
  reservedBillableHours: 720, // Charged for all 720 hours of the month
  paas: Object.freeze({
    label: 'PaaS App Instance',
    spec: 'Managed runtime, scales 1 instance at a time',
    hourlyRate: 6,
    capacityRps: 150,
  }),
  saas: Object.freeze({
    label: 'SaaS Subscription',
    spec: 'Per active user, unlimited request capacity',
    monthlyPerUser: 150,
  }),
  onPremise: Object.freeze({
    label: 'On-Premise Server',
    spec: 'Equivalent to VM Large (8 vCPU, 16 GB RAM)',
    oneTimeCost: 240000, // ₹2,40,000 over 36 months
    amortisationMonths: 36,
    monthlyPowerAndUpkeep: 3000, // ₹3,000 per month per server
    capacityRps: 400,
  }),
  storagePerGbMonth: 2, // ₹2 per GB-month
  dataTransferOutPerGb: 5, // ₹5 per GB
});

export const VALIDATION_LIMITS = Object.freeze({
  users: { min: 1, max: 1000000 },
  rps: { min: 0, max: 100000 },
  storageGb: { min: 0, max: 1000000 },
  dataOutGb: { min: 0, max: 1000000 },
  scenarioName: { min: 2, max: 120 },
  scenarioDescription: { max: 500 },
});

export const TRAFFIC_TEMPLATES = Object.freeze([
  {
    id: 'college-erp',
    name: 'College ERP',
    subtitle: 'Daytime lectures & exam result spike',
    description: 'Low overnight traffic, steady daytime load from 09:00–17:00, sharp spike at 11:00 and 15:00.',
    defaults: {
      users: 450,
      storageGb: 250,
      dataOutGb: 180,
      osControlRequired: false,
      dataOnCampus: true,
      sharedCommunity: false,
    },
    hourlyRps: [
      12, 8, 6, 5, 6, 15,
      40, 85, 160, 260, 310, 340,
      210, 195, 290, 320, 240, 165,
      120, 95, 70, 48, 30, 18,
    ],
  },
  {
    id: 'food-delivery',
    name: 'Food Delivery',
    subtitle: 'Sharp lunch & dinner peaks',
    description: 'Classic dual-peak consumer app: quiet mornings, lunch rush (12:00–14:00), heavy dinner peak (19:00–22:00).',
    defaults: {
      users: 600,
      storageGb: 400,
      dataOutGb: 650,
      osControlRequired: false,
      dataOnCampus: false,
      sharedCommunity: false,
    },
    hourlyRps: [
      45, 25, 15, 10, 12, 20,
      35, 65, 95, 110, 155, 280,
      420, 390, 210, 125, 110, 145,
      275, 480, 520, 380, 210, 95,
    ],
  },
  {
    id: 'startup-saas',
    name: 'Small Team Tool',
    subtitle: 'Light steady internal workload',
    description: 'Ideal for testing when a turnkey SaaS subscription beats managing your own cloud servers.',
    defaults: {
      users: 15,
      storageGb: 40,
      dataOutGb: 25,
      osControlRequired: false,
      dataOnCampus: false,
      sharedCommunity: false,
    },
    hourlyRps: [
      2, 1, 1, 1, 1, 2,
      5, 10, 22, 30, 34, 32,
      24, 28, 35, 32, 26, 18,
      10, 6, 4, 3, 2, 2,
    ],
  },
  {
    id: 'steady-api',
    name: 'Steady Enterprise API',
    subtitle: 'Consistent 24×7 custom workload',
    description: 'High, flat utilisation across all 24 hours with OS-level networking and security requirements.',
    defaults: {
      users: 320,
      storageGb: 800,
      dataOutGb: 900,
      osControlRequired: true,
      dataOnCampus: false,
      sharedCommunity: false,
    },
    hourlyRps: [
      230, 225, 220, 218, 225, 240,
      255, 265, 275, 280, 285, 278,
      270, 275, 282, 280, 268, 260,
      250, 248, 245, 240, 236, 232,
    ],
  },
  {
    id: 'campus-consortium',
    name: 'Partner Lab Network',
    subtitle: 'Shared multi-college community workload',
    description: 'Research and grading portal shared across ABES and partner institutions with common compliance.',
    defaults: {
      users: 280,
      storageGb: 500,
      dataOutGb: 300,
      osControlRequired: false,
      dataOnCampus: false,
      sharedCommunity: true,
    },
    hourlyRps: [
      15, 10, 8, 8, 12, 25,
      45, 80, 140, 195, 215, 200,
      150, 165, 210, 220, 180, 130,
      90, 65, 50, 35, 25, 18,
    ],
  },
]);

export const DECISION_RULES = Object.freeze({
  serviceModel: [
    {
      id: 'S1',
      model: 'IaaS',
      title: 'OS-level control required',
      condition: 'osControlRequired = true',
      summary: 'Custom kernels, system daemons, root SSH access, or bespoke networking require full virtual machines.',
    },
    {
      id: 'S2',
      model: 'SaaS',
      title: 'Turnkey subscription is cheaper & light-load',
      condition: 'osControlRequired = false AND peakRps ≤ 70 AND saasTotal ≤ cheapestServerTotal',
      summary: 'For small user counts and light request volume, per-user SaaS removes all infrastructure operations at equal or lower monthly cost.',
    },
    {
      id: 'S3',
      model: 'PaaS',
      title: 'Spiky traffic pattern benefits from elastic runtime',
      condition: 'osControlRequired = false AND peakToAverageRatio ≥ 1.8',
      summary: 'High peak-to-average variation favors managed PaaS instances that scale automatically with minimal operational overhead.',
    },
    {
      id: 'S4',
      model: 'IaaS',
      title: 'High steady baseline maximizes reserved VM value',
      condition: 'osControlRequired = false AND avgRps ≥ 140 AND peakToAverageRatio < 1.8',
      summary: 'Sustained high throughput runs most predictably and economically on dedicated VM capacity (especially reserved IaaS).',
    },
    {
      id: 'S5',
      model: 'PaaS',
      title: 'Managed default for typical startup apps',
      condition: 'All other workloads without OS-level control',
      summary: 'Early-stage teams move faster without patching operating systems; PaaS provides pay-as-you-go scaling out of the box.',
    },
  ],
  deploymentModel: [
    {
      id: 'D1',
      model: 'Hybrid',
      title: 'On-campus residency with bursty peaks',
      condition: 'dataOnCampus = true AND peakToAverageRatio ≥ 2.2',
      summary: 'Sensitive datasets stay on campus servers while rare high spikes burst to the public cloud instead of buying idle hardware.',
    },
    {
      id: 'D2',
      model: 'Private',
      title: 'Strict on-campus residency, predictable load',
      condition: 'dataOnCampus = true AND peakToAverageRatio < 2.2',
      summary: 'All data and compute remain inside dedicated on-campus infrastructure to satisfy institutional residency requirements.',
    },
    {
      id: 'D3',
      model: 'Community',
      title: 'Shared multi-institution consortium',
      condition: 'dataOnCampus = false AND sharedCommunity = true',
      summary: 'Resources and governance are shared across partner colleges or organizations with common security and compliance needs.',
    },
    {
      id: 'D4',
      model: 'Public',
      title: 'Standard startup cloud deployment',
      condition: 'dataOnCampus = false AND sharedCommunity = false',
      summary: 'Zero upfront CapEx, instant elasticity, and global reach on shared multi-tenant cloud infrastructure.',
    },
  ],
});

export function getPublicConfig() {
  return {
    systemParameters: SYSTEM_PARAMETERS,
    rateCard: RATE_CARD,
    validationLimits: VALIDATION_LIMITS,
    trafficTemplates: TRAFFIC_TEMPLATES,
    decisionRules: DECISION_RULES,
  };
}
