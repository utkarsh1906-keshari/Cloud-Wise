import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, Trash2 } from 'lucide-react';
import { deleteScenario, getScenario, listScenarios } from '../lib/api.js';
import { formatDateTime, formatINR, formatPct } from '../lib/format.js';
import { EmptyState, ErrorBanner, LoadingState, Toast } from '../components/StateFeedback.jsx';

function DeltaCell({ a, b, format = (v) => String(v), lowerIsBetter = true }) {
  const diff = b - a;
  if (Math.abs(diff) < 0.01) {
    return <span className="font-mono text-xs text-ink-muted">No difference</span>;
  }
  const bBetter = lowerIsBetter ? diff < 0 : diff > 0;
  return (
    <span className={`font-mono text-xs font-medium ${bBetter ? 'text-ok' : 'text-warn'}`}>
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
      setToast({ message: `Deleted "${name}".`, tone: 'ok' });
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
    return <LoadingState label="Fetching saved scenarios from Neon PostgreSQL…" />;
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-ink">Compare Saved Scenarios</h1>
        <p className="text-xs text-ink-secondary">
          Select any two scenarios persisted in PostgreSQL to compare architecture recommendations, costs, and elasticity trade-offs side by side.
        </p>
      </div>

      {listError && (
        <ErrorBanner
          title="Database unavailable"
          message={listError}
          onRetry={fetchList}
        />
      )}

      {!listError && scenarios.length === 0 && (
        <EmptyState
          icon={GitCompareArrows}
          title="No saved scenarios yet"
          description="Evaluate a workload in the Advisor and click Save Scenario to persist it to Neon PostgreSQL. Saved scenarios can then be shared and compared side by side."
          action={
            <Link to="/" className="btn-primary text-xs">
              Open Workload Advisor
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
      )}

      {!listError && scenarios.length > 0 && (
        <>
          {/* Selector bar */}
          <div className="panel p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="label-caps">Scenario A (Baseline)</span>
              <select
                id="compare-scenario-a"
                name="scenarioA"
                value={idA}
                onChange={(e) => setIdA(e.target.value)}
                className="input-field text-xs"
              >
                <option value="">Select scenario A…</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.serviceModel}/{s.deploymentModel} ({formatINR(s.cheapestMonthlyCost)}/mo)
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="label-caps">Scenario B (Candidate)</span>
              <select
                id="compare-scenario-b"
                name="scenarioB"
                value={idB}
                onChange={(e) => setIdB(e.target.value)}
                className="input-field text-xs"
              >
                <option value="">Select scenario B…</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.serviceModel}/{s.deploymentModel} ({formatINR(s.cheapestMonthlyCost)}/mo)
                  </option>
                ))}
              </select>
            </label>
          </div>

          {detailError && <ErrorBanner title="Failed to load selected scenarios" message={detailError} />}

          {loadingDetails && <LoadingState label="Loading side-by-side comparison…" />}

          {!loadingDetails && detailA && detailB && (
            <section className="panel overflow-hidden">
              <div className="panel-header">
                <h2 className="text-sm font-semibold text-ink">Side-by-Side Comparison Matrix</h2>
                <span className="text-[11px] text-ink-muted font-mono">Delta shows B − A</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                      <th className="py-3 pl-5 pr-3 text-left font-medium w-[220px]">Metric</th>
                      <th className="py-3 px-3 text-left font-medium">
                        <Link to={`/scenario/${detailA.id}`} className="text-ink hover:text-accent underline-offset-2 hover:underline">
                          A: {detailA.name}
                        </Link>
                      </th>
                      <th className="py-3 px-3 text-left font-medium">
                        <Link to={`/scenario/${detailB.id}`} className="text-ink hover:text-accent underline-offset-2 hover:underline">
                          B: {detailB.name}
                        </Link>
                      </th>
                      <th className="py-3 pl-3 pr-5 text-right font-medium">Delta (B − A)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-xs">
                    <tr>
                      <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Service / Deployment</td>
                      <td className="py-2.5 px-3 font-medium text-ink">
                        {detailA.serviceModel} · {detailA.deploymentModel}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-ink">
                        {detailB.serviceModel} · {detailB.deploymentModel}
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right font-mono text-ink-muted">
                        {detailA.serviceModel === detailB.serviceModel && detailA.deploymentModel === detailB.deploymentModel
                          ? 'Same'
                          : 'Changed'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Users</td>
                      <td className="py-2.5 px-3 font-mono tabular">{detailA.workload.users.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-3 font-mono tabular">{detailB.workload.users.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 pl-3 pr-5 text-right">
                        <DeltaCell a={detailA.workload.users} b={detailB.workload.users} format={(v) => Math.round(v).toLocaleString('en-IN')} lowerIsBetter={false} />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Peak / Avg RPS</td>
                      <td className="py-2.5 px-3 font-mono tabular">
                        {detailA.results.trafficStats.peakRps} / {detailA.results.trafficStats.avgRps} req/s
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular">
                        {detailB.results.trafficStats.peakRps} / {detailB.results.trafficStats.avgRps} req/s
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right">
                        <DeltaCell
                          a={detailA.results.trafficStats.peakRps}
                          b={detailB.results.trafficStats.peakRps}
                          format={(v) => `${v.toFixed(1)} req/s`}
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Storage / Data Out</td>
                      <td className="py-2.5 px-3 font-mono tabular">
                        {detailA.workload.storageGb} GB / {detailA.workload.dataOutGb} GB
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular">
                        {detailB.workload.storageGb} GB / {detailB.workload.dataOutGb} GB
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right font-mono text-ink-muted">—</td>
                    </tr>
                    <tr className="bg-accent-subtle/40">
                      <td className="py-3 pl-5 pr-3 font-semibold text-ink">Lowest Core Monthly Total</td>
                      <td className="py-3 px-3 font-mono font-semibold tabular text-ink">
                        {formatINR(detailA.cheapestMonthlyCost)}
                        <div className="text-[10px] font-sans font-normal text-ink-muted">{detailA.recommendedOption}</div>
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold tabular text-ink">
                        {formatINR(detailB.cheapestMonthlyCost)}
                        <div className="text-[10px] font-sans font-normal text-ink-muted">{detailB.recommendedOption}</div>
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
                          <td className="py-2.5 px-3 font-mono tabular">{formatINR(optA.totalCost)}</td>
                          <td className="py-2.5 px-3 font-mono tabular">{formatINR(optB.totalCost)}</td>
                          <td className="py-2.5 pl-3 pr-5 text-right">
                            <DeltaCell a={optA.totalCost} b={optB.totalCost} format={formatINR} />
                          </td>
                        </tr>
                      );
                    })}
                    <tr>
                      <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Over-provisioning waste</td>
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
                      <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">Money saved by scaling</td>
                      <td className="py-2.5 px-3 font-mono tabular text-ok">
                        {formatINR(detailA.results.elasticity.primary.moneySavedByScaling)}/mo
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular text-ok">
                        {formatINR(detailB.results.elasticity.primary.moneySavedByScaling)}/mo
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-right">
                        <DeltaCell
                          a={detailA.results.elasticity.primary.moneySavedByScaling}
                          b={detailB.results.elasticity.primary.moneySavedByScaling}
                          format={formatINR}
                          lowerIsBetter={false}
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pl-5 pr-3 text-ink-secondary font-medium">SLA breach hours</td>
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
          )}

          {/* Full saved scenarios registry */}
          <section className="panel overflow-hidden">
            <div className="panel-header">
              <h2 className="text-sm font-semibold text-ink">
                Saved Scenarios ({scenarios.length})
              </h2>
              <span className="text-[11px] text-ink-muted">Stored in Neon PostgreSQL</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                    <th className="py-2.5 pl-5 pr-3 text-left font-medium">Scenario</th>
                    <th className="py-2.5 px-3 text-left font-medium">Verdict</th>
                    <th className="py-2.5 px-3 text-right font-medium">Peak RPS</th>
                    <th className="py-2.5 px-3 text-right font-medium">Lowest / mo</th>
                    <th className="py-2.5 px-3 text-right font-medium">Breaches</th>
                    <th className="py-2.5 px-3 text-left font-medium">Saved</th>
                    <th className="py-2.5 pl-3 pr-5 text-right font-medium">Actions</th>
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
                      <td className="py-2.5 px-3">
                        <span className="badge badge-neutral">
                          {s.serviceModel} · {s.deploymentModel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular">{s.peakRps} req/s</td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium tabular">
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
                          className="inline-flex items-center justify-center rounded p-1 text-ink-muted hover:text-breach hover:bg-breach-subtle transition-colors"
                          title={`Delete ${s.name}`}
                          aria-label={`Delete ${s.name}`}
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
