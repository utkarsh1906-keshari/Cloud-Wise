import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, Trash2 } from 'lucide-react';
import { deleteScenario, getScenario, listScenarios } from '../lib/api.js';
import { formatDateTime, formatINR, formatPct } from '../lib/format.js';
import { EmptyState, ErrorBanner, LoadingState, Toast } from '../components/StateFeedback.jsx';

function DeltaCell({ a, b, format = (v) => String(v), semantic = 'cost' }) {
  const diff = b - a;
  if (Math.abs(diff) < 0.01) {
    return <span className="font-mono text-xs text-ink-muted">Same</span>;
  }
  const colorClass =
    semantic === 'neutral'
      ? 'text-ink-secondary'
      : diff < 0
        ? 'text-ok'
        : 'text-warn';
  return (
    <span className={`font-mono text-xs font-medium ${colorClass}`}>
      {diff > 0 ? '+' : '−'}
      {format(Math.abs(diff))}
    </span>
  );
}

export default function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [scenarios, setScenarios] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState(null);

  const [idA, setIdA] = useState(searchParams.get('a') || '');
  const [idB, setIdB] = useState(searchParams.get('b') || '');

  const [detailA, setDetailA] = useState(null);
  const [detailB, setDetailB] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchList = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const data = await listScenarios();
      const rows = data.scenarios;
      setScenarios(rows);
      const validIds = new Set(rows.map((s) => s.id));
      const paramA = searchParams.get('a');
      const paramB = searchParams.get('b');
      const nextA = paramA && validIds.has(paramA) ? paramA : rows[0]?.id || '';
      const nextB =
        paramB && validIds.has(paramB) && paramB !== nextA
          ? paramB
          : rows.find((s) => s.id !== nextA)?.id || '';
      setIdA(nextA);
      setIdB(nextB);
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoadingList(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    const next = {};
    if (idA) next.a = idA;
    if (idB) next.b = idB;
    setSearchParams(next, { replace: true });
  }, [idA, idB, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    async function loadPair() {
      if (!idA || !idB) {
        setDetailA(null);
        setDetailB(null);
        return;
      }
      setLoadingDetails(true);
      setDetailError(null);
      try {
        const [resA, resB] = await Promise.all([getScenario(idA), getScenario(idB)]);
        if (!cancelled) {
          setDetailA(resA.scenario);
          setDetailB(resB.scenario);
        }
      } catch (err) {
        if (!cancelled) setDetailError(err.message);
      } finally {
        if (!cancelled) setLoadingDetails(false);
      }
    }
    loadPair();
    return () => {
      cancelled = true;
    };
  }, [idA, idB]);

  const handleDelete = async (id, name) => {
    try {
      await deleteScenario(id);
      setToast({ message: `Removed "${name}" from saved scenarios.`, tone: 'ok' });
      const remaining = scenarios.filter((s) => s.id !== id);
      setScenarios(remaining);
      const nextA = idA && idA !== id ? idA : remaining[0]?.id || '';
      const nextB =
        idB && idB !== id && idB !== nextA
          ? idB
          : remaining.find((s) => s.id !== nextA)?.id || '';
      setIdA(nextA);
      setIdB(nextB);
    } catch (err) {
      setToast({ message: err.message, tone: 'error' });
    }
  };

  if (loadingList) {
    return <LoadingState label="Loading your saved scenarios…" />;
  }

  const buildSummaryPoints = (a, b) => {
    const points = [];
    const costDiff = b.cheapestMonthlyCost - a.cheapestMonthlyCost;
    if (Math.abs(costDiff) < 1) {
      points.push(`Both scenarios have virtually the same lowest monthly bill (${formatINR(a.cheapestMonthlyCost)}/mo).`);
    } else if (costDiff < 0) {
      points.push(
        `${b.name} costs ${formatINR(Math.abs(costDiff))}/mo less than ${a.name} (${formatINR(b.cheapestMonthlyCost)} vs ${formatINR(a.cheapestMonthlyCost)}).`
      );
    } else {
      points.push(
        `${a.name} costs ${formatINR(costDiff)}/mo less than ${b.name} (${formatINR(a.cheapestMonthlyCost)} vs ${formatINR(b.cheapestMonthlyCost)}).`
      );
    }

    if (a.serviceModel === b.serviceModel && a.deploymentModel === b.deploymentModel) {
      points.push(`Both receive the same recommendation: ${a.serviceModel} with ${a.deploymentModel} Cloud.`);
    } else {
      points.push(
        `Architecture changes from ${a.serviceModel} / ${a.deploymentModel} (${a.name}) to ${b.serviceModel} / ${b.deploymentModel} (${b.name}).`
      );
    }

    const breachDiff = b.slaBreachCount - a.slaBreachCount;
    const pluralHrs = (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`;
    if (breachDiff === 0) {
      points.push(
        a.slaBreachCount === 0
          ? 'Neither scenario has temporary capacity shortfalls from the 1-hour startup delay.'
          : `Both scenarios experience ${pluralHrs(a.slaBreachCount)} of temporary startup-delay shortfall.`
      );
    } else {
      const fewer = breachDiff < 0 ? b : a;
      const more = breachDiff < 0 ? a : b;
      points.push(
        `${fewer.name} has fewer startup-delay shortfall hours (${fewer.slaBreachCount} vs ${more.slaBreachCount}).`
      );
    }

    return points;
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      <div className="space-y-1.5 pt-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Compare two saved scenarios</h1>
        <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
          Pick any two saved estimates to see how their recommended architecture, monthly costs, and scaling behaviour differ side by side.
        </p>
      </div>

      {listError && (
        <ErrorBanner
          title="Could not load saved scenarios"
          message={listError}
          onRetry={fetchList}
        />
      )}

      {!listError && scenarios.length === 0 && (
        <EmptyState
          icon={GitCompareArrows}
          title="You have not saved any scenarios yet"
          description="To compare two setups, complete the guided Advisor questions, review your estimate, and click “Save & get shareable link”. Once you save at least two scenarios, they will appear here for side-by-side comparison."
          action={
            <Link to="/" className="btn-accent text-xs py-2 px-4">
              Start a new estimate in the Advisor
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
      )}

      {!listError && scenarios.length === 1 && (
        <div className="rounded-md border border-line bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-secondary">
          <span>
            You have <strong className="text-ink">1 saved scenario</strong> ({scenarios[0].name}). Save one more estimate in the Advisor to compare two setups side by side.
          </span>
          <Link to="/" className="btn-primary text-xs py-1.5 px-3 shrink-0">
            Create another estimate
          </Link>
        </div>
      )}

      {!listError && scenarios.length > 0 && (
        <>
          {/* Scenario selector */}
          <div className="panel p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">First scenario (baseline)</span>
              <span className="block text-[11px] text-ink-muted">The setup you want to compare against.</span>
              <select
                id="compare-scenario-a"
                name="scenarioA"
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="input-field pr-8 text-xs mt-1 truncate"
              >
                <option value="">Choose first scenario…</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.serviceModel} / {s.deploymentModel} ({formatINR(s.cheapestMonthlyCost)}/mo)
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">Second scenario (comparison)</span>
              <span className="block text-[11px] text-ink-muted">The alternative workload or traffic setup to test.</span>
              <select
                id="compare-scenario-b"
                name="scenarioB"
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="input-field pr-8 text-xs mt-1 truncate"
              >
                <option value="">Choose second scenario…</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.serviceModel} / {s.deploymentModel} ({formatINR(s.cheapestMonthlyCost)}/mo)
                  </option>
                ))}
              </select>
            </label>
          </div>

          {detailError && (
            <ErrorBanner title="Could not load the selected scenarios" message={detailError} />
          )}

          {loadingDetails && <LoadingState label="Preparing your side-by-side comparison…" />}

          {!loadingDetails && detailA && detailB && (
            <>
              {/* Plain-English key differences */}
              <section className="panel p-5 bg-accent-subtle/35 border-accent-border/70 space-y-2.5">
                <h2 className="text-sm font-semibold text-ink">
                  Key differences: {detailA.name} vs {detailB.name}
                </h2>
                <ul className="space-y-1.5 text-xs text-ink-secondary leading-relaxed list-disc pl-5">
                  {buildSummaryPoints(detailA, detailB).map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </section>

              {/* Detailed comparison table */}
              <section className="panel overflow-hidden">
                <div className="panel-header flex-wrap">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">Detailed comparison table</h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Difference column shows Second scenario minus First scenario. Green means lower cost or waste; amber means higher.
                    </p>
                  </div>
                  <span className="sm:hidden text-[11px] font-medium text-accent">
                    Scroll table →
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                        <th className="py-3 pl-5 pr-3 text-left font-medium min-w-[200px]">What we compared</th>
                        <th className="py-3 px-3 text-left font-medium min-w-[160px]">
                          <Link to={`/scenario/${detailA.id}`} className="text-ink hover:text-accent hover:underline">
                            {detailA.name}
                          </Link>
                        </th>
                        <th className="py-3 px-3 text-left font-medium min-w-[160px]">
                          <Link to={`/scenario/${detailB.id}`} className="text-ink hover:text-accent hover:underline">
                            {detailB.name}
                          </Link>
                        </th>
                        <th className="py-3 pl-3 pr-5 text-right font-medium whitespace-nowrap">Difference</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line text-xs">
                      <tr>
                        <td className="py-3 pl-5 pr-3 text-ink-secondary font-medium">Recommended architecture</td>
                        <td className="py-3 px-3 font-medium text-ink">
                          {detailA.serviceModel} · {detailA.deploymentModel} Cloud
                        </td>
                        <td className="py-3 px-3 font-medium text-ink">
                          {detailB.serviceModel} · {detailB.deploymentModel} Cloud
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right font-mono text-ink-muted">
                          {detailA.serviceModel === detailB.serviceModel && detailA.deploymentModel === detailB.deploymentModel
                            ? 'Same'
                            : 'Different'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Active users</td>
                        <td className="py-2.5 px-3 font-mono tabular">{detailA.workload.users.toLocaleString('en-IN')}</td>
                        <td className="py-2.5 px-3 font-mono tabular">{detailB.workload.users.toLocaleString('en-IN')}</td>
                        <td className="py-2.5 pl-3 pr-5 text-right">
                          <DeltaCell a={detailA.workload.users} b={detailB.workload.users} format={(v) => Math.round(v).toLocaleString('en-IN')} semantic="neutral" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Highest / average traffic</td>
                        <td className="py-2.5 px-3 font-mono tabular">
                          {detailA.results.trafficStats.peakRps} / {Math.round(detailA.results.trafficStats.avgRps)} req/s
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular">
                          {detailB.results.trafficStats.peakRps} / {Math.round(detailB.results.trafficStats.avgRps)} req/s
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right">
                          <DeltaCell
                            a={detailA.results.trafficStats.peakRps}
                            b={detailB.results.trafficStats.peakRps}
                            format={(v) => `${v.toFixed(0)} req/s peak`}
                            semantic="neutral"
                          />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Storage / monthly transfer</td>
                        <td className="py-2.5 px-3 font-mono tabular">
                          {detailA.workload.storageGb} GB / {detailA.workload.dataOutGb} GB
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular">
                          {detailB.workload.storageGb} GB / {detailB.workload.dataOutGb} GB
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right font-mono text-xs text-ink-secondary whitespace-nowrap">
                          {detailA.workload.storageGb === detailB.workload.storageGb &&
                          detailA.workload.dataOutGb === detailB.workload.dataOutGb ? (
                            <span className="text-ink-muted">Same</span>
                          ) : (
                            `${detailB.workload.storageGb - detailA.workload.storageGb >= 0 ? '+' : '−'}${Math.abs(detailB.workload.storageGb - detailA.workload.storageGb)} / ${detailB.workload.dataOutGb - detailA.workload.dataOutGb >= 0 ? '+' : '−'}${Math.abs(detailB.workload.dataOutGb - detailA.workload.dataOutGb)} GB`
                          )}
                        </td>
                      </tr>
                      <tr className="bg-ok-subtle/40">
                        <td className="py-3 pl-5 pr-3 font-semibold text-ink">Lowest monthly cost option</td>
                        <td className="py-3 px-3 font-mono font-semibold tabular text-ink">
                          {formatINR(detailA.cheapestMonthlyCost)}/mo
                          <div className="text-[11px] font-sans font-normal text-ink-muted">{detailA.recommendedOption}</div>
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold tabular text-ink">
                          {formatINR(detailB.cheapestMonthlyCost)}/mo
                          <div className="text-[11px] font-sans font-normal text-ink-muted">{detailB.recommendedOption}</div>
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right">
                          <DeltaCell a={detailA.cheapestMonthlyCost} b={detailB.cheapestMonthlyCost} format={formatINR} />
                        </td>
                      </tr>
                      {detailA.results.costs.options.map((optA) => {
                        const optB = detailB.results.costs.options.find((o) => o.id === optA.id);
                        if (!optB) return null;
                        return (
                          <tr key={optA.id}>
                            <td className="py-2.5 pl-5 pr-3 text-ink-secondary">{optA.label}</td>
                            <td className="py-2.5 px-3 font-mono tabular">{formatINR(optA.totalCost)}/mo</td>
                            <td className="py-2.5 px-3 font-mono tabular">{formatINR(optB.totalCost)}/mo</td>
                            <td className="py-2.5 pl-3 pr-5 text-right">
                              <DeltaCell a={optA.totalCost} b={optB.totalCost} format={formatINR} />
                            </td>
                          </tr>
                        );
                      })}
                      <tr>
                        <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Idle waste if buying for peak</td>
                        <td className="py-2.5 px-3 font-mono tabular">
                          {formatPct(detailA.results.elasticity.primary.overProvisioningWastePct)}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular">
                          {formatPct(detailB.results.elasticity.primary.overProvisioningWastePct)}
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right">
                          <DeltaCell
                            a={detailA.results.elasticity.primary.overProvisioningWastePct}
                            b={detailB.results.elasticity.primary.overProvisioningWastePct}
                            format={formatPct}
                          />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Shortfall hours (1h delay)</td>
                        <td className={`py-2.5 px-3 font-mono tabular ${detailA.slaBreachCount > 0 ? 'text-breach' : 'text-ok'}`}>
                          {detailA.slaBreachCount} hrs
                        </td>
                        <td className={`py-2.5 px-3 font-mono tabular ${detailB.slaBreachCount > 0 ? 'text-breach' : 'text-ok'}`}>
                          {detailB.slaBreachCount} hrs
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right">
                          <DeltaCell a={detailA.slaBreachCount} b={detailB.slaBreachCount} format={(v) => `${v} hrs`} />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* Full list of saved scenarios */}
          <section className="panel overflow-hidden">
            <div className="panel-header flex-wrap">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  All saved scenarios ({scenarios.length})
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Click any scenario name to open its full report and shareable link.
                </p>
              </div>
              <span className="text-[11px] text-ink-muted shrink-0">Stored in Neon PostgreSQL</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                    <th className="py-2.5 pl-5 pr-3 text-left font-medium min-w-[200px]">Scenario</th>
                    <th className="py-2.5 px-3 text-left font-medium">Recommendation</th>
                    <th className="py-2.5 px-3 text-right font-medium whitespace-nowrap">Peak traffic</th>
                    <th className="py-2.5 px-3 text-right font-medium whitespace-nowrap">Lowest / mo</th>
                    <th className="py-2.5 px-3 text-right font-medium whitespace-nowrap">Shortfall hrs</th>
                    <th className="py-2.5 px-3 text-left font-medium whitespace-nowrap">Saved on</th>
                    <th className="py-2.5 pl-3 pr-5 text-right font-medium">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {scenarios.map((s) => (
                    <tr key={s.id} className="hover:bg-subtle/30">
                      <td className="py-2.5 pl-5 pr-3">
                        <Link to={`/scenario/${s.id}`} className="font-medium text-ink hover:text-accent">
                          {s.name}
                        </Link>
                        <div className="font-mono text-[10px] text-ink-muted">/scenario/{s.id}</div>
                      </td>
                      <td className="py-2.5 px-3 text-ink-secondary whitespace-nowrap">
                        {s.serviceModel} · {s.deploymentModel} Cloud
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular whitespace-nowrap">{s.peakRps} req/s</td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium tabular whitespace-nowrap">
                        {formatINR(s.cheapestMonthlyCost)}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular ${s.slaBreachCount > 0 ? 'text-breach' : 'text-ok'}`}>
                        {s.slaBreachCount}
                      </td>
                      <td className="py-2.5 px-3 text-ink-muted whitespace-nowrap">
                        {formatDateTime(s.createdAt)}
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id, s.name)}
                          className="inline-flex items-center justify-center rounded p-1.5 text-ink-muted hover:text-breach hover:bg-breach-subtle transition-colors"
                          title={`Remove ${s.name}`}
                          aria-label={`Remove ${s.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={() => setToast(null)} />
    </div>
  );
}
