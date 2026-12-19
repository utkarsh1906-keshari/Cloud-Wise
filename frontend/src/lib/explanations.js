/**
 * Plain-language educational copy and UX presets for CloudWise.
 *
 * Every explanation mirrors the deterministic backend decision rules
 * (S1–S5 and D1–D4) in backend/config/cloudwise.config.js without altering
 * any calculation, price, or rule condition.
 */

export const SERVICE_MODEL_GUIDE = Object.freeze({
  IaaS: {
    fullName: 'Infrastructure as a Service (IaaS)',
    shortLabel: 'IaaS (Virtual Servers)',
    whatItMeans:
      'You rent virtual servers (CPU, memory, and storage) and stay in charge of the operating system, security patches, software packages, and scaling setup.',
    advantages: [
      'Full control over the operating system, custom packages, and networking.',
      'Predictable savings on steady 24×7 workloads via reserved pricing (40% discount).',
      'Easy to run specialized or legacy software that managed platforms reject.',
    ],
    tradeoffs: [
      'Requires more engineering time to patch servers, configure backups, and manage crashes.',
      'Easy to overpay if servers are sized for peak hours and left idle overnight.',
    ],
  },
  PaaS: {
    fullName: 'Platform as a Service (PaaS)',
    shortLabel: 'PaaS (Managed App Platform)',
    whatItMeans:
      'You upload your application code and the provider runs the servers, operating system updates, and scaling behind the scenes.',
    advantages: [
      'Much faster for small teams — no server patching or OS administration.',
      'Scales smoothly one managed instance at a time as daily traffic rises and falls.',
      'Pay-as-you-go billing keeps quiet overnight hours affordable.',
    ],
    tradeoffs: [
      'No root/operating-system access for custom kernels or low-level system software.',
      'Hourly price per instance can be slightly higher than a heavily discounted reserved VM.',
    ],
  },
  SaaS: {
    fullName: 'Software as a Service (SaaS)',
    shortLabel: 'SaaS (Ready-to-Use Subscription)',
    whatItMeans:
      'You pay a fixed monthly fee per user for ready-made software managed completely by the vendor — no servers to deploy or maintain.',
    advantages: [
      'Zero infrastructure setup, patching, or scaling delays to worry about.',
      'Predictable monthly bill that grows strictly with your user count.',
      'Fastest path to launch when a small team has light traffic.',
    ],
    tradeoffs: [
      'Least customization — you cannot modify the underlying platform or server environment.',
      'Becomes expensive quickly as user count rises (₹150/user/month adds up faster than servers).',
    ],
  },
});

export const DEPLOYMENT_MODEL_GUIDE = Object.freeze({
  Public: {
    fullName: 'Public Cloud',
    whatItMeans:
      'Your application runs on shared cloud-provider hardware accessed over the internet, billed only for what you use.',
    advantages: [
      'No upfront hardware purchase — start small and grow on demand.',
      'Instant capacity to handle unexpected growth or seasonal traffic rushes.',
      'Managed physical security, power, cooling, and network reliability.',
    ],
    tradeoffs: [
      'Data lives off campus on provider-managed infrastructure.',
      'Costs can spike unexpectedly if traffic surges without monitoring or budgets.',
    ],
  },
  Private: {
    fullName: 'Private Cloud',
    whatItMeans:
      'Your servers and data run exclusively inside dedicated on-campus or single-organization infrastructure.',
    advantages: [
      'Strict data residency and physical control for sensitive institutional records.',
      'Predictable performance without sharing compute with outside organizations.',
      'Full visibility into security policies and local network compliance.',
    ],
    tradeoffs: [
      'Higher upfront hardware cost and ongoing power, cooling, and upkeep.',
      'Harder to absorb sudden traffic spikes without buying spare servers that sit idle.',
    ],
  },
  Hybrid: {
    fullName: 'Hybrid Cloud',
    whatItMeans:
      'Sensitive data and core systems stay safely on campus, while sudden traffic spikes overflow onto the public cloud.',
    advantages: [
      'Keeps regulated or confidential campus records under your direct control.',
      'Avoids over-buying expensive campus servers just for rare peak hours.',
      'Balances institutional privacy with flexible cloud elasticity.',
    ],
    tradeoffs: [
      'More complex networking and security rules between campus and public cloud.',
      'Requires planning for data transfer costs and latency across both environments.',
    ],
  },
  Community: {
    fullName: 'Community Cloud',
    whatItMeans:
      'Infrastructure is shared exclusively among a group of partner colleges or organizations with similar rules and security needs.',
    advantages: [
      'Splits operating costs and governance responsibilities across partner institutions.',
      'Designed around shared academic or regulatory compliance requirements.',
      'More privacy and policy control than an open public cloud.',
    ],
    tradeoffs: [
      'Requires coordination and governance agreements between participating organizations.',
      'Less flexible capacity and pricing variety than major public clouds.',
    ],
  },
});

