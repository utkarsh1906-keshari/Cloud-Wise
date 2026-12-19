import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, FileDown, GitCompareArrows } from 'lucide-react';
import { getScenario } from '../lib/api.js';
import { formatDateTime } from '../lib/format.js';
import { exportScenarioPdf } from '../lib/exportPdf.js';
import RecommendationPanel from '../components/RecommendationPanel.jsx';
import CostComparisonTable from '../components/CostComparisonTable.jsx';
import ElasticityPanel from '../components/ElasticityPanel.jsx';
import BreakEvenChart from '../components/BreakEvenChart.jsx';
import MixedPlanCard from '../components/MixedPlanCard.jsx';
import ResultsKpiStrip from '../components/visuals/ResultsKpiStrip.jsx';
import TrafficOverviewChart from '../components/visuals/TrafficOverviewChart.jsx';
import { ErrorBanner, LoadingState, Toast } from '../components/StateFeedback.jsx';

export default function ScenarioPage() {
  const { id } = useParams();
  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getScenario(id);
      setScenario(data.scenario);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setToast({ message: 'Shareable link copied. Anyone with this URL can view this report.', tone: 'ok' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setToast({ message: 'Could not copy automatically. Copy the link from your browser address bar.', tone: 'error' });
    }
  };

  if (loading) {
    return <LoadingState label="Opening your saved scenario…" />;
  }

  if (error || !scenario) {
    return (
      <div className="mx-auto max-w-[900px] space-y-4">
        <Link to="/" className="btn-ghost text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Advisor
        </Link>
        <ErrorBanner
          title="Could not open this saved scenario"
          message={error || 'This scenario link may be incorrect or was deleted.'}
          onRetry={load}
        />
      </div>
    );
  }

  const { results, workload } = scenario;

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-1">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <Link to="/" className="font-medium hover:text-ink inline-flex items-center gap-1">
              <ArrowLeft className="h-3 w-3" />
              Advisor
            </Link>
            <span>/</span>
            <span>Saved scenario</span>
            <span className="font-mono text-ink-secondary">#{scenario.id}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{scenario.name}</h1>
          {scenario.description && (
            <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">{scenario.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted pt-0.5">
            <span>Saved {formatDateTime(scenario.createdAt)}</span>
            <span>{workload.users.toLocaleString('en-IN')} users</span>
            <span>{workload.storageGb} GB storage</span>
            <span>{workload.dataOutGb} GB monthly transfer</span>
            <span>OS control: {workload.osControlRequired ? 'Needed' : 'Not needed'}</span>
            <span>Data on campus: {workload.dataOnCampus ? 'Yes' : 'No'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onClick={handleCopyLink} className="btn-secondary text-xs py-2">
            {copied ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Link copied' : 'Copy shareable link'}
          </button>
          <Link to={`/compare?a=${scenario.id}`} className="btn-secondary text-xs py-2">
            <GitCompareArrows className="h-3.5 w-3.5" />
            Compare with another
          </Link>
          <button
            type="button"
            onClick={() =>
              exportScenarioPdf(results, {
                id: scenario.id,
                name: scenario.name,
                description: scenario.description,
              })
            }
            className="btn-primary text-xs py-2"
          >
            <FileDown className="h-3.5 w-3.5" />
            Download PDF report
          </button>
        </div>
      </div>

      <ResultsKpiStrip result={results} />
      <RecommendationPanel result={results} />
      <CostComparisonTable
        costs={results.costs}
        recommendedServiceModel={results.recommendation.serviceModel}
      />
      <TrafficOverviewChart
        workload={results.workload}
        trafficStats={results.trafficStats}
      />
      <ElasticityPanel
        elasticity={results.elasticity}
        systemParameters={results.systemParameters}
      />
      <MixedPlanCard mixedPlan={results.costs.mixedPlan} />
      <BreakEvenChart breakEven={results.costs.breakEven} />

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={() => setToast(null)} />
    </div>
  );
}
