import { Flame, Layers, Shield, Wrench, Zap } from 'lucide-react';
import { useState } from 'react';
import { MATERIAL_MATRIX, STAGE_PRESSURE_PROFILE } from '../data/science';
import { computeTelemetry } from '../scene/engineConfig';
import { useAerionStore } from '../store/useAerionStore';

type ScienceSection = 'thermo' | 'compressor' | 'turbine' | 'materials' | 'mechanical';

const SECTIONS: Array<{ id: ScienceSection; label: string; icon: typeof Flame }> = [
  { id: 'thermo', label: 'A. Brayton Cycle', icon: Zap },
  { id: 'compressor', label: 'B. Compressor', icon: Layers },
  { id: 'turbine', label: 'C. Turbine', icon: Flame },
  { id: 'materials', label: 'D. Materials', icon: Shield },
  { id: 'mechanical', label: 'E. Mechanical', icon: Wrench },
];

export function EngineScienceView() {
  const [section, setSection] = useState<ScienceSection>('thermo');
  const throttle = useAerionStore((s) => s.throttle);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const setThrottle = useAerionStore((s) => s.setThrottle);

  const tel = computeTelemetry(throttle, bypassRatio, thrustReverser);

  // Interactive Brayton cycle geometry reacting smoothly to throttle
  const t = 0.25 + throttle * 0.75;
  // P-V normalized points (1=Intake, 2=HPC Exit, 3=Combustor Exit, 4=Turbine/Nozzle Exit)
  const pv = {
    x1: 270, y1: 185,
    x2: 145 - t * 38, y2: 140 - t * 88,
    x3: 230 - t * 18, y3: 140 - t * 88,
    x4: 295, y4: 185,
  };
  // T-S normalized points (ideal loop + real slight entropy increase dashed)
  const ts = {
    x1: 68, y1: 188,
    x2: 68 + 10 * t, y2: 152 - t * 48,
    x3: 235 + t * 25, y3: 112 - t * 72,
    x4: 255 + t * 25, y4: 174 - t * 18,
  };

  return (
    <div className="h-full overflow-y-auto bg-[#080D13] p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#8193A5]/20 pb-4">
          <div>
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#00D5FF]">
              MODULE // ENGINE SCIENCE
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#E8F0F6]">
              Turbofan Physics &amp; Engineering Foundations
            </h1>
            <p className="mt-1 text-xs text-[#8193A5]">
              Interactive thermodynamic diagrams and material profiles synced live to the Throttle Lever ({Math.round(throttle * 100)}%). All numerical curves are illustrative educational models.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-md border border-[#8193A5]/20 bg-[#101923] px-3 py-2">
            <span className="font-mono-tech text-[10px] text-[#FF8733]">THROTTLE</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={throttle}
              onChange={(e) => setThrottle(parseFloat(e.target.value))}
              className="ae-slider ae-slider-orange w-28"
            />
            <span className="w-8 text-right font-mono-tech text-[10px] text-[#E8F0F6]">
              {Math.round(throttle * 100)}%
            </span>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[#00D5FF]/50 bg-[#162330] text-[#00D5FF]'
                    : 'border-[#8193A5]/20 bg-[#101923] text-[#8193A5] hover:text-[#E8F0F6]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {s.label}
              </button>
            );
          })}
        </div>

        {/* A. THERMODYNAMICS — BRAYTON CYCLE */}
        {section === 'thermo' && (
          <div className="grid gap-4 lg:grid-cols-2">
            {/* P-V Diagram */}
            <div className="rounded-lg p-4 ae-panel">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#E8F0F6]">
                  Pressure–Volume (P–V) Diagram
                </h2>
                <span className="font-mono-tech text-[9.5px] text-[#00D5FF]">OPR {tel.opr.toFixed(1)}:1</span>
              </div>
              <svg viewBox="0 0 340 220" className="w-full rounded bg-[#080D13] p-1">
                {/* Grid */}
                {[45, 90, 135, 180].map((y) => (
                  <line key={y} x1="36" y1={y} x2="320" y2={y} stroke="rgba(129,147,165,0.14)" strokeDasharray="3 4" />
                ))}
                {/* Axes */}
                <line x1="36" y1="20" x2="36" y2="198" stroke="#8193A5" strokeWidth="1.2" />
                <line x1="36" y1="198" x2="324" y2="198" stroke="#8193A5" strokeWidth="1.2" />
                <text x="12" y="108" fill="#8193A5" fontSize="10" transform="rotate(-90 12 108)" fontFamily="JetBrains Mono">Pressure (P)</text>
                <text x="148" y="214" fill="#8193A5" fontSize="10" fontFamily="JetBrains Mono">Specific Volume (v)</text>
                {/* Loop fill */}
                <path
                  d={`M ${pv.x1} ${pv.y1} Q ${pv.x2 + 28} ${pv.y1 - 2} ${pv.x2} ${pv.y2} L ${pv.x3} ${pv.y3} Q ${pv.x3 + 22} ${pv.y4 - 4} ${pv.x4} ${pv.y4} Z`}
                  fill="rgba(0,213,255,0.10)"
                />
                {/* Compression 2→3 */}
                <path d={`M ${pv.x1} ${pv.y1} Q ${pv.x2 + 28} ${pv.y1 - 2} ${pv.x2} ${pv.y2}`} fill="none" stroke="#00D5FF" strokeWidth="2.5" />
                {/* Heat addition 3→4 */}
                <line x1={pv.x2} y1={pv.y2} x2={pv.x3} y2={pv.y3} stroke="#FF8733" strokeWidth="2.8" />
                {/* Expansion 4→5 */}
                <path d={`M ${pv.x3} ${pv.y3} Q ${pv.x3 + 22} ${pv.y4 - 4} ${pv.x4} ${pv.y4}`} fill="none" stroke="#FFD166" strokeWidth="2.5" />
                {/* Cycle closure */}
                <line x1={pv.x4} y1={pv.y4} x2={pv.x1} y2={pv.y1} stroke="#8193A5" strokeWidth="1.8" strokeDasharray="4 3" />
                {/* Nodes */}
                {[
                  [pv.x1, pv.y1, '2', '#00D5FF'],
                  [pv.x2, pv.y2, '3', '#00D5FF'],
                  [pv.x3, pv.y3, '4', '#FF8733'],
                  [pv.x4, pv.y4, '5', '#FFD166'],
                ].map(([cx, cy, lbl, col]) => (
                  <g key={String(lbl)}>
                    <circle cx={Number(cx)} cy={Number(cy)} r="5" fill={String(col)} stroke="#080D13" strokeWidth="1.5" />
                    <text x={Number(cx) + 8} y={Number(cy) - 5} fill="#E8F0F6" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono">ST {lbl}</text>
                  </g>
                ))}
              </svg>
              <p className="mt-2.5 text-xs text-[#8193A5]">
                Air compresses along <strong className="text-[#00D5FF]">2→3</strong>, receives fuel heat at near-constant pressure along <strong className="text-[#FF8733]">3→4</strong>, then expands through turbines &amp; nozzle along <strong className="text-[#FFD166]">4→5</strong>.
              </p>
            </div>

            {/* T-S Diagram */}
            <div className="rounded-lg p-4 ae-panel">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#E8F0F6]">
                  Temperature–Entropy (T–S) Diagram
                </h2>
                <span className="font-mono-tech text-[9.5px] text-[#FF8733]">TIT {Math.round(tel.titK)} K</span>
              </div>
              <svg viewBox="0 0 340 220" className="w-full rounded bg-[#080D13] p-1">
                {[45, 90, 135, 180].map((y) => (
                  <line key={y} x1="36" y1={y} x2="320" y2={y} stroke="rgba(129,147,165,0.14)" strokeDasharray="3 4" />
                ))}
                <line x1="36" y1="20" x2="36" y2="198" stroke="#8193A5" strokeWidth="1.2" />
                <line x1="36" y1="198" x2="324" y2="198" stroke="#8193A5" strokeWidth="1.2" />
                <text x="12" y="122" fill="#8193A5" fontSize="10" transform="rotate(-90 12 122)" fontFamily="JetBrains Mono">Temp (T)</text>
                <text x="155" y="214" fill="#8193A5" fontSize="10" fontFamily="JetBrains Mono">Entropy (s)</text>
                {/* Ideal vertical compression/expansion reference */}
                <line x1={ts.x1} y1={ts.y1} x2={ts.x1} y2={ts.y2} stroke="rgba(0,213,255,0.28)" strokeDasharray="3 3" />
                <line x1={ts.x3} y1={ts.y3} x2={ts.x3} y2={ts.y4} stroke="rgba(255,209,102,0.28)" strokeDasharray="3 3" />
                {/* Real irreversible loop */}
                <path
                  d={`M ${ts.x1} ${ts.y1} L ${ts.x2} ${ts.y2} Q ${(ts.x2 + ts.x3) / 2} ${ts.y3 + 20} ${ts.x3} ${ts.y3} L ${ts.x4} ${ts.y4} Z`}
                  fill="rgba(255,135,51,0.10)"
                />
                <line x1={ts.x1} y1={ts.y1} x2={ts.x2} y2={ts.y2} stroke="#00D5FF" strokeWidth="2.5" />
                <path d={`M ${ts.x2} ${ts.y2} Q ${(ts.x2 + ts.x3) / 2} ${ts.y3 + 20} ${ts.x3} ${ts.y3}`} fill="none" stroke="#FF8733" strokeWidth="2.8" />
                <line x1={ts.x3} y1={ts.y3} x2={ts.x4} y2={ts.y4} stroke="#FFD166" strokeWidth="2.5" />
                <line x1={ts.x4} y1={ts.y4} x2={ts.x1} y2={ts.y1} stroke="#8193A5" strokeWidth="1.8" strokeDasharray="4 3" />
                {[
                  [ts.x1, ts.y1, '2', '#00D5FF'],
                  [ts.x2, ts.y2, '3', '#00D5FF'],
                  [ts.x3, ts.y3, '4', '#FF8733'],
                  [ts.x4, ts.y4, '5', '#FFD166'],
                ].map(([cx, cy, lbl, col]) => (
                  <g key={String(lbl)}>
                    <circle cx={Number(cx)} cy={Number(cy)} r="5" fill={String(col)} stroke="#080D13" strokeWidth="1.5" />
                    <text x={Number(cx) + 7} y={Number(cy) - 5} fill="#E8F0F6" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono">ST {lbl}</text>
                  </g>
                ))}
              </svg>
              <p className="mt-2.5 text-xs text-[#8193A5]">
                Dashed vertical lines show ideal isentropic legs; real engines tilt slightly right due to aerodynamic friction &amp; cooling losses (entropy gain).
              </p>
            </div>
          </div>
        )}

        {/* B. COMPRESSOR SCIENCE */}
        {section === 'compressor' && (
          <div className="space-y-4">
            <div className="rounded-lg p-4 ae-panel">
              <h2 className="font-display text-sm font-semibold text-[#E8F0F6]">
                Axial Pressure &amp; Temperature Rise Across Stages (Illustrative Takeoff)
              </h2>
              <div className="mt-4 flex h-48 items-end gap-1.5 rounded bg-[#080D13] p-3">
                {STAGE_PRESSURE_PROFILE.map((st) => {
                  const pPct = Math.max(4, (st.pBar / 46) * 100);
                  const col =
                    st.zone === 'combustor'
                      ? '#FF8733'
                      : st.zone === 'hpt' || st.zone === 'lpt' || st.zone === 'exhaust'
                        ? '#FFD166'
                        : '#00D5FF';
                  return (
                    <div key={st.stage} className="flex flex-1 flex-col items-center gap-1">
                      <span className="font-mono-tech text-[8px] text-[#E8F0F6]">{st.pBar.toFixed(1)}</span>
                      <div
                        className="w-full rounded-t transition-all duration-300"
                        style={{ height: `${pPct}%`, backgroundColor: col, opacity: 0.85 }}
                        title={`${st.label}: ${st.pBar} bar, ${st.tK} K`}
                      />
                      <span className="font-mono-tech text-[8px] text-[#8193A5]">{st.stage}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs text-[#8193A5]">
                <CardMini title="Rotor Function" text="Adds angular velocity (kinetic energy) to air via rotating twisted airfoils." />
                <CardMini title="Stator Function" text="Decelerates swirling air in diverging passages, converting velocity into static pressure." />
                <CardMini title="Variable Stator Vanes (VSV)" text="Front HPC stators pivot with RPM to keep safe incidence angles and prevent compressor surge/stall." />
              </div>
            </div>
          </div>
        )}

        {/* C. TURBINE SCIENCE */}
        {section === 'turbine' && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg p-4 ae-panel space-y-3">
              <h2 className="font-display text-sm font-semibold text-[#FF8733]">
                Energy Extraction &amp; Shaft Matching
              </h2>
              <p className="text-xs leading-relaxed text-[#E8F0F6]/85">
                Hot high-pressure gas exits the annular combustor (Station 4) above the melting point of bare nickel alloy. Stationary <strong>Nozzle Guide Vanes (NGVs)</strong> accelerate the gas into the <strong>HPT rotor</strong>, which drives the outer hollow <strong>HP shaft (N2)</strong> to spin the HPC upstream.
              </p>
              <p className="text-xs leading-relaxed text-[#E8F0F6]/85">
                Downstream, pressure drops and volume expands dramatically—so <strong>LPT stages grow progressively taller</strong>, extracting energy onto the inner solid <strong>LP shaft (N1)</strong> to drive the massive front Fan (~80–85% of engine thrust).
              </p>
            </div>
            <div className="rounded-lg p-4 ae-panel space-y-3">
              <h2 className="font-display text-sm font-semibold text-[#00D5FF]">
                Thermal Barrier &amp; Cooling Concepts
              </h2>
              <ul className="space-y-2 text-xs text-[#E8F0F6]/85">
                <li><strong className="text-[#FF8733]">Internal Serpentine Passages:</strong> Bleed air from the HPC travels inside hollow turbine blades to absorb heat convectively.</li>
                <li><strong className="text-[#00D5FF]">Film Cooling Micro-Holes:</strong> Cool air exits laser-drilled pores to wrap the blade in a thin insulating boundary layer.</li>
                <li><strong className="text-[#FFD166]">Thermal Barrier Coating (TBC):</strong> Low-conductivity yttria-stabilized zirconia ceramic reduces metal temperature sharply beneath gas streams.</li>
              </ul>
              <p className="font-mono-tech text-[9.5px] text-[#8193A5]">Note: Cooling micro-channels are conceptual/illustrative in this model.</p>
            </div>
          </div>
        )}

        {/* D. MATERIAL SCIENCE */}
        {section === 'materials' && (
          <div className="rounded-lg p-4 ae-panel space-y-3">
            <h2 className="font-display text-sm font-semibold text-[#E8F0F6]">
              Aerospace Material Matrix Across Thermal Zones
            </h2>
            <div className="space-y-3">
              {MATERIAL_MATRIX.map((m) => (
                <div key={m.id} className="rounded-md border border-[#8193A5]/15 bg-[#0C141D] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#E8F0F6]">{m.name}</span>
                    <span className="font-mono-tech text-[10px]" style={{ color: m.color }}>
                      {m.tempRange}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#162330]">
                    <div className="h-full rounded-full" style={{ width: `${m.maxBarPct}%`, backgroundColor: m.color }} />
                  </div>
                  <div className="mt-2 grid gap-1 text-[11px] text-[#8193A5] sm:grid-cols-3">
                    <span><strong className="text-[#E8F0F6]/85">Zones:</strong> {m.zones}</span>
                    <span><strong className="text-[#E8F0F6]/85">Strength:</strong> {m.strength}</span>
                    <span><strong className="text-[#E8F0F6]/85">Risk:</strong> {m.keyRisk}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* E. MECHANICAL ENGINEERING */}
        {section === 'mechanical' && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <CardBig
              title="Concentric Dual-Spool Shafts"
              accent="#00D5FF"
              body="The inner LP shaft (N1, cyan) connects Fan+LPC straight to the LPT. Wrapped concentrically around it, the hollow HP shaft (N2, gold) connects HPC to HPT—both spin independently at optimal efficiencies."
            />
            <CardBig
              title="Bearings & Axial Thrust Balance"
              accent="#E8F0F6"
              body="Ball thrust bearings absorb huge forward/rearward aerodynamic loads while roller bearings support radial mass while permitting axial thermal expansion along hot spools."
            />
            <CardBig
              title="Labyrinth Oil Seals"
              accent="#FF8733"
              body="Non-contact knife-edge seals use pressurized bleed air differentials to keep synthetic jet lubrication safely inside bearing sumps without frictional wear at high RPM."
            />
            <CardBig
              title="Structural Load Path"
              accent="#00D5FF"
              body="Massive forward fan thrust moves through OGVs / fan frame into the forward pylon mount, while the Turbine Rear Frame (TRF) bridges hot exhaust gas to carry rear bearing loads to the wing."
            />
            <CardBig
              title="Accessory Gearbox (AGB)"
              accent="#FFD166"
              body="A radial drive shaft pulls mechanical torque off N2 to spin fuel pumps, oil pumps, electrical generators, and hydraulic pumps—and cranks N2 upward during ground start."
            />
            <CardBig
              title="Vibration & Critical Speeds"
              accent="#FF8733"
              body="Rotating imbalances scale with ω² (speed squared). Squeeze-film dampers and precise trim balancing suppress resonance across N1 and N2 operating bands."
            />
          </div>
        )}
      </div>
    </div>
  );
}

function CardMini({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded border border-[#8193A5]/15 bg-[#0C141D] p-2.5">
      <div className="font-semibold text-[#E8F0F6]">{title}</div>
      <div className="mt-1 leading-relaxed">{text}</div>
    </div>
  );
}

function CardBig({ title, accent, body }: { title: string; accent: string; body: string }) {
  return (
    <div className="rounded-lg p-4 ae-panel" style={{ borderTopColor: accent, borderTopWidth: 2 }}>
      <h3 className="font-display text-sm font-semibold text-[#E8F0F6]">{title}</h3>
      <p className="mt-2 text-xs leading-relaxed text-[#8193A5]">{body}</p>
    </div>
  );
}
