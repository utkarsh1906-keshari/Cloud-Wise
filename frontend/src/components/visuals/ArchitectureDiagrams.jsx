import { useEffect, useState } from 'react';

const STACK_LAYERS = [
  'Applications',
  'Data',
  'Runtime',
  'Middleware',
  'Operating System',
  'Virtualization',
  'Servers',
  'Storage',
  'Networking',
];

// Number of top layers managed by the customer (rest are managed by cloud provider)
const CUSTOMER_LAYER_COUNT = {
  IaaS: 5, // Apps, Data, Runtime, Middleware, OS
  PaaS: 2, // Apps, Data
  SaaS: 0, // Provider manages entire stack
};

export function ServiceResponsibilityDiagram({ recommendedModel = 'PaaS' }) {
  const [focused, setFocused] = useState(recommendedModel);

  useEffect(() => {
    setFocused(recommendedModel);
  }, [recommendedModel]);

  const models = ['IaaS', 'PaaS', 'SaaS'];
  const customerCount = CUSTOMER_LAYER_COUNT[focused] ?? 2;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-ink">Service Responsibility Stack</div>
        <div className="flex items-center gap-3 text-[11px] text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" aria-hidden="true" />
            You manage
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0F766E]" aria-hidden="true" />
            Provider manages
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {models.map((model) => {
          const isRec = model === recommendedModel;
          const isFocused = model === focused;
          const custLayers = CUSTOMER_LAYER_COUNT[model];

          return (
            <button
              key={model}
              type="button"
              onClick={() => setFocused(model)}
              aria-pressed={isFocused}
              className={`rounded-lg border p-2.5 text-left transition-all ${
                isRec
                  ? 'border-[#0F766E] bg-[#F0FDFA]/60 ring-1 ring-[#0F766E]/25'
                  : isFocused
                    ? 'border-[#2563EB]/60 bg-[#EFF6FF]/40'
                    : 'border-line bg-surface hover:border-line-strong'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className={`text-xs font-semibold ${isRec ? 'text-[#0F766E]' : 'text-ink'}`}>
                  {model}
                </span>
                {isRec && (
                  <span className="rounded bg-[#0F766E] px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-white whitespace-nowrap shrink-0">
                    Best fit
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {STACK_LAYERS.map((layer, idx) => {
                  const yours = idx < custLayers;
                  return (
                    <div
                      key={layer}
                      className={`rounded px-1.5 py-0.5 text-[9.5px] sm:text-[10px] font-medium truncate border ${
                        yours
                          ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                          : 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
                      }`}
                      title={`${layer}: ${yours ? 'Managed by you' : 'Managed by provider'}`}
                    >
                      {layer === 'Operating System' ? (
                        <>
                          <span className="sm:hidden">OS</span>
                          <span className="hidden sm:inline">Operating System</span>
                        </>
                      ) : (
                        layer
                      )}
                    </div>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      <div className="text-[11px] text-ink-secondary">
        <strong className="text-ink">{focused}:</strong>{' '}
        {customerCount === 0
          ? 'Provider runs all 9 layers — you just use the app.'
          : `You manage ${customerCount} layer${customerCount === 1 ? '' : 's'} (${STACK_LAYERS.slice(0, customerCount).join(', ')}); provider runs the other ${9 - customerCount}.`}
      </div>
    </div>
  );
}

function TopologySvg({ model }) {
  if (model === 'Private') {
    return (
      <svg viewBox="0 0 360 176" fill="none" className="w-full h-auto" role="img" aria-label="Private Cloud topology: users connect through a campus firewall to dedicated on-campus servers and data">
        {/* Users */}
        <rect x="12" y="64" width="66" height="48" rx="6" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
        <text x="45" y="85" textAnchor="middle" fill="#1D4ED8" fontSize="10" fontWeight="600" fontFamily="Inter, sans-serif">Users</text>
        <text x="45" y="99" textAnchor="middle" fill="#71717A" fontSize="8" fontFamily="JetBrains Mono, monospace">Campus LAN</text>

        {/* Arrow */}
        <line x1="78" y1="88" x2="114" y2="88" stroke="#2563EB" strokeWidth="1.6" />
        <polygon points="114,84 122,88 114,92" fill="#2563EB" />

        {/* Campus boundary */}
        <rect x="124" y="18" width="222" height="140" rx="8" fill="#F4F4F5" stroke="#18181B" strokeWidth="1.5" strokeDasharray="5 3" />
        <text x="235" y="36" textAnchor="middle" fill="#18181B" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">DEDICATED ON-CAMPUS BOUNDARY</text>

        {/* Firewall */}
        <rect x="138" y="64" width="42" height="48" rx="5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.4" />
        <text x="159" y="85" textAnchor="middle" fill="#B45309" fontSize="7.5" fontWeight="600" fontFamily="Inter, sans-serif">Firewall</text>
        <text x="159" y="98" textAnchor="middle" fill="#B45309" fontSize="7" fontFamily="JetBrains Mono, monospace">VPN</text>

        <line x1="180" y1="88" x2="200" y2="88" stroke="#18181B" strokeWidth="1.4" />
        <polygon points="200,84.5 207,88 200,91.5" fill="#18181B" />

        {/* Dedicated Servers */}
        <rect x="208" y="50" width="124" height="36" rx="5" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.4" />
        <text x="270" y="67" textAnchor="middle" fill="#18181B" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Private App Servers</text>
        <text x="270" y="79" textAnchor="middle" fill="#71717A" fontSize="7.5" fontFamily="JetBrains Mono, monospace">Dedicated hardware</text>

        {/* Sensitive Data */}
        <rect x="208" y="98" width="124" height="42" rx="5" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.4" />
        <text x="270" y="117" textAnchor="middle" fill="#1D4ED8" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Campus Database</text>
        <text x="270" y="130" textAnchor="middle" fill="#2563EB" fontSize="7.5" fontFamily="JetBrains Mono, monospace">Data never leaves</text>
      </svg>
    );
  }

  if (model === 'Hybrid') {
    return (
      <svg viewBox="0 0 360 176" fill="none" className="w-full h-auto" role="img" aria-label="Hybrid Cloud topology: sensitive data stays on campus while peak traffic bursts to the public cloud">
        {/* Users */}
        <rect x="10" y="64" width="54" height="48" rx="6" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
        <text x="37" y="85" textAnchor="middle" fill="#1D4ED8" fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">Users</text>
        <text x="37" y="98" textAnchor="middle" fill="#71717A" fontSize="7" fontFamily="JetBrains Mono, monospace">HTTPS</text>

        <line x1="64" y1="88" x2="80" y2="88" stroke="#2563EB" strokeWidth="1.5" />
        <polygon points="80,84.5 85,88 80,91.5" fill="#2563EB" />

        {/* On-campus private box */}
        <rect x="86" y="24" width="104" height="128" rx="7" fill="#F4F4F5" stroke="#18181B" strokeWidth="1.5" strokeDasharray="4 3" />
        <text x="138" y="42" textAnchor="middle" fill="#18181B" fontSize="8.5" fontWeight="700" fontFamily="Inter, sans-serif">ON-CAMPUS</text>
        <rect x="97" y="54" width="82" height="36" rx="5" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.3" />
        <text x="138" y="70" textAnchor="middle" fill="#18181B" fontSize="8.5" fontWeight="600" fontFamily="Inter, sans-serif">Core App</text>
        <text x="138" y="82" textAnchor="middle" fill="#71717A" fontSize="7" fontFamily="JetBrains Mono, monospace">Baseline load</text>
        <rect x="97" y="100" width="82" height="38" rx="5" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.3" />
        <text x="138" y="117" textAnchor="middle" fill="#1D4ED8" fontSize="8.5" fontWeight="600" fontFamily="Inter, sans-serif">Private Data</text>
        <text x="138" y="130" textAnchor="middle" fill="#2563EB" fontSize="7" fontFamily="JetBrains Mono, monospace">Stays local</text>

        {/* Burst link */}
        <line x1="192" y1="72" x2="241" y2="72" stroke="#D97706" strokeWidth="1.8" strokeDasharray="4 2" />
        <polygon points="241,68.5 247,72 241,75.5" fill="#D97706" />
        <text x="219" y="63" textAnchor="middle" fill="#B45309" fontSize="6.8" fontWeight="600" fontFamily="JetBrains Mono, monospace">Peak burst</text>

        {/* Secure Tunnel connector */}
        <line x1="179" y1="122" x2="255" y2="122" stroke="#D97706" strokeWidth="1.2" strokeDasharray="2 2" />
        <circle cx="179" cy="122" r="2.2" fill="#D97706" />

        {/* Public cloud burst box */}
        <rect x="249" y="24" width="102" height="128" rx="7" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.5" />
        <text x="300" y="42" textAnchor="middle" fill="#0F766E" fontSize="8.2" fontWeight="700" fontFamily="Inter, sans-serif">PUBLIC CLOUD</text>
        <rect x="260" y="54" width="80" height="44" rx="5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.3" />
        <text x="300" y="73" textAnchor="middle" fill="#0F766E" fontSize="8.5" fontWeight="600" fontFamily="Inter, sans-serif">Elastic Surge</text>
        <text x="300" y="86" textAnchor="middle" fill="#52525B" fontSize="7" fontFamily="JetBrains Mono, monospace">Auto-scales up</text>
        <rect x="260" y="108" width="80" height="30" rx="5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
        <text x="300" y="126" textAnchor="middle" fill="#B45309" fontSize="7.5" fontWeight="600" fontFamily="Inter, sans-serif">Secure Tunnel</text>
      </svg>
    );
  }

  if (model === 'Community') {
    return (
      <svg viewBox="0 0 360 176" fill="none" className="w-full h-auto" role="img" aria-label="Community Cloud topology: partner colleges share common infrastructure and governance">
        {/* Shared boundary */}
        <rect x="132" y="24" width="214" height="128" rx="8" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.5" />
        <text x="239" y="43" textAnchor="middle" fill="#0F766E" fontSize="9" fontWeight="700" fontFamily="Inter, sans-serif">SHARED CONSORTIUM CLOUD</text>
        <rect x="150" y="56" width="178" height="36" rx="5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.3" />
        <text x="239" y="73" textAnchor="middle" fill="#0F766E" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Shared App & Portal</text>
        <text x="239" y="85" textAnchor="middle" fill="#71717A" fontSize="7.5" fontFamily="JetBrains Mono, monospace">Pooled capacity & cost</text>
        <rect x="150" y="102" width="178" height="36" rx="5" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.3" />
        <text x="239" y="119" textAnchor="middle" fill="#1D4ED8" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Common Governance</text>
        <text x="239" y="131" textAnchor="middle" fill="#2563EB" fontSize="7.5" fontFamily="JetBrains Mono, monospace">Shared security rules</text>

        {/* 3 Partner Colleges */}
        {[
          { y: 28, label: 'College A' },
          { y: 74, label: 'College B' },
          { y: 120, label: 'College C' },
        ].map((c) => (
          <g key={c.label}>
            <rect x="14" y={c.y} width="78" height="28" rx="5" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.3" />
            <text x="53" y={c.y + 17.5} textAnchor="middle" fill="#18181B" fontSize="8.5" fontWeight="600" fontFamily="Inter, sans-serif">
              {c.label}
            </text>
            <line x1="92" y1={c.y + 14} x2="126" y2="88" stroke="#0F766E" strokeWidth="1.3" />
          </g>
        ))}
        <circle cx="128" cy="88" r="3" fill="#0F766E" />
      </svg>
    );
  }

  // Default: Public Cloud
  return (
    <svg viewBox="0 0 360 176" fill="none" className="w-full h-auto" role="img" aria-label="Public Cloud topology: users access auto-scaling apps, storage, and transfer inside a managed public cloud">
      {/* Users */}
      <rect x="12" y="64" width="66" height="48" rx="6" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
      <text x="45" y="85" textAnchor="middle" fill="#1D4ED8" fontSize="10" fontWeight="600" fontFamily="Inter, sans-serif">Users</text>
      <text x="45" y="99" textAnchor="middle" fill="#71717A" fontSize="8" fontFamily="JetBrains Mono, monospace">Global web</text>

      <line x1="78" y1="88" x2="112" y2="88" stroke="#2563EB" strokeWidth="1.6" />
      <polygon points="112,84 120,88 112,92" fill="#2563EB" />

      {/* Public cloud boundary */}
      <rect x="122" y="18" width="224" height="140" rx="8" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.5" />
      <text x="234" y="37" textAnchor="middle" fill="#0F766E" fontSize="9.5" fontWeight="700" fontFamily="Inter, sans-serif">PUBLIC CLOUD (PAY-AS-YOU-GO)</text>

      {/* Auto-scaling instances */}
      <rect x="138" y="52" width="192" height="42" rx="5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.4" />
      <text x="200" y="70" textAnchor="middle" fill="#0F766E" fontSize="9" fontWeight="600" fontFamily="Inter, sans-serif">Elastic Compute Pool</text>
      <text x="200" y="83" textAnchor="middle" fill="#52525B" fontSize="7.5" fontFamily="JetBrains Mono, monospace">Scales with demand</text>
      <rect x="276" y="61" width="13" height="22" rx="2" fill="#0F766E" />
      <rect x="293" y="61" width="13" height="22" rx="2" fill="#0F766E" fillOpacity="0.65" />
      <rect x="310" y="61" width="13" height="22" rx="2" fill="#CCFBF1" stroke="#0F766E" strokeWidth="1" strokeDasharray="2 2" />

      {/* Storage + Transfer */}
      <rect x="138" y="106" width="90" height="36" rx="5" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.3" />
      <text x="183" y="122" textAnchor="middle" fill="#1D4ED8" fontSize="8.5" fontWeight="600" fontFamily="Inter, sans-serif">Cloud Storage</text>
      <text x="183" y="134" textAnchor="middle" fill="#2563EB" fontSize="7.5" fontFamily="JetBrains Mono, monospace">₹2 / GB-mo</text>

      <rect x="240" y="106" width="90" height="36" rx="5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.3" />
      <text x="285" y="122" textAnchor="middle" fill="#B45309" fontSize="8.5" fontWeight="600" fontFamily="Inter, sans-serif">Data Transfer</text>
      <text x="285" y="134" textAnchor="middle" fill="#D97706" fontSize="7.5" fontFamily="JetBrains Mono, monospace">₹5 / GB out</text>
    </svg>
  );
}

export function DeploymentTopologyDiagram({ recommendedDeployment = 'Public' }) {
  const [selected, setSelected] = useState(recommendedDeployment);

  useEffect(() => {
    setSelected(recommendedDeployment);
  }, [recommendedDeployment]);

  const options = ['Public', 'Private', 'Hybrid', 'Community'];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-ink">Deployment Architecture</div>
        <div className="flex flex-wrap gap-1">
          {options.map((opt) => {
            const isRec = opt === recommendedDeployment;
            const active = opt === selected;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setSelected(opt)}
                className={`rounded px-2 py-0.5 text-[11px] font-medium border transition-colors ${
                  active
                    ? isRec
                      ? 'bg-[#0F766E] border-[#0F766E] text-white'
                      : 'bg-ink border-ink text-white'
                    : 'bg-surface border-line text-ink-secondary hover:bg-subtle'
                }`}
              >
                {opt}
                {isRec && !active ? ' •' : ''}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-line bg-canvas/70 p-3">
        <TopologySvg model={selected} />
      </div>

      <div className="flex items-center justify-between text-[11px] text-ink-secondary">
        <span>
          Showing <strong className="text-ink">{selected} Cloud</strong>
          {selected === recommendedDeployment ? ' (recommended for your inputs)' : ' (click ' + recommendedDeployment + ' to return)'}
        </span>
      </div>
    </div>
  );
}
