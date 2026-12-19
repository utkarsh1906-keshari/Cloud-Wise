import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileDown, GitCompareArrows, PencilLine, Save } from 'lucide-react';
import { createScenario, getConfig, postEstimate } from '../lib/api.js';
import { exportScenarioPdf } from '../lib/exportPdf.js';
import {
  APP_TYPE_PRESETS,
  detectTrafficPatternLabel,
} from '../lib/explanations.js';
import StepIndicator from '../components/StepIndicator.jsx';
import ApplicationStep from '../components/ApplicationStep.jsx';
import TrafficStep from '../components/TrafficStep.jsx';
import RecommendationPanel from '../components/RecommendationPanel.jsx';
import CostComparisonTable from '../components/CostComparisonTable.jsx';
import ElasticityPanel from '../components/ElasticityPanel.jsx';
import MixedPlanCard from '../components/MixedPlanCard.jsx';
import BreakEvenChart from '../components/BreakEvenChart.jsx';
import ResultsKpiStrip from '../components/visuals/ResultsKpiStrip.jsx';
import TrafficOverviewChart from '../components/visuals/TrafficOverviewChart.jsx';
import SaveScenarioModal from '../components/SaveScenarioModal.jsx';
import { ErrorBanner, LoadingState, Toast } from '../components/StateFeedback.jsx';

function buildFormFromAppPreset(preset) {
  return {
    users: preset.defaults.users,
    storageGb: preset.defaults.storageGb,
    dataOutGb: preset.defaults.dataOutGb,
    osControlRequired: preset.defaults.osControlRequired,
    dataOnCampus: preset.defaults.dataOnCampus,
    sharedCommunity: preset.defaults.sharedCommunity,
    hourlyRps: [...preset.hourlyRps],
    templateId: preset.backendTemplateId || null,
  };
}