export const APP_TYPE_PRESETS = Object.freeze([
  {
    id: 'college-erp',
    label: 'College ERP',
    description: 'Student portal, attendance, and exam results with daytime campus activity.',
    backendTemplateId: 'college-erp',
    trafficPatternId: 'business-hours',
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
    id: 'ecommerce',
    label: 'E-commerce platform',
    description: 'Online store with steady browsing and sharp sale or checkout bursts.',
    backendTemplateId: null,
    trafficPatternId: 'sudden-spikes',
    defaults: {
      users: 500,
      storageGb: 350,
      dataOutGb: 520,
      osControlRequired: false,
      dataOnCampus: false,
      sharedCommunity: false,
    },
    hourlyRps: [
      25, 18, 14, 12, 16, 28,
      55, 90, 140, 185, 210, 390,
      460, 280, 175, 160, 190, 260,
      420, 510, 440, 250, 120, 60,
    ],
  },
  {
    id: 'food-delivery',
    label: 'Food delivery application',
    description: 'Quiet mornings with sharp lunch and dinner order rushes.',
    backendTemplateId: 'food-delivery',
    trafficPatternId: 'morning-evening',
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
    id: 'small-business',
    label: 'Small business application',
    description: 'Internal team tool or light portal with a small number of daily users.',
    backendTemplateId: 'startup-saas',
    trafficPatternId: 'steady',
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
    id: 'custom',
    label: 'Custom application',
    description: 'Start with sensible neutral defaults and tailor every number yourself.',
    backendTemplateId: null,
    trafficPatternId: 'business-hours',
    defaults: {
      users: 100,
      storageGb: 100,
      dataOutGb: 100,
      osControlRequired: false,
      dataOnCampus: false,
      sharedCommunity: false,
    },
    hourlyRps: [
      15, 12, 10, 10, 12, 20,
      40, 75, 120, 150, 165, 155,
      130, 140, 160, 155, 130, 95,
      70, 50, 38, 28, 22, 18,
    ],
  },
]);

/**
 * Additional technical presets matching the remaining backend config templates
 * so evaluators/students can jump straight to every decision rule in 1 click.
 */
export const QUICK_TECHNICAL_PRESETS = Object.freeze([
  {
    id: 'steady-api',
    label: '24×7 Enterprise API (tests IaaS + OS control)',
    backendTemplateId: 'steady-api',
    trafficPatternId: 'steady',
  },
  {
    id: 'campus-consortium',
    label: 'Partner College Portal (tests Community Cloud)',
    backendTemplateId: 'campus-consortium',
    trafficPatternId: 'business-hours',
  },
]);

export const TRAFFIC_PATTERNS = Object.freeze([
  {
    id: 'steady',
    label: 'Steady traffic',
    description: 'Usage stays roughly constant all day and night (common for background APIs or 24×7 tools).',
    hourlyRps: [
      180, 178, 175, 172, 176, 182,
      188, 192, 198, 200, 204, 200,
      195, 198, 202, 200, 194, 190,
      186, 184, 182, 180, 178, 176,
    ],
  },
  {
    id: 'morning-evening',
    label: 'Morning and evening peaks',
    description: 'Two busy waves each day (like commute, lunch, or dinner rushes) with calmer hours in between.',
    hourlyRps: [
      30, 18, 12, 10, 14, 28,
      65, 145, 240, 290, 220, 165,
      125, 105, 110, 140, 220, 340,
      430, 410, 290, 160, 80, 45,
    ],
  },
  {
    id: 'business-hours',
    label: 'Business-hour traffic',
    description: 'Quiet overnight, active from around 9 AM to 6 PM (typical for offices, schools, and ERPs).',
    hourlyRps: [
      12, 8, 6, 5, 6, 15,
      40, 85, 160, 260, 310, 340,
      210, 195, 290, 320, 240, 165,
      120, 95, 70, 48, 30, 18,
    ],
  },
  {
    id: 'sudden-spikes',
    label: 'Sudden traffic spikes',
    description: 'Moderate load most of the day, interrupted by brief sharp bursts (like exam results or flash sales).',
    hourlyRps: [
      25, 22, 20, 18, 20, 25,
      35, 50, 75, 95, 420, 480,
      120, 90, 85, 100, 110, 95,
      360, 490, 180, 75, 45, 30,
    ],
  },
  {
    id: 'custom',
    label: 'Custom traffic',
    description: 'Enter exact hourly request numbers for all 24 hours below under Advanced Settings.',
    hourlyRps: null,
  },
]);

export const OPTION_PLAIN_DESCRIPTIONS = Object.freeze({
  'on-demand-iaas': {
    friendlyTitle: 'On-Demand Virtual Servers',
    summary: 'Pay only for the server hours your traffic actually needs. No upfront commitment.',
  },
  'reserved-iaas': {
    friendlyTitle: 'Reserved Virtual Servers',
    summary: 'Commit to peak capacity for the whole month (720 hrs) to get a 40% hourly discount.',
  },
  paas: {
    friendlyTitle: 'Managed App Platform (PaaS)',
    summary: 'Runs your app without managing the operating system; scales one instance at a time.',
  },
  saas: {
    friendlyTitle: 'Ready-to-Use Software (SaaS)',
    summary: 'Simple fixed price per user every month with unlimited request handling.',
  },
  'on-premise': {
    friendlyTitle: 'Own Server Hardware (On-Premise)',
    summary: 'Buy physical servers (₹2,40,000 spread over 36 months) plus ₹3,000/mo power and upkeep.',
  },
  'mixed-iaas': {
    friendlyTitle: 'Mixed Plan (Reserved + On-Demand)',
    summary: 'Discounted reserved servers handle everyday load; pay-as-you-go servers cover peaks.',
  },
});

