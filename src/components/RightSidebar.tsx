import {
  Eye,
  EyeOff,
  Focus,
  GitBranch,
  RotateCcw,
  Target,
  ArrowRight,
  GitCompare,
  Compass,
} from 'lucide-react';
import { COMPONENT_MAP, ENGINE_COMPONENTS } from '../data/components';
import { GUIDED_TOUR_STOPS } from '../data/stations';
import { computeTelemetry } from '../scene/engineConfig';
import { Sparkles } from 'lucide-react';
import { MiniPartPreview } from '../scene/MiniPartPreview';
import { useAerionStore } from '../store/useAerionStore';

const FIDELITY_BADGE = {
  established: { label: 'Established Fact', cls: 'border-[#00D5FF]/40 bg-[#00D5FF]/10 text-[#00D5FF]' },
  simplified: { label: 'Simplified Model', cls: 'border-[#8193A5]/40 bg-[#162330] text-[#E8F0F6]' },
  illustrative: { label: 'Illustrative Visual', cls: 'border-[#FF8733]/40 bg-[#FF8733]/10 text-[#FF8733]' },
};

export function RightSidebar() {
  const selectedId = useAerionStore((s) => s.selectedId);
  const isolatedId = useAerionStore((s) => s.isolatedId);
  const hiddenIds = useAerionStore((s) => s.hiddenIds);
  const showConnections = useAerionStore((s) => s.showConnections);
  const compareId = useAerionStore((s) => s.compareId);
  const tourActive = useAerionStore((s) => s.tourActive);
  const tourStep = useAerionStore((s) => s.tourStep);
  const throttle = useAerionStore((s) => s.throttle);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);

  const selectComponent = useAerionStore((s) => s.selectComponent);
  const isolateComponent = useAerionStore((s) => s.isolateComponent);
  const toggleHidden = useAerionStore((s) => s.toggleHidden);
  const setShowConnections = useAerionStore((s) => s.setShowConnections);
  const setCompareId = useAerionStore((s) => s.setCompareId);
  const flyTo = useAerionStore((s) => s.flyTo);
  const resetAssembly = useAerionStore((s) => s.resetAssembly);
  const startTour = useAerionStore((s) => s.startTour);

  const tel = computeTelemetry(throttle, bypassRatio, thrustReverser);
  const spec = selectedId ? COMPONENT_MAP.get(selectedId) : null;
  const compSpec = compareId ? COMPONENT_MAP.get(compareId) : null;
  const tourStop = tourActive ? GUIDED_TOUR_STOPS[tourStep] : null;

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-[#8193A5]/20 bg-[#101923]">
      {/* Live Mini Telemetry Header */}
      <div className="grid grid-cols-3 gap-1.5 border-b border-[#8193A5]/15 bg-[#0C141D] p-2.5 font-mono-tech">
        <div className="rounded bg-[#101923] px-2 py-1.5">
          <div className="text-[8px] text-[#8193A5]">N1 (LP)</div>
          <div className="text-xs font-semibold text-[#00D5FF]">{tel.n1.toFixed(0)}%</div>
        </div>
        <div className="rounded bg-[#101923] px-2 py-1.5">
          <div className="text-[8px] text-[#8193A5]">N2 (HP)</div>
          <div className="text-xs font-semibold text-[#E8F0F6]">{tel.n2.toFixed(0)}%</div>
        </div>
        <div className="rounded bg-[#101923] px-2 py-1.5">
          <div className="text-[8px] text-[#8193A5]">TIT (K)</div>
          <div className="text-xs font-semibold text-[#FF8733]">{Math.round(tel.titK)}</div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* Guided Tour Active Card */}
        {tourStop && (
          <div className="mb-3 rounded-lg border border-[#00D5FF]/45 bg-[#162330] p-3">
            <div className="font-mono-tech text-[9.5px] uppercase tracking-wider text-[#00D5FF]">
              TOUR {tourStep + 1}/{GUIDED_TOUR_STOPS.length} · {tourStop.station}
            </div>
            <div className="mt-1 font-display text-sm font-semibold text-[#E8F0F6]">
              {tourStop.title}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#E8F0F6]/85">{tourStop.summary}</p>
            <p className="mt-2 rounded border-l-2 border-[#FF8733] bg-[#080D13]/60 px-2 py-1.5 text-[11px] text-[#8193A5]">
              {tourStop.physicsTakeaway}
            </p>
          </div>
        )}

        {/* 1-Tap Launch for Global AXIOM AI Drawer */}
        <button
          type="button"
          onClick={() => useAerionStore.getState().setAxiomOpen(true)}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#00D5FF]/55 bg-[#00D5FF]/15 px-3 py-2 font-mono-tech text-[10.5px] font-semibold tracking-wider text-[#00D5FF] transition hover:bg-[#00D5FF]/25"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{spec ? `ASK AXIOM ABOUT ${spec.code}` : 'OPEN AXIOM AI CHAT'}</span>
        </button>

        {!spec ? (
          <div className="space-y-4 py-4">
            <div className="rounded-lg border border-dashed border-[#8193A5]/30 bg-[#0C141D] p-4 text-center">
              <Target className="mx-auto mb-2 h-6 w-6 text-[#00D5FF]" />
              <h3 className="font-display text-sm font-semibold text-[#E8F0F6]">
                Component Inspector
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#8193A5]">
                Click any part directly in the 3D engine (or select from the left hierarchy) to inspect its function, materials, physics, and connected systems.
              </p>
              <button
                type="button"
                onClick={startTour}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#00D5FF] px-3 py-1.5 text-xs font-semibold text-[#080D13] transition hover:bg-[#3CE0FF]"
              >
                <Compass className="h-3.5 w-3.5" />
                Follow a Molecule of Air
              </button>
            </div>

            <div>
              <div className="mb-2 font-mono-tech text-[9.5px] uppercase tracking-wider text-[#8193A5]">
                Quick Jump Key Systems
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {['fan-blades', 'hpc-rotors', 'combustor-liner', 'hpt-rotor', 'lp-shaft', 'hp-shaft'].map((id) => {
                  const s = COMPONENT_MAP.get(id);
                  if (!s) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectComponent(id, true)}
                      className="rounded border border-[#8193A5]/20 bg-[#162330]/70 px-2.5 py-2 text-left transition hover:border-[#00D5FF]/50"
                    >
                      <div className="font-mono-tech text-[9px] text-[#00D5FF]">{s.code}</div>
                      <div className="truncate text-[11px] font-medium text-[#E8F0F6]">{s.name.split(' ')[0]} {s.name.split(' ')[1]}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Title & Badge */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-mono-tech text-[10px] font-semibold tracking-wider text-[#00D5FF]">
                  {spec.code} · {spec.station}
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-tech text-[8.5px] uppercase ${FIDELITY_BADGE[spec.fidelityNote].cls}`}
                >
                  {FIDELITY_BADGE[spec.fidelityNote].label}
                </span>
              </div>
              <h2 className="mt-1 font-display text-base font-bold leading-snug text-[#E8F0F6]">
                {spec.name}
              </h2>
              <div className="text-[11px] text-[#8193A5]">{spec.category}</div>
            </div>

            {/* Live Isolated Mini 3D Preview (desktop) */}
            <MiniPartPreview componentId={spec.id} />

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => isolateComponent(isolatedId === spec.id ? null : spec.id)}
                className={`inline-flex items-center justify-center gap-1 rounded border px-2 py-1.5 font-mono-tech text-[10px] transition ${
                  isolatedId === spec.id
                    ? 'border-[#FF8733] bg-[#FF8733]/15 text-[#FF8733]'
                    : 'border-[#8193A5]/25 bg-[#162330] text-[#E8F0F6] hover:border-[#00D5FF]'
                }`}
              >
                <Focus className="h-3 w-3" />
                {isolatedId === spec.id ? 'Exit Isolate' : 'Isolate'}
              </button>
              <button
                type="button"
                onClick={() => setShowConnections(!showConnections)}
                className={`inline-flex items-center justify-center gap-1 rounded border px-2 py-1.5 font-mono-tech text-[10px] transition ${
                  showConnections
                    ? 'border-[#00D5FF] bg-[#00D5FF]/15 text-[#00D5FF]'
                    : 'border-[#8193A5]/25 bg-[#162330] text-[#E8F0F6] hover:border-[#00D5FF]'
                }`}
              >
                <GitBranch className="h-3 w-3" />
                Connections
              </button>
              <button
                type="button"
                onClick={() => toggleHidden(spec.id)}
                className="inline-flex items-center justify-center gap-1 rounded border border-[#8193A5]/25 bg-[#162330] px-2 py-1.5 font-mono-tech text-[10px] text-[#E8F0F6] hover:border-[#00D5FF]"
              >
                {hiddenIds[spec.id] ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {hiddenIds[spec.id] ? 'Show Part' : 'Hide Part'}
              </button>
              <button
                type="button"
                onClick={() =>
                  flyTo(
                    [
                      spec.focusTarget[0] + spec.cameraOffset[0] * 0.72,
                      spec.focusTarget[1] + spec.cameraOffset[1] * 0.72,
                      spec.focusTarget[2] + spec.cameraOffset[2] * 0.72,
                    ],
                    spec.focusTarget,
                  )
                }
                className="inline-flex items-center justify-center gap-1 rounded border border-[#8193A5]/25 bg-[#162330] px-2 py-1.5 font-mono-tech text-[10px] text-[#E8F0F6] hover:border-[#00D5FF]"
              >
                <Target className="h-3 w-3" />
                Focus View
              </button>
            </div>

            {/* Structured 10-Field Details */}
            <InfoBlock label="3. Location" value={spec.location} />
            <InfoBlock label="4. Primary Function" value={spec.primaryFunction} />
            <InfoBlock label="5. Working Principle" value={spec.workingPrinciple} />

            {/* 6. Connected Components */}
            <div className="rounded-md border border-[#8193A5]/15 bg-[#0C141D] p-2.5">
              <div className="mb-1.5 font-mono-tech text-[9px] uppercase tracking-wider text-[#00D5FF]">
                6. Connected Systems
              </div>
              <div className="flex flex-wrap gap-1">
                {spec.connectedIds.map((cid) => {
                  const target = COMPONENT_MAP.get(cid);
                  if (!target) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => selectComponent(cid, true)}
                      className="inline-flex items-center gap-1 rounded border border-[#8193A5]/25 bg-[#162330] px-2 py-0.5 text-[10px] text-[#E8F0F6] hover:border-[#00D5FF]"
                    >
                      <span>{target.code}</span>
                      <ArrowRight className="h-2.5 w-2.5 text-[#00D5FF]" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 7. Material Science */}
            <div className="rounded-md border border-[#FF8733]/25 bg-[#0C141D] p-2.5">
              <div className="mb-1 font-mono-tech text-[9px] uppercase tracking-wider text-[#FF8733]">
                7. Material Properties
              </div>
              <div className="text-xs font-semibold text-[#E8F0F6]">{spec.material.name}</div>
              <div className="mt-1 grid grid-cols-2 gap-1.5 text-[10.5px]">
                <div>
                  <span className="text-[#8193A5]">Class: </span>
                  <span className="text-[#E8F0F6]">{spec.material.class}</span>
                </div>
                <div>
                  <span className="text-[#8193A5]">Limit: </span>
                  <span className="font-mono-tech text-[#FF8733]">~{spec.material.tempLimitK} K</span>
                </div>
              </div>
              <div className="mt-1.5 text-[10.5px] text-[#8193A5]">
                <strong className="text-[#E8F0F6]/90">Coating:</strong> {spec.material.coating}
              </div>
              <div className="mt-1 text-[10.5px] text-[#8193A5]">
                <strong className="text-[#E8F0F6]/90">Risks:</strong> {spec.material.failureModes}
              </div>
            </div>

            {/* 8. Physical Principles */}
            <div className="rounded-md border border-[#8193A5]/15 bg-[#0C141D] p-2.5">
              <div className="mb-1 font-mono-tech text-[9px] uppercase tracking-wider text-[#00D5FF]">
                8. Physical Principles
              </div>
              <ul className="space-y-1 text-[11px] text-[#E8F0F6]/90">
                {spec.physicalPrinciples.map((p) => (
                  <li key={p} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#00D5FF]" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            <InfoBlock label="9. Internal Structure Notes" value={spec.internalStructure} />
            <InfoBlock label="10. Engineering Significance" value={spec.engineeringSignificance} />

            {/* Compare Two Components */}
            <div className="rounded-md border border-[#8193A5]/20 bg-[#0C141D] p-2.5">
              <div className="mb-1.5 flex items-center gap-1.5 font-mono-tech text-[9px] uppercase tracking-wider text-[#00D5FF]">
                <GitCompare className="h-3 w-3" />
                Compare Component
              </div>
              <select
                value={compareId ?? ''}
                onChange={(e) => setCompareId(e.target.value || null)}
                className="w-full rounded border border-[#8193A5]/30 bg-[#101923] px-2 py-1 text-[11px] text-[#E8F0F6] focus:border-[#00D5FF] focus:outline-none"
              >
                <option value="">Select component to compare...</option>
                {ENGINE_COMPONENTS.filter((c) => c.id !== spec.id).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>

              {compSpec && (
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
                  <div className="rounded bg-[#162330] p-1.5">
                    <div className="font-mono-tech text-[#00D5FF]">{spec.code}</div>
                    <div className="mt-0.5 text-[#8193A5]">Temp Limit:</div>
                    <div className="font-mono-tech text-[#E8F0F6]">{spec.material.tempLimitK} K</div>
                    <div className="mt-1 text-[#8193A5]">Spool:</div>
                    <div className="uppercase text-[#E8F0F6]">{spec.spool ?? 'static'}</div>
                  </div>
                  <div className="rounded bg-[#162330] p-1.5">
                    <div className="font-mono-tech text-[#FF8733]">{compSpec.code}</div>
                    <div className="mt-0.5 text-[#8193A5]">Temp Limit:</div>
                    <div className="font-mono-tech text-[#E8F0F6]">{compSpec.material.tempLimitK} K</div>
                    <div className="mt-1 text-[#8193A5]">Spool:</div>
                    <div className="uppercase text-[#E8F0F6]">{compSpec.spool ?? 'static'}</div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={resetAssembly}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#8193A5]/30 bg-[#162330] py-2 font-mono-tech text-[10px] uppercase tracking-wider text-[#E8F0F6] hover:border-[#00D5FF] hover:text-[#00D5FF]"
            >
              <RotateCcw className="h-3 w-3" />
              Return to Full Assembly
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[#8193A5]/15 bg-[#0C141D] p-2.5">
      <div className="mb-1 font-mono-tech text-[9px] uppercase tracking-wider text-[#8193A5]">
        {label}
      </div>
      <p className="text-[11.5px] leading-relaxed text-[#E8F0F6]/90">{value}</p>
    </div>
  );
}
