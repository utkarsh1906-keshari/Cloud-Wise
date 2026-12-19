import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Code2 } from 'lucide-react';
import { getConfig } from '../lib/api.js';
import { formatINR } from '../lib/format.js';
import { ErrorBanner, LoadingState } from '../components/StateFeedback.jsx';

export default function HowWeDecidePage() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setConfig(await getConfig());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Loading decision rules and rate card…" />;
  if (error || !config) {
    return <ErrorBanner title="Could not load decision rules" message={error} onRetry={load} />;
  }

  const { systemParameters, rateCard, decisionRules } = config;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="space-y-1.5">
        <Link to="/" className="text-xs font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1">
          <ArrowLeft className="h-3 w-3" />
          Back to Advisor
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-ink">How We Decide</h1>
        <p className="text-xs text-ink-secondary max-w-3xl leading-relaxed">
          CloudWise never guesses or assigns recommendations randomly. Every service model, deployment model, cost figure, and SLA breach hour is computed deterministically from the rules and parameters below.
        </p>
      </div>

      {/* System parameters */}
      <section className="panel overflow-hidden">
        <div className="panel-header">
          <h2 className="text-sm font-semibold text-ink">1. System Parameters (Single Config File)</h2>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
            <Code2 className="h-3.5 w-3.5" />
            backend/config/cloudwise.config.js
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium">Parameter</th>
                <th className="py-2.5 px-3 text-left font-medium">Value</th>
                <th className="py-2.5 pl-3 pr-5 text-left font-medium">Effect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Target utilisation</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.targetUtilisation * 100}%</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">Each instance runs at most 70% of its rated capacity before scaling out.</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Minimum instances</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.minInstances}</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">At least 1 instance runs in every hour, even when traffic is 0 req/s.</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Scale-up delay</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.scaleUpDelayHours} hour</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">Newly launched instances only serve traffic starting from the next hour.</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Billing month</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.daysPerMonth} days ({systemParameters.hoursPerMonth} hrs)</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">All 24-hour curves are projected across a consistent 30-day month.</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">On-premise amortisation</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.onPremiseAmortisationMonths} months</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">₹2,40,000 hardware CapEx is spread linearly across 36 months.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3.5 border-t border-line bg-canvas/70 space-y-1.5">
          <div className="label-caps">Core Formulas</div>
          <div className="font-mono text-xs text-ink space-y-1">
            <div>instancesNeeded(h) = max(1, ceil(rps(h) ÷ (capacity × 0.70)))</div>
            <div>activeInstances(h) = max(1, min(required(h), required(h − 1)))  <span className="text-ink-muted">// h ≥ 1, 1h boot delay</span></div>
            <div>slaBreach(h)       = activeInstances(h) &lt; requiredInstances(h)</div>
            <div>wastePct           = ((peak × 24 − Σrequired) ÷ (peak × 24)) × 100</div>
          </div>
        </div>
      </section>

      {/* Service Model rules */}
      <section className="panel overflow-hidden">
        <div className="panel-header">
          <h2 className="text-sm font-semibold text-ink">2. Service Model Rules (Evaluated Top-to-Bottom)</h2>
          <span className="text-[11px] text-ink-muted">First matching rule wins</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium w-16">Rule</th>
                <th className="py-2.5 px-3 text-left font-medium w-20">Output</th>
                <th className="py-2.5 px-3 text-left font-medium">Condition</th>
                <th className="py-2.5 pl-3 pr-5 text-left font-medium">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {decisionRules.serviceModel.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pl-5 pr-3 font-mono font-semibold text-ink">{r.id}</td>
                  <td className="py-3 px-3">
                    <span className="badge badge-accent">{r.model}</span>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-ink">{r.condition}</td>
                  <td className="py-3 pl-3 pr-5 text-ink-secondary leading-relaxed">{r.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Model rules */}
      <section className="panel overflow-hidden">
        <div className="panel-header">
          <h2 className="text-sm font-semibold text-ink">3. Deployment Model Rules (Evaluated Top-to-Bottom)</h2>
          <span className="text-[11px] text-ink-muted">First matching rule wins</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium w-16">Rule</th>
                <th className="py-2.5 px-3 text-left font-medium w-28">Output</th>
                <th className="py-2.5 px-3 text-left font-medium">Condition</th>
                <th className="py-2.5 pl-3 pr-5 text-left font-medium">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {decisionRules.deploymentModel.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pl-5 pr-3 font-mono font-semibold text-ink">{r.id}</td>
                  <td className="py-3 px-3">
                    <span className="badge badge-neutral">{r.model}</span>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-ink">{r.condition}</td>
                  <td className="py-3 pl-3 pr-5 text-ink-secondary leading-relaxed">{r.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ABES Cloud rate card mirror */}
      <section className="panel overflow-hidden">
        <div className="panel-header">
          <h2 className="text-sm font-semibold text-ink">4. ABES Cloud Rate Card (Fictional)</h2>
          <span className="text-[11px] text-ink-muted">Synced from backend API</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium">Option</th>
                <th className="py-2.5 px-3 text-left font-medium">Price</th>
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line font-mono tabular">
              {Object.values(rateCard.iaas).map((vm) => (
                <tr key={vm.id}>
                  <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">
                    {vm.label} <span className="text-ink-muted font-normal">({vm.spec})</span>
                  </td>
                  <td className="py-2.5 px-3">₹{vm.hourlyRate} / hour</td>
                  <td className="py-2.5 pl-3 pr-5 text-right">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">Reserved IaaS (any size)</td>
                <td className="py-2.5 px-3">{rateCard.reservedDiscount * 100}% off, billed {rateCard.reservedBillableHours} hrs/mo</td>
                <td className="py-2.5 pl-3 pr-5 text-right font-sans text-ink-muted">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">{rateCard.paas.label}</td>
                <td className="py-2.5 px-3">₹{rateCard.paas.hourlyRate} / hour</td>
                <td className="py-2.5 pl-3 pr-5 text-right">{rateCard.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">{rateCard.saas.label}</td>
                <td className="py-2.5 px-3">₹{rateCard.saas.monthlyPerUser} / user / month</td>
                <td className="py-2.5 pl-3 pr-5 text-right font-sans text-ink-muted">Unlimited</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">
                  {rateCard.onPremise.label} <span className="text-ink-muted font-normal">(= VM Large)</span>
                </td>
                <td className="py-2.5 px-3">
                  {formatINR(rateCard.onPremise.oneTimeCost)} over {rateCard.onPremise.amortisationMonths} mo + {formatINR(rateCard.onPremise.monthlyPowerAndUpkeep)}/mo
                </td>
                <td className="py-2.5 pl-3 pr-5 text-right">{rateCard.onPremise.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">Storage</td>
                <td className="py-2.5 px-3">₹{rateCard.storagePerGbMonth} / GB-month</td>
                <td className="py-2.5 pl-3 pr-5 text-right text-ink-muted">—</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">Data transfer out</td>
                <td className="py-2.5 px-3">₹{rateCard.dataTransferOutPerGb} / GB</td>
                <td className="py-2.5 pl-3 pr-5 text-right text-ink-muted">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Assumptions */}
      <section className="panel p-5 space-y-2.5">
        <h2 className="text-sm font-semibold text-ink">5. Explicit Assumptions & Ambiguities Documented</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-ink-secondary leading-relaxed">
          <li>
            <strong>Hour 0 initialisation:</strong> The 24-hour curve starts pre-warmed at <span className="font-mono">required[0]</span> instances so a steady high overnight load does not trigger an artificial breach at midnight.
          </li>
          <li>
            <strong>Scale-up delay billing:</strong> Monthly compute cost uses <span className="font-mono">requiredInstances</span> (ideal elastic capacity) so a 1-hour SLA shortfall never artificially lowers a plan’s price.
          </li>
          <li>
            <strong>Consistent storage & egress:</strong> Storage (₹2/GB-mo) and transfer out (₹5/GB) are added identically to all five core options (including SaaS and on-premise) for fair apples-to-apples comparison.
          </li>
          <li>
            <strong>Community cloud toggle:</strong> The PDF requires recommending Public, Private, Hybrid, or Community deployment; an optional “Shared consortium workload” toggle explicitly enables Community cloud without inventing hidden storage thresholds.
          </li>
        </ul>
      </section>
    </div>
  );
}