/**
 * Plain-language walkthrough of rules S1–S5 and D1–D4 for the "How We Decide" page.
 * Mirrors the exact conditions and outputs in backend/config/cloudwise.config.js.
 */
export const RULE_PLAIN_GUIDES = Object.freeze({
  S1: {
    plainCheck: 'Did you tell us your app needs full operating-system control?',
    whyChecked:
      'Some apps need root SSH, custom Linux settings, or low-level system packages that managed platforms (PaaS) and turnkey software (SaaS) do not allow.',
    example:
      'A custom enterprise API that installs special networking drivers → IaaS is chosen even if PaaS would be simpler.',
  },
  S2: {
    plainCheck: 'Is traffic light (at most 70 req/s) AND is SaaS cheaper than or equal to running servers?',
    whyChecked:
      'When you have a small team and low traffic, paying per user for turnkey software removes all server maintenance while costing the same or less.',
    example:
      'A 15-person internal office tool peaking at 35 req/s → SaaS costs less than running managed instances all month.',
  },
  S3: {
    plainCheck: 'Does your busiest hour reach at least 1.8× your daily average traffic?',
    whyChecked:
      'When demand jumps sharply up and down, buying fixed virtual machines wastes money. Managed PaaS instances scale smoothly with much less upkeep.',
    example:
      'A food delivery app with quiet mornings (20 req/s) and dinner peaks (520 req/s) → PaaS handles bursts without OS patching.',
  },
  S4: {
    plainCheck: 'Is average traffic high (140+ req/s) and fairly steady (peak under 1.8× average)?',
    whyChecked:
      'Steady, heavy workloads keep servers busy around the clock, so reserving virtual machines unlocks the 40% discount across all 720 monthly hours.',
    example:
      'A 24×7 analytics service running near 220 req/s all day → IaaS with reserved VMs gives predictable value.',
  },
  S5: {
    plainCheck: 'None of the special rules above matched, and no OS control is needed.',
    whyChecked:
      'For typical early-stage apps, teams ship faster when the cloud provider manages OS updates and runtime scaling for them.',
    example:
      'A moderate startup portal with 100 users and predictable afternoon traffic → PaaS is the balanced default.',
  },
  D1: {
    plainCheck: 'Must data stay on campus AND does peak traffic hit at least 2.2× average?',
    whyChecked:
      'Keeping private data locally protects sensitive records, while bursting rare peak traffic to the public cloud avoids buying costly idle campus hardware.',
    example:
      'A college ERP storing student records on campus that spikes heavily on exam result day → Hybrid Cloud.',
  },
  D2: {
    plainCheck: 'Must data stay on campus with fairly predictable traffic (under 2.2× average)?',
    whyChecked:
      'When strict data residency is required and traffic rarely spikes wildly, running everything inside dedicated campus infrastructure keeps governance simple.',
    example:
      'An internal campus payroll tool used steadily during office hours → Private Cloud.',
  },
  D3: {
    plainCheck: 'No campus-only lock, and the app is shared across partner colleges or organizations?',
    whyChecked:
      'Partner institutions with common compliance rules can pool infrastructure and split costs without opening the system to unrelated public tenants.',
    example:
      'A shared lab-grading portal run jointly by ABES and partner engineering colleges → Community Cloud.',
  },
  D4: {
    plainCheck: 'No campus-only requirement and not shared across a partner consortium.',
    whyChecked:
      'Most startups benefit from zero upfront hardware cost, pay-as-you-go pricing, and global reach on public cloud infrastructure.',
    example:
      'A consumer food delivery or e-commerce startup serving customers everywhere → Public Cloud.',
  },
});

export function formatHourHuman(hour) {
  const h = Number(hour) % 24;
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

export function detectTrafficPatternLabel(hourlyRps, activePatternId) {
  if (activePatternId) {
    const match = TRAFFIC_PATTERNS.find((p) => p.id === activePatternId);
    if (match) return match.label;
  }
  if (!Array.isArray(hourlyRps) || hourlyRps.length !== 24) return 'Custom traffic';
  const avg = hourlyRps.reduce((a, b) => a + Number(b || 0), 0) / 24;
  const max = Math.max(...hourlyRps.map((v) => Number(v || 0)));
  if (avg === 0) return 'Zero traffic';
  const ratio = max / avg;
  if (ratio <= 1.35) return 'Steady traffic';
  if (ratio >= 2.8) return 'Sudden traffic spikes';
  return 'Custom daily traffic';
}
