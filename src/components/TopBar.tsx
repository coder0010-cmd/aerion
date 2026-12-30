import {
  Activity,
  BookOpen,
  Box,
  CheckSquare,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  Sparkles,
  Sun,
  Moon,
  Grid,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { computeTelemetry } from '../scene/engineConfig';
import { useAerionStore } from '../store/useAerionStore';
import type { LightingPreset, WorkspaceTab } from '../types/engine';

const TABS: Array<{ id: WorkspaceTab; label: string; icon: typeof Box }> = [
  { id: 'lab', label: '3D Lab', icon: Box },
  { id: 'science', label: 'Engine Science', icon: BookOpen },
  { id: 'diagnostics', label: 'Diagnostics', icon: Activity },
  { id: 'validation', label: 'Validation', icon: CheckSquare },
];

const LIGHTING: Array<{ id: LightingPreset; label: string; icon: typeof Sun }> = [
  { id: 'hangar', label: 'Hangar', icon: Moon },
  { id: 'studio', label: 'Studio', icon: Sun },
  { id: 'blueprint', label: 'CAD', icon: Grid },
];

export function TopBar() {
  const workspaceTab = useAerionStore((s) => s.workspaceTab);
  const lightingPreset = useAerionStore((s) => s.lightingPreset);
  const throttle = useAerionStore((s) => s.throttle);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const audioOn = useAerionStore((s) => s.audioOn);
  const axiomOpen = useAerionStore((s) => s.axiomOpen);
  const leftOpen = useAerionStore((s) => s.leftOpen);
  const rightOpen = useAerionStore((s) => s.rightOpen);
  const zenMode = useAerionStore((s) => s.zenMode);

  const setWorkspaceTab = useAerionStore((s) => s.setWorkspaceTab);
  const setLightingPreset = useAerionStore((s) => s.setLightingPreset);
  const toggleAudio = useAerionStore((s) => s.toggleAudio);
  const toggleAxiom = useAerionStore((s) => s.toggleAxiom);
  const setLeftOpen = useAerionStore((s) => s.setLeftOpen);
  const setRightOpen = useAerionStore((s) => s.setRightOpen);
  const toggleZenMode = useAerionStore((s) => s.toggleZenMode);

  const tel = computeTelemetry(throttle, bypassRatio, thrustReverser);

  return (
    <header className="z-40 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[#8193A5]/20 bg-[#080D13] px-3 sm:px-4">
      {/* Left: AERION Wordmark */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <svg
            viewBox="0 0 28 28"
            className="h-6 w-6 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="14" cy="14" r="11" stroke="#00D5FF" strokeWidth="1.5" strokeOpacity="0.85" />
            <circle cx="14" cy="14" r="3.2" fill="#E8F0F6" />
            <path d="M14 4 L17 11 M23.5 11 L17 14 M20 22 L15 16.5 M8 22 L13 16.5 M4.5 11 L11 14" stroke="#00D5FF" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <div className="leading-none">
            <div className="font-display text-sm font-bold tracking-[0.2em] text-[#E8F0F6]">
              AERION
            </div>
            <div className="hidden font-mono-tech text-[8px] tracking-[0.16em] text-[#8193A5] sm:block">
              TURBOFAN LAB · BPR {bypassRatio}:1
            </div>
          </div>
        </div>

        <span
          className={`hidden items-center gap-1.5 rounded border px-2 py-0.5 font-mono-tech text-[9.5px] tracking-wider xl:inline-flex ${
            thrustReverser
              ? 'border-[#FF8733]/50 bg-[#FF8733]/12 text-[#FF8733]'
              : 'border-[#00D5FF]/35 bg-[#00D5FF]/10 text-[#00D5FF]'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${thrustReverser ? 'bg-[#FF8733]' : 'bg-[#00D5FF]'}`} />
          {tel.stateLabel}
        </span>
      </div>

      {/* Center: Navigation Tabs */}
      <nav aria-label="Laboratory Workspace" className="flex items-center gap-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = workspaceTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setWorkspaceTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-[#162330] text-[#00D5FF] ring-1 ring-[#00D5FF]/40'
                  : 'text-[#8193A5] hover:bg-[#101923] hover:text-[#E8F0F6]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Lighting Presets, AXIOM, Audio, Panels & Zen */}
      <div className="flex items-center gap-1.5">
        {workspaceTab === 'lab' && (
          <div className="hidden items-center gap-0.5 rounded-md border border-[#8193A5]/20 bg-[#101923] p-0.5 lg:flex">
            {LIGHTING.map((l) => {
              const Icon = l.icon;
              const active = lightingPreset === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLightingPreset(l.id)}
                  title={`${l.label} Lighting Preset`}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 font-mono-tech text-[9.5px] transition ${
                    active
                      ? 'bg-[#00D5FF]/20 text-[#00D5FF]'
                      : 'text-[#8193A5] hover:text-[#E8F0F6]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{l.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={toggleAxiom}
          title="Ask AXIOM AI anything"
          className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 font-mono-tech text-[10px] font-semibold tracking-wider transition ${
            axiomOpen
              ? 'border-[#00D5FF] bg-[#00D5FF] text-[#080D13]'
              : 'border-[#00D5FF]/55 bg-[#00D5FF]/15 text-[#00D5FF] hover:bg-[#00D5FF]/25'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">AXIOM</span>
        </button>

        <button
          type="button"
          onClick={toggleAudio}
          title={audioOn ? 'Mute turbine synthesizer' : 'Enable turbine synthesizer audio'}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition ${
            audioOn
              ? 'border-[#00D5FF]/60 bg-[#00D5FF]/15 text-[#00D5FF]'
              : 'border-[#8193A5]/25 bg-[#101923] text-[#8193A5] hover:text-[#E8F0F6]'
          }`}
        >
          {audioOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
        </button>

        {workspaceTab === 'lab' && (
          <>
            <button
              type="button"
              onClick={() => setLeftOpen(!leftOpen)}
              title="Toggle Component Hierarchy"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition ${
                leftOpen && !zenMode
                  ? 'border-[#00D5FF]/40 bg-[#162330] text-[#00D5FF]'
                  : 'border-[#8193A5]/25 bg-[#101923] text-[#8193A5] hover:text-[#E8F0F6]'
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRightOpen(!rightOpen)}
              title="Toggle Component Inspector"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition ${
                rightOpen && !zenMode
                  ? 'border-[#00D5FF]/40 bg-[#162330] text-[#00D5FF]'
                  : 'border-[#8193A5]/25 bg-[#101923] text-[#8193A5] hover:text-[#E8F0F6]'
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleZenMode}
              title={zenMode ? 'Exit Zen Viewport' : 'Zen / Cinema Mode'}
              className="hidden h-8 w-8 items-center justify-center rounded-md border border-[#8193A5]/25 bg-[#101923] text-[#8193A5] transition hover:text-[#E8F0F6] sm:inline-flex"
            >
              {zenMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </>
        )}
      </div>
    </header>
  );
}
