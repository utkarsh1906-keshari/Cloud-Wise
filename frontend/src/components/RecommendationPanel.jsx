import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { DEPLOYMENT_MODEL_GUIDE, SERVICE_MODEL_GUIDE } from '../lib/explanations.js';
import { formatNumber } from '../lib/format.js';
import {
  DeploymentTopologyDiagram,
  ServiceResponsibilityDiagram,
} from './visuals/ArchitectureDiagrams.jsx';

export default function RecommendationPanel({ result }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const { recommendation, trafficStats, workload } = result;

  const serviceGuide = SERVICE_MODEL_GUIDE[recommendation.serviceModel] || {};
  const deploymentGuide = DEPLOYMENT_MODEL_GUIDE[recommendation.deploymentModel] || {};

  const factorChips = [
    {
      label: `OS control: ${workload.osControlRequired ? 'Yes' : 'No'}`,
      active: workload.osControlRequired,
    },
    {
      label: workload.dataOnCampus
        ? 'Campus data: Required'
        : workload.sharedCommunity
          ? 'Shared consortium: Yes'
          : 'Campus data: No',
      active: workload.dataOnCampus || workload.sharedCommunity,
    },
    {
      label: `Peak swing: ${trafficStats.peakToAverageRatio}×`,
      active: trafficStats.peakToAverageRatio >= 1.8,
    },
    {
      label: `${formatNumber(workload.users)} users`,
      active: false,
    },
  ];

  return (
    <section className="panel overflow-hidden" aria-label="Recommended cloud architecture">
      {/* Compact Focal Headline */}
      <div className="px-5 py-4 border-b border-line bg-[#F0FDFA]/50 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0F766E]">
              Recommended Architecture
            </span>
            <span className="rounded border border-[#99F6E4] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#0F766E]">
              {recommendation.serviceRule.id} · {recommendation.deploymentRule.id}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            <span className="text-[#0F766E]">{recommendation.serviceModel}</span>
            <span className="text-ink-muted mx-2 font-normal">+</span>
            <span>{deploymentGuide.fullName || `${recommendation.deploymentModel} Cloud`}</span>
          </h2>
        </div>

        {/* Visual decision-factor chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {factorChips.map((chip) => (
            <span
              key={chip.label}
              className={`rounded-md border px-2 py-1 text-[11px] font-mono ${
                chip.active
                  ? 'border-[#99F6E4] bg-white text-[#0F766E]'
                  : 'border-line bg-white text-ink-secondary'
              }`}
            >
              {chip.label}
            </span>
          ))}
        </div>
      </div>

      {/* Primary Visual: Side-by-Side Architecture Diagrams */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <ServiceResponsibilityDiagram recommendedModel={recommendation.serviceModel} />
        <DeploymentTopologyDiagram recommendedDeployment={recommendation.deploymentModel} />
      </div>

      {/* Short 1-line summary + Expandable Detailed Reasons */}
      <div className="border-t border-line bg-canvas/50 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setDetailsOpen((v) => !v)}
          aria-expanded={detailsOpen}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-[#0F766E] transition-colors"
        >
          {detailsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {detailsOpen
            ? 'Hide explanation, advantages & trade-offs'
            : `Why ${recommendation.serviceModel} + ${recommendation.deploymentModel}? (View details)`}
        </button>

        <Link
          to="/how-we-decide"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
        >
          Rule matrix ({recommendation.serviceRule.id} / {recommendation.deploymentRule.id})
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {detailsOpen && (
        <div className="border-t border-line divide-y divide-line">
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line">
            <div className="p-5 space-y-2.5">
              <div className="text-xs font-semibold text-ink">
                {serviceGuide.fullName || recommendation.serviceModel} — Rule {recommendation.serviceRule.id}
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">{serviceGuide.whatItMeans}</p>
              <ul className="space-y-1.5 pt-1">
                {recommendation.serviceReasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E] shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 space-y-2.5">
              <div className="text-xs font-semibold text-ink">
                {deploymentGuide.fullName || recommendation.deploymentModel} — Rule {recommendation.deploymentRule.id}
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">{deploymentGuide.whatItMeans}</p>
              <ul className="space-y-1.5 pt-1">
                {recommendation.deploymentReasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E] shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line bg-canvas/35">
            <div className="p-5 space-y-2">
              <div className="text-xs font-semibold text-[#15803D]">Advantages</div>
              <ul className="space-y-1 text-xs text-ink-secondary list-disc pl-4 leading-relaxed">
                {[...(serviceGuide.advantages || []).slice(0, 2), ...(deploymentGuide.advantages || []).slice(0, 1)].map(
                  (item, idx) => (
                    <li key={idx}>{item}</li>
                  )
                )}
              </ul>
            </div>
            <div className="p-5 space-y-2">
              <div className="text-xs font-semibold text-[#B45309]">Trade-offs</div>
              <ul className="space-y-1 text-xs text-ink-secondary list-disc pl-4 leading-relaxed">
                {[...(serviceGuide.tradeoffs || []).slice(0, 1), ...(deploymentGuide.tradeoffs || []).slice(0, 1)].map(
                  (item, idx) => (
                    <li key={idx}>{item}</li>
                  )
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
