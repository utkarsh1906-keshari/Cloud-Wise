import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileDown, Save } from 'lucide-react';
import { createScenario, getConfig, postEstimate } from '../lib/api.js';
import { exportScenarioPdf } from '../lib/exportPdf.js';
import WorkloadForm from '../components/WorkloadForm.jsx';
import RecommendationPanel from '../components/RecommendationPanel.jsx';
import CostComparisonTable from '../components/CostComparisonTable.jsx';
import ElasticityPanel from '../components/ElasticityPanel.jsx';
import BreakEvenChart from '../components/BreakEvenChart.jsx';
import MixedPlanCard from '../components/MixedPlanCard.jsx';
import SaveScenarioModal from '../components/SaveScenarioModal.jsx';
import { ErrorBanner, LoadingState, Toast } from '../components/StateFeedback.jsx';

function buildFormFromTemplate(template) {
  return {
    users: template.defaults.users,
    storageGb: template.defaults.storageGb,
    dataOutGb: template.defaults.dataOutGb,
    osControlRequired: template.defaults.osControlRequired,
    dataOnCampus: template.defaults.dataOnCampus,
    sharedCommunity: template.defaults.sharedCommunity,
    hourlyRps: [...template.hourlyRps],
    templateId: template.id,
  };
}

function validateClientPayload(form) {
  const errors = {};
  const users = Number(form.users);
  const storageGb = Number(form.storageGb);
  const dataOutGb = Number(form.dataOutGb);

  if (form.users === '' || !Number.isInteger(users) || users < 1 || users > 1000000) {
    errors.users = 'Enter a whole number between 1 and 10,00,000.';
  }
  if (form.storageGb === '' || !Number.isFinite(storageGb) || storageGb < 0 || storageGb > 1000000) {
    errors.storageGb = 'Enter 0 to 10,00,000 GB.';
  }
  if (form.dataOutGb === '' || !Number.isFinite(dataOutGb) || dataOutGb < 0 || dataOutGb > 1000000) {
    errors.dataOutGb = 'Enter 0 to 10,00,000 GB.';
  }

  const badHours = [];
  const cleanCurve = form.hourlyRps.map((v, i) => {
    const num = Number(v);
    if (v === '' || !Number.isFinite(num) || num < 0 || num > 100000) {
      badHours.push(`${String(i).padStart(2, '0')}:00`);
      return NaN;
    }
    return num;
  });

  if (badHours.length > 0) {
    errors.hourlyRps = `Fix hourly req/s at: ${badHours.slice(0, 6).join(', ')}${badHours.length > 6 ? '…' : ''} (0–1,00,000).`;
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    payload: {
      users,
      storageGb,
      dataOutGb,
      hourlyRps: cleanCurve,
      osControlRequired: Boolean(form.osControlRequired),
      dataOnCampus: Boolean(form.dataOnCampus),
      sharedCommunity: Boolean(form.sharedCommunity),
      templateId: form.templateId || null,
    },
  };
}

export default function HomePage() {
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [form, setForm] = useState(null);
  const [result, setResult] = useState(null);

  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState(null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(null);

  const [saveOpen, setSaveOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [toast, setToast] = useState(null);

  const runEstimate = useCallback(async (payload) => {
    setIsEvaluating(true);
    setApiError(null);
    setFieldErrors({});
    try {
      const data = await postEstimate(payload);
      setResult(data);
    } catch (err) {
      if (err.details) {
        setFieldErrors(err.details);
      }
      setApiError(err.message);
    } finally {
      setIsEvaluating(false);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setBootLoading(true);
    setBootError(null);
    try {
      const cfg = await getConfig();
      setConfig(cfg);
      const initialForm = buildFormFromTemplate(cfg.trafficTemplates[0]);
      setForm(initialForm);
      await runEstimate(initialForm);
    } catch (err) {
      setBootError(err.message);
    } finally {
      setBootLoading(false);
    }
  }, [runEstimate]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const handleApplyTemplate = (template) => {
    const nextForm = buildFormFromTemplate(template);
    setForm(nextForm);
    setFieldErrors({});
    runEstimate(nextForm);
  };

  const handleReset = () => {
    if (!config) return;
    handleApplyTemplate(config.trafficTemplates[0]);
  };

  const handleSubmit = () => {
    if (!form) return;
    const check = validateClientPayload(form);
    if (!check.ok) {
      setFieldErrors(check.errors);
      setApiError('Please fix the highlighted workload inputs before evaluating.');
      return;
    }
    runEstimate(check.payload);
  };

  const handleSaveScenario = async ({ name, description }) => {
    const check = validateClientPayload(form);
    if (!check.ok) {
      setSaveError('Please fix invalid workload inputs before saving.');
      return false;
    }
    setIsSaving(true);
    setSaveError('');
    try {
      const { scenario } = await createScenario({
        name,
        description,
        workload: check.payload,
      });
      setSaveOpen(false);
      setToast({ message: `Saved "${scenario.name}" — opening shareable URL…`, tone: 'ok' });
      navigate(`/scenario/${scenario.id}`);
      return true;
    } catch (err) {
      setSaveError(err.message);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  if (bootLoading) {
    return <LoadingState label="Loading ABES Cloud rate card and initial simulation…" />;
  }

  if (bootError || !config || !form) {
    return (
      <ErrorBanner
        title="Could not initialize CloudWise"
        message={bootError || 'Backend configuration endpoint returned an empty response.'}
        onRetry={bootstrap}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Compact page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-ink">
            Workload Cost & Service-Model Advisor
          </h1>
          <p className="text-xs text-ink-secondary">
            Configure a 24-hour workload to evaluate IaaS, PaaS, SaaS, and On-Premise options using the ABES Cloud rate card.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!result}
            onClick={() => exportScenarioPdf(result, { name: 'CloudWise Workload Report' })}
            className="btn-secondary text-xs py-2"
          >
            <FileDown className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => {
              setSaveError('');
              setSaveOpen(true);
            }}
            className="btn-accent text-xs py-2"
          >
            <Save className="h-3.5 w-3.5" />
            Save Scenario
          </button>
        </div>
      </div>

      {apiError && (
        <ErrorBanner
          title="Evaluation notice"
          message={apiError}
        />
      )}

      {/* Main two-column workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-[380px_minmax(0,1fr)] gap-5 items-start">
        <aside className="xl:sticky xl:top-20">
          <WorkloadForm
            form={form}
            setForm={setForm}
            templates={config.trafficTemplates}
            activeTemplateId={form.templateId}
            onApplyTemplate={handleApplyTemplate}
            onReset={handleReset}
            onSubmit={handleSubmit}
            isSubmitting={isEvaluating}
            errors={fieldErrors}
          />
        </aside>

        <div className="space-y-5 min-w-0">
          {!result && isEvaluating ? (
            <LoadingState label="Running cost engine and elasticity simulator…" />
          ) : result ? (
            <>
              <RecommendationPanel result={result} />
              <CostComparisonTable costs={result.costs} />
              <ElasticityPanel
                elasticity={result.elasticity}
                systemParameters={result.systemParameters}
              />
              <MixedPlanCard mixedPlan={result.costs.mixedPlan} />
              <BreakEvenChart breakEven={result.costs.breakEven} />
            </>
          ) : null}
        </div>
      </div>

      <SaveScenarioModal
        isOpen={saveOpen}
        onClose={() => setSaveOpen(false)}
        onSave={handleSaveScenario}
        isSaving={isSaving}
        serverError={saveError}
      />

      <Toast
        message={toast?.message}
        tone={toast?.tone}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