function validateStepOne(form) {
  const errors = {};
  const users = Number(form.users);
  const storageGb = Number(form.storageGb);
  const dataOutGb = Number(form.dataOutGb);

  if (form.users === '' || !Number.isInteger(users) || users < 1 || users > 1000000) {
    errors.users = 'Please enter a whole number of users between 1 and 10,00,000.';
  }
  if (form.storageGb === '' || !Number.isFinite(storageGb) || storageGb < 0 || storageGb > 1000000) {
    errors.storageGb = 'Please enter a storage size between 0 and 10,00,000 GB.';
  }
  if (form.dataOutGb === '' || !Number.isFinite(dataOutGb) || dataOutGb < 0 || dataOutGb > 1000000) {
    errors.dataOutGb = 'Please enter monthly downloads between 0 and 10,00,000 GB.';
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

function validateTraffic(form) {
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
    return {
      ok: false,
      error: `Please enter a valid number (0–1,00,000) for: ${badHours.slice(0, 6).join(', ')}${badHours.length > 6 ? '…' : ''}.`,
      cleanCurve: null,
    };
  }

  return { ok: true, error: null, cleanCurve };
}

export default function HomePage() {
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);

  const [step, setStep] = useState(1);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(1);

  const [activeAppTypeId, setActiveAppTypeId] = useState(APP_TYPE_PRESETS[0].id);
  const [activePatternId, setActivePatternId] = useState(APP_TYPE_PRESETS[0].trafficPatternId);
  const [form, setForm] = useState(() => buildFormFromAppPreset(APP_TYPE_PRESETS[0]));
  const [result, setResult] = useState(null);

  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState(null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [trafficError, setTrafficError] = useState('');
  const [apiError, setApiError] = useState(null);

  const [saveOpen, setSaveOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [toast, setToast] = useState(null);

  const bootstrap = useCallback(async () => {
    setBootLoading(true);
    setBootError(null);
    try {
      const cfg = await getConfig();
      setConfig(cfg);
    } catch (err) {
      setBootError(err.message);
    } finally {
      setBootLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const scrollTopSmooth = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAppType = (preset) => {
    setActiveAppTypeId(preset.id);
    setActivePatternId(preset.trafficPatternId);
    setForm(buildFormFromAppPreset(preset));
    setFieldErrors({});
    setTrafficError('');
    setApiError(null);
  };

  const handleSelectTechnicalTemplate = (techPreset) => {
    if (!config) return;
    const tpl = config.trafficTemplates.find((t) => t.id === techPreset.backendTemplateId);
    if (!tpl) return;
    setActiveAppTypeId(null);
    setActivePatternId(techPreset.trafficPatternId);
    setForm({
      users: tpl.defaults.users,
      storageGb: tpl.defaults.storageGb,
      dataOutGb: tpl.defaults.dataOutGb,
      osControlRequired: tpl.defaults.osControlRequired,
      dataOnCampus: tpl.defaults.dataOnCampus,
      sharedCommunity: tpl.defaults.sharedCommunity,
      hourlyRps: [...tpl.hourlyRps],
      templateId: tpl.id,
    });
    setFieldErrors({});
    setTrafficError('');
    setApiError(null);
    setToast({ message: `Loaded "${tpl.name}" preset — review your answers below.`, tone: 'ok' });
  };

  const handleUpdateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleContinueToTraffic = () => {
    const check = validateStepOne(form);
    if (!check.ok) {
      setFieldErrors(check.errors);
      setApiError('Please check the highlighted answers before moving to the next step.');
      return;
    }
    setFieldErrors({});
    setApiError(null);
    setMaxUnlockedStep((m) => Math.max(m, 2));
    setStep(2);
    scrollTopSmooth();
  };

  const handleSelectPattern = (pattern) => {
    setActivePatternId(pattern.id);
    setTrafficError('');
    if (pattern.hourlyRps) {
      setForm((prev) => ({
        ...prev,
        hourlyRps: [...pattern.hourlyRps],
        templateId: null,
      }));
    }
  };

  const handleChangeCurve = (nextCurve, nextPatternId) => {
    setForm((prev) => ({ ...prev, hourlyRps: nextCurve, templateId: null }));
    if (nextPatternId) setActivePatternId(nextPatternId);
    if (trafficError) setTrafficError('');
  };

  const buildCleanPayload = () => {
    const step1 = validateStepOne(form);
    if (!step1.ok) {
      setFieldErrors(step1.errors);
      setStep(1);
      setApiError('Please fix the highlighted answers about your application.');
      return null;
    }
    const step2 = validateTraffic(form);
    if (!step2.ok) {
      setTrafficError(step2.error);
      setStep(2);
      return null;
    }
    return {
      users: Number(form.users),
      storageGb: Number(form.storageGb),
      dataOutGb: Number(form.dataOutGb),
      hourlyRps: step2.cleanCurve,
      osControlRequired: Boolean(form.osControlRequired),
      dataOnCampus: Boolean(form.dataOnCampus),
      sharedCommunity: Boolean(form.sharedCommunity),
      templateId: form.templateId || null,
    };
  };

  const handleEvaluate = async () => {
    const payload = buildCleanPayload();
    if (!payload) return;

    setIsEvaluating(true);
    setApiError(null);
    setTrafficError('');
    try {
      const data = await postEstimate(payload);
      setResult(data);
      setMaxUnlockedStep(3);
      setStep(3);
      scrollTopSmooth();
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      if (err.details?.hourlyRps) setTrafficError(err.details.hourlyRps);
      setApiError(err.message);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleSaveScenario = async ({ name, description }) => {
    const payload = buildCleanPayload();
    if (!payload) {
      setSaveError('Please fix any invalid workload answers before saving.');
      return false;
    }
    setIsSaving(true);
    setSaveError('');
    try {
      const { scenario } = await createScenario({
        name,
        description,
        workload: payload,
      });
      setSaveOpen(false);
      setToast({ message: `Saved "${scenario.name}" — opening your shareable link…`, tone: 'ok' });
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
    return <LoadingState label="Preparing CloudWise and loading the ABES Cloud rate card…" />;
  }

  if (bootError || !config) {
    return (
      <ErrorBanner
        title="Could not connect to CloudWise"
        message={bootError || 'The rate card configuration could not be loaded. Please try again.'}
        onRetry={bootstrap}
      />
    );
  }

  const appLabel = APP_TYPE_PRESETS.find((p) => p.id === activeAppTypeId)?.label || 'Custom workload';
  const patternLabel = detectTrafficPatternLabel(form.hourlyRps, activePatternId);
  const containerWidth = step === 3 ? 'max-w-[1160px]' : 'max-w-[900px]';

  return (
    <div className={`mx-auto ${containerWidth} space-y-6 transition-all`}>
      {/* Welcoming Consultant Intro */}
      <header className="space-y-1.5 pt-1">
        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ink leading-tight">
          Let’s find the right cloud solution for your application.
        </h1>
        <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
          Answer two short steps about your users and daily traffic. CloudWise compares five cloud and hardware options using the ABES Cloud rate card and explains what each recommendation means.
        </p>
      </header>

      {/* Guided 3-step Progress Bar */}
      <StepIndicator
        currentStep={step}
        maxUnlockedStep={maxUnlockedStep}
        onSelectStep={(nextStep) => {
          setStep(nextStep);
          setApiError(null);
          scrollTopSmooth();
        }}
      />

      {apiError && <ErrorBanner title="Please check your inputs" message={apiError} />}

      {/* Step 1: Understand the application */}
      {step === 1 && (
        <ApplicationStep
          form={form}
          activeAppTypeId={activeAppTypeId}
          onSelectAppType={handleSelectAppType}
          onSelectTechnicalTemplate={handleSelectTechnicalTemplate}
          onUpdateField={handleUpdateField}
          errors={fieldErrors}
          onContinue={handleContinueToTraffic}
        />
      )}

      {/* Step 2: Understand daily traffic */}
      {step === 2 && (
        <TrafficStep
          hourlyRps={form.hourlyRps}
          activePatternId={activePatternId}
          onSelectPattern={handleSelectPattern}
          onChangeCurve={handleChangeCurve}
          onBack={() => {
            setStep(1);
            scrollTopSmooth();
          }}
          onEvaluate={handleEvaluate}
          isSubmitting={isEvaluating}
          error={trafficError}
        />
      )}

      {/* Step 3: Recommendation, cost breakdown & scaling insights */}
      {step === 3 && (
        <div className="space-y-6">
          {!result && isEvaluating ? (
            <LoadingState label="Calculating your recommendation, costs, and scaling simulation…" />
          ) : result ? (
            <>
              {/* Summary of what you entered + clear next steps */}
              <div className="panel p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted">
                    Based on your answers
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    <strong className="text-ink">{appLabel}</strong> ·{' '}
                    {result.workload.users.toLocaleString('en-IN')} users ·{' '}
                    {result.workload.storageGb.toLocaleString('en-IN')} GB storage ·{' '}
                    {result.workload.dataOutGb.toLocaleString('en-IN')} GB monthly transfer ·{' '}
                    {patternLabel}
                    {result.workload.osControlRequired ? ' · Full OS control needed' : ''}
                    {result.workload.dataOnCampus ? ' · Data stays on campus' : ''}
                    {!result.workload.dataOnCampus && result.workload.sharedCommunity
                      ? ' · Shared with partner colleges'
                      : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      scrollTopSmooth();
                    }}
                    className="btn-secondary text-xs py-2"
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    Adjust your answers
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportScenarioPdf(result, {
                        name: `${appLabel} — CloudWise Report`,
                      })
                    }
                    className="btn-secondary text-xs py-2"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Download PDF report
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSaveError('');
                      setSaveOpen(true);
                    }}
                    className="btn-accent text-xs py-2"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save & get shareable link
                  </button>
                </div>
              </div>

              <ResultsKpiStrip result={result} />
              <RecommendationPanel result={result} />
              <CostComparisonTable
                costs={result.costs}
                recommendedServiceModel={result.recommendation.serviceModel}
              />
              <TrafficOverviewChart
                workload={result.workload}
                trafficStats={result.trafficStats}
              />
              <ElasticityPanel
                elasticity={result.elasticity}
                systemParameters={result.systemParameters}
              />
              <MixedPlanCard mixedPlan={result.costs.mixedPlan} />
              <BreakEvenChart breakEven={result.costs.breakEven} />

              {/* Calm closing CTA explaining what to do next */}
              <div className="panel p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-canvas/70">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-ink">What would you like to do next?</h3>
                  <p className="text-xs text-ink-secondary">
                    Save this estimate to get a shareable link, test another traffic pattern, or compare two saved scenarios side by side.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(2);
                      scrollTopSmooth();
                    }}
                    className="btn-secondary text-xs py-2"
                  >
                    Change traffic pattern
                  </button>
                  <Link to="/compare" className="btn-primary text-xs py-2">
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    Compare saved scenarios
                  </Link>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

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
