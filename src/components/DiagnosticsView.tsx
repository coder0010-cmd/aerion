import { AlertTriangle, ArrowUpRight, Gauge, Wind } from 'lucide-react';
import { DIAGNOSTIC_SCENARIOS } from '../data/diagnostics';
import { BPR_COMPARISON } from '../data/science';
import { computeTelemetry, THROTTLE_PRESETS } from '../scene/engineConfig';
import { useAerionStore } from '../store/useAerionStore';

export function DiagnosticsView() {
  const throttle = useAerionStore((s) => s.throttle);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const activeFaultId = useAerionStore((s) => s.activeFaultId);

  const setThrottle = useAerionStore((s) => s.setThrottle);
  const setBypassRatio = useAerionStore((s) => s.setBypassRatio);
  const toggleThrustReverser = useAerionStore((s) => s.toggleThrustReverser);
  const activateFault = useAerionStore((s) => s.activateFault);
  const setWorkspaceTab = useAerionStore((s) => s.setWorkspaceTab);

  const tel = computeTelemetry(throttle, bypassRatio, thrustReverser);

  return (
    <div className="h-full overflow-y-auto bg-[#080D13] p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#8193A5]/20 pb-4">
          <div>
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#FF8733]">
              MODULE // TELEMETRY &amp; EDUCATIONAL DIAGNOSTICS
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#E8F0F6]">
              Simulation Dashboard &amp; Fault Scenarios
            </h1>
            <p className="mt-1 text-xs text-[#8193A5]">
              All figures and warnings below are <strong className="text-[#E8F0F6]">illustrative educational models</strong> — never certified engine deck data or aircraft maintenance procedures.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {THROTTLE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setThrottle(p.value)}
                className={`rounded border px-2.5 py-1 font-mono-tech text-[10px] transition ${
                  Math.abs(throttle - p.value) < 0.06
                    ? 'border-[#FF8733] bg-[#FF8733]/15 text-[#FF8733]'
                    : 'border-[#8193A5]/25 bg-[#101923] text-[#8193A5] hover:text-[#E8F0F6]'
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={toggleThrustReverser}
              className={`rounded border px-2.5 py-1 font-mono-tech text-[10px] transition ${
                thrustReverser
                  ? 'border-[#00D5FF] bg-[#00D5FF]/15 text-[#00D5FF]'
                  : 'border-[#8193A5]/25 bg-[#101923] text-[#8193A5] hover:text-[#E8F0F6]'
              }`}
            >
              REV {thrustReverser ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Live Telemetry Gauges */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <TelemetryCard label="Total Airflow" value={`${Math.round(tel.totalAirflowKgS)}`} unit="kg/s" pct={(tel.totalAirflowKgS / 1400) * 100} color="#00D5FF" />
          <TelemetryCard label="Pressure Ratio" value={tel.opr.toFixed(1)} unit="OPR : 1" pct={(tel.opr / 48) * 100} color="#5F8CFF" />
          <TelemetryCard label="N1 LP Spool" value={tel.n1.toFixed(1)} unit="% RPM" pct={tel.n1} color="#00D5FF" />
          <TelemetryCard label="N2 HP Spool" value={tel.n2.toFixed(1)} unit="% RPM" pct={tel.n2} color="#E8F0F6" />
          <TelemetryCard label="EGT (Stn 5)" value={`${Math.round(tel.egtC)}`} unit="°C" pct={(tel.egtC / 1000) * 100} color="#FF8733" />
          <TelemetryCard label="Net Thrust" value={`${Math.round(tel.netThrustKn)}`} unit="kN (ill.)" pct={(Math.abs(tel.netThrustKn) / 340) * 100} color={tel.netThrustKn < 0 ? '#00D5FF' : '#FFD166'} />
        </div>

        {/* Bypass Ratio Comparator */}
        <div className="rounded-lg p-4 ae-panel">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wind className="h-4 w-4 text-[#00D5FF]" />
              <h2 className="font-display text-sm font-semibold text-[#E8F0F6]">
                Bypass Ratio (BPR) Live Concept Comparator
              </h2>
            </div>
            <span className="font-mono-tech text-[10px] text-[#8193A5]">
              Updates 3D fan diameter &amp; thrust split live!
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {BPR_COMPARISON.map((item) => {
              const active = bypassRatio === item.bpr;
              return (
                <button
                  key={item.bpr}
                  type="button"
                  onClick={() => setBypassRatio(item.bpr)}
                  className={`rounded-md border p-3 text-left transition ${
                    active
                      ? 'border-[#00D5FF] bg-[#162330]'
                      : 'border-[#8193A5]/20 bg-[#0C141D] hover:border-[#8193A5]/45'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-sm font-bold text-[#00D5FF]">
                      BPR {item.bpr}:1
                    </span>
                    <span className="font-mono-tech text-[9px] text-[#8193A5]">{item.tsfc}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#E8F0F6]">{item.name}</div>
                  <div className="text-[10.5px] text-[#8193A5]">{item.era}</div>

                  {/* Cold vs Hot thrust split bar */}
                  <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[#162330]">
                    <div className="bg-[#00B8FF]" style={{ width: `${item.bypassThrust}%` }} />
                    <div className="bg-[#FF8733]" style={{ width: `${item.coreThrust}%` }} />
                  </div>
                  <div className="mt-1 flex justify-between font-mono-tech text-[9px]">
                    <span className="text-[#00B8FF]">Cold {item.bypassThrust}%</span>
                    <span className="text-[#FF8733]">Hot {item.coreThrust}%</span>
                  </div>
                  <div className="mt-1.5 text-[10.5px] text-[#8193A5]">{item.noiseDb}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Educational Fault Scenarios */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Gauge className="h-4 w-4 text-[#FF8733]" />
            <h2 className="font-display text-sm font-semibold text-[#E8F0F6]">
              Simulated Fault Scenarios (Click to Highlight in 3D Engine)
            </h2>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {DIAGNOSTIC_SCENARIOS.map((sc) => {
              const active = activeFaultId === sc.id;
              const sevColor =
                sc.severity === 'warning'
                  ? 'border-[#FF4B4B]/50 text-[#FF8733]'
                  : sc.severity === 'caution'
                    ? 'border-[#FFD166]/45 text-[#FFD166]'
                    : 'border-[#00D5FF]/40 text-[#00D5FF]';
              return (
                <div
                  key={sc.id}
                  className={`flex flex-col justify-between rounded-lg border p-4 transition ${
                    active ? 'border-[#FF4B4B] bg-[#1A141A]' : 'border-[#8193A5]/20 bg-[#101923]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded border px-1.5 py-0.5 font-mono-tech text-[9px] uppercase ${sevColor}`}>
                        {sc.code} · {sc.severity}
                      </span>
                      <AlertTriangle className="h-3.5 w-3.5 text-[#FF8733]" />
                    </div>
                    <h3 className="mt-2 font-display text-sm font-bold text-[#E8F0F6]">{sc.title}</h3>
                    <p className="mt-1 text-xs text-[#FF8733]/90">{sc.symptom}</p>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-[#8193A5]">
                      <strong className="text-[#E8F0F6]/90">Concept:</strong> {sc.underlyingConcept}
                    </p>
                    <ul className="mt-2 space-y-1 text-[11px] text-[#8193A5]">
                      {sc.engineerInvestigates.slice(0, 2).map((step) => (
                        <li key={step} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#00D5FF]" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      activateFault(sc.id, sc.focusCamera, sc.focusTarget, sc.affectedIds[0]);
                      setWorkspaceTab('lab');
                    }}
                    className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#FF8733]/50 bg-[#FF8733]/12 px-3 py-1.5 font-mono-tech text-[10px] font-semibold uppercase text-[#FF8733] transition hover:bg-[#FF8733]/22"
                  >
                    <span>Highlight Affected Parts in 3D</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function TelemetryCard({
  label,
  value,
  unit,
  pct,
  color,
}: {
  label: string;
  value: string;
  unit: string;
  pct: number;
  color: string;
}) {
  return (
    <div className="rounded-lg p-3 ae-panel">
      <div className="font-mono-tech text-[9px] uppercase tracking-wider text-[#8193A5]">
        {label}
      </div>
      <div className="mt-1 font-mono-tech text-xl font-bold leading-none" style={{ color }}>
        {value}
      </div>
      <div className="mt-0.5 font-mono-tech text-[9px] text-[#8193A5]">{unit}</div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#162330]">
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${Math.max(3, Math.min(100, pct))}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
