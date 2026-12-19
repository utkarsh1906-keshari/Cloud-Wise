import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Code2 } from 'lucide-react';
import { getConfig } from '../lib/api.js';
import { RULE_PLAIN_GUIDES } from '../lib/explanations.js';
import { formatINR } from '../lib/format.js';
import { ErrorBanner, LoadingState } from '../components/StateFeedback.jsx';

function RuleCardList({ rules, outputTone = 'accent' }) {
  return (
    <div className="divide-y divide-line">
      {rules.map((r) => {
        const guide = RULE_PLAIN_GUIDES[r.id];
        return (
          <article key={r.id} className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-ink bg-subtle border border-line rounded px-2 py-0.5">
                  Rule {r.id}
                </span>
                <h3 className="text-sm font-semibold text-ink">{r.title}</h3>
              </div>
              <span className={`badge ${outputTone === 'accent' ? 'badge-accent' : 'badge-neutral'}`}>
                Recommends: {r.model}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
              <div className="space-y-1">
                <div className="font-semibold text-ink">What we check</div>
                <p className="text-ink-secondary">{guide?.plainCheck || r.condition}</p>
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-ink">Why it matters</div>
                <p className="text-ink-secondary">{guide?.whyChecked || r.summary}</p>
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-ink">Practical example</div>
                <p className="text-ink-secondary">{guide?.example || '—'}</p>
              </div>
            </div>

            <div className="rounded-md bg-canvas border border-line px-3 py-2 font-mono text-[11px] text-ink-muted">
              Technical condition: <span className="text-ink-secondary">{r.condition}</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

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
    return (
      <ErrorBanner
        title="Could not load decision rules"
        message={error}
        onRetry={load}
      />
    );
  }

  const { systemParameters, rateCard, decisionRules } = config;

  return (
    <div className="mx-auto max-w-[1000px] space-y-6">
      <div className="space-y-2 pt-1">
        <Link to="/" className="text-xs font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1">
          <ArrowLeft className="h-3 w-3" />
          Back to Advisor
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">How CloudWise decides</h1>
        <p className="text-sm text-ink-secondary max-w-3xl leading-relaxed">
          Every recommendation is predictable and transparent — no guessing, no randomness. Given the same inputs, CloudWise checks these rules in order from top to bottom and stops at the first rule that matches.
        </p>
      </div>

      {/* Service Model Rules S1–S5 */}
      <section className="panel overflow-hidden">
        <div className="panel-header flex-wrap">
          <div>
            <h2 className="text-base font-semibold text-ink">
              1. Choosing the service model (IaaS, PaaS, or SaaS)
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Checked top-to-bottom from Rule S1 to S5 — the first matching rule decides.
            </p>
          </div>
        </div>
        <RuleCardList rules={decisionRules.serviceModel} outputTone="accent" />
      </section>

      {/* Deployment Model Rules D1–D4 */}
      <section className="panel overflow-hidden">
        <div className="panel-header flex-wrap">
          <div>
            <h2 className="text-base font-semibold text-ink">
              2. Choosing where your app runs (Public, Private, Hybrid, or Community)
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Checked top-to-bottom from Rule D1 to D4 — the first matching rule decides.
            </p>
          </div>
        </div>
        <RuleCardList rules={decisionRules.deploymentModel} outputTone="neutral" />
      </section>

      {/* System parameters & formulas */}
      <section className="panel overflow-hidden">
        <div className="panel-header flex-wrap">
          <div>
            <h2 className="text-base font-semibold text-ink">
              3. Scaling parameters & technical formulas
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Kept in one single file so evaluators can inspect or adjust values quickly.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
            <Code2 className="h-3.5 w-3.5" />
            backend/config/cloudwise.config.js
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium">Setting</th>
                <th className="py-2.5 px-3 text-left font-medium">Value</th>
                <th className="py-2.5 pl-3 pr-5 text-left font-medium">What it means in plain language</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Target server load</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.targetUtilisation * 100}%</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">
                  Each server is kept below 70% full so sudden mini-bursts do not immediately slow it down.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Minimum servers</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.minInstances}</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">
                  At least 1 server stays running every hour so the app stays online even overnight.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Startup delay</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.scaleUpDelayHours} hour</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">
                  When traffic jumps, newly requested servers take 1 hour before they can accept traffic.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Monthly billing window</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.daysPerMonth} days ({systemParameters.hoursPerMonth} hrs)</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">
                  Every daily traffic curve is multiplied across 30 identical days for fair monthly comparison.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-medium text-ink">Hardware spread period</td>
                <td className="py-2.5 px-3 font-mono">{systemParameters.onPremiseAmortisationMonths} months</td>
                <td className="py-2.5 pl-3 pr-5 text-ink-secondary">
                  The ₹2,40,000 one-time server purchase is divided evenly across 3 years (36 months).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3.5 border-t border-line bg-canvas/70 space-y-1.5">
          <div className="label-caps">Exact Formulas (for students & evaluators)</div>
          <div className="font-mono text-xs text-ink space-y-1">
            <div>serversNeeded(h) = max(1, ceil(rps(h) ÷ (capacity × 0.70)))</div>
            <div>activeServers(h) = max(1, min(needed(h), needed(h − 1)))  <span className="text-ink-muted">// h ≥ 1, 1h startup delay</span></div>
            <div>shortfallHour(h) = activeServers(h) &lt; serversNeeded(h)</div>
            <div>idleWastePct     = ((peak × 24 − Σneeded) ÷ (peak × 24)) × 100</div>
          </div>
        </div>
      </section>

      {/* ABES Cloud rate card */}
      <section className="panel overflow-hidden">
        <div className="panel-header flex-wrap">
          <div>
            <h2 className="text-base font-semibold text-ink">4. ABES Cloud rate card (fictional prices)</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              All costs in CloudWise are simulated using these values — nothing is actually charged.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium">Option</th>
                <th className="py-2.5 px-3 text-left font-medium">Simulated price</th>
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">Max capacity</th>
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
                <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">File storage</td>
                <td className="py-2.5 px-3">₹{rateCard.storagePerGbMonth} / GB-month</td>
                <td className="py-2.5 pl-3 pr-5 text-right text-ink-muted">—</td>
              </tr>
              <tr>
                <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-ink">Monthly data transfer</td>
                <td className="py-2.5 px-3">₹{rateCard.dataTransferOutPerGb} / GB</td>
                <td className="py-2.5 pl-3 pr-5 text-right text-ink-muted">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Assumptions */}
      <section className="panel p-5 sm:p-6 space-y-2.5">
        <h2 className="text-base font-semibold text-ink">5. Explicit assumptions</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-ink-secondary leading-relaxed">
          <li>
            <strong>Midnight start:</strong> The 24-hour simulation begins pre-warmed with enough servers for the 12 AM traffic so steady apps do not trigger an artificial shortfall at hour 0.
          </li>
          <li>
            <strong>Fair monthly billing:</strong> Monthly compute bills count the servers <em>needed</em> for traffic so a 1-hour startup shortfall never artificially lowers a plan’s cost.
          </li>
          <li>
            <strong>Consistent storage & transfer:</strong> Storage (₹2/GB-mo) and data transfer (₹5/GB) are added equally across all five options (including SaaS and on-premise) for fair comparison.
          </li>
          <li>
            <strong>Community cloud option:</strong> An explicit “shared with partner colleges or organizations” toggle triggers Community Cloud instead of guessing from hidden file-size thresholds.
          </li>
        </ul>
      </section>
    </div>
  );
}
