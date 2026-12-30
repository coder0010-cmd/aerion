import { Canvas } from '@react-three/fiber';
import {
  Flame,
  Layers,
  MoveHorizontal,
  RotateCcw,
  Scissors,
  Tag,
  Wind,
  AlertTriangle,
  FlipHorizontal2,
} from 'lucide-react';
import { Component, type ReactNode, useEffect, useState } from 'react';
import * as THREE from 'three';
import { COMPONENT_MAP } from '../data/components';
import { DIAGNOSTIC_SCENARIOS } from '../data/diagnostics';
import { useAerionStore } from '../store/useAerionStore';
import type { CameraPreset, CutawayMode } from '../types/engine';
import { AirflowSystem } from './AirflowSystem';
import { CameraRig } from './CameraRig';
import { EngineScene } from './EngineScene';
import { StationPins } from './StationPins';
import { StudioLighting } from './StudioLighting';

class ViewportErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-[#8193A5]">
          3D WebGL viewport encountered a rendering issue. Reload the page or switch browsers to reinitialize hardware acceleration.
        </div>
      );
    }
    return this.props.children;
  }
}

const CUTAWAY_OPTIONS: Array<{ id: CutawayMode; label: string }> = [
  { id: 'full', label: 'Full' },
  { id: 'half', label: 'Half' },
  { id: 'quarter', label: '90°' },
  { id: 'transparent', label: 'Ghost' },
  { id: 'core', label: 'Core' },
];

const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'hero', label: '3/4' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'top', label: 'Top' },
];

export function AerionViewport() {
  const [contextLost, setContextLost] = useState(false);

  const lightingPreset = useAerionStore((s) => s.lightingPreset);
  const viewMode = useAerionStore((s) => s.viewMode);
  const cutawayMode = useAerionStore((s) => s.cutawayMode);
  const showAirflow = useAerionStore((s) => s.showAirflow);
  const thermalMode = useAerionStore((s) => s.thermalMode);
  const sliceAxis = useAerionStore((s) => s.sliceAxis);
  const slicePos = useAerionStore((s) => s.slicePos);
  const showStations = useAerionStore((s) => s.showStations);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const explodeAmount = useAerionStore((s) => s.explodeAmount);
  const hoveredId = useAerionStore((s) => s.hoveredId);
  const activeFaultId = useAerionStore((s) => s.activeFaultId);
  const zenMode = useAerionStore((s) => s.zenMode);

  const setViewMode = useAerionStore((s) => s.setViewMode);
  const setCutawayMode = useAerionStore((s) => s.setCutawayMode);
  const setShowAirflow = useAerionStore((s) => s.setShowAirflow);
  const setThermalMode = useAerionStore((s) => s.setThermalMode);
  const setSliceAxis = useAerionStore((s) => s.setSliceAxis);
  const setSlicePos = useAerionStore((s) => s.setSlicePos);
  const setShowStations = useAerionStore((s) => s.setShowStations);
  const toggleThrustReverser = useAerionStore((s) => s.toggleThrustReverser);
  const triggerCameraPreset = useAerionStore((s) => s.triggerCameraPreset);
  const resetAssembly = useAerionStore((s) => s.resetAssembly);
  const activateFault = useAerionStore((s) => s.activateFault);

  const isMobile =
    typeof window !== 'undefined' &&
    window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;

  const hoveredSpec = hoveredId ? COMPONENT_MAP.get(hoveredId) : null;
  const activeFault = activeFaultId
    ? DIAGNOSTIC_SCENARIOS.find((d) => d.id === activeFaultId)
    : null;

  useEffect(() => {
    return () => {
      document.body.style.cursor = '';
    };
  }, []);

  const bgClass =
    lightingPreset === 'studio'
      ? 'ae-bg-studio'
      : lightingPreset === 'blueprint'
        ? 'ae-bg-blueprint'
        : 'ae-bg-hangar';

  return (
    <div className={`relative h-full w-full overflow-hidden ${bgClass}`}>
      <ViewportErrorBoundary>
        <Canvas
          dpr={isMobile ? [1, 1] : [1, 1.5]}
          camera={{ position: [-6.6, 2.25, 6.2], fov: 34, near: 0.1, far: 80 }}
          gl={{
            antialias: !isMobile,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: lightingPreset === 'studio' ? 1.12 : 1.24,
            powerPreference: isMobile ? 'default' : 'high-performance',
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => setContextLost(false);
            canvas.addEventListener('webglcontextlost', onLost);
            canvas.addEventListener('webglcontextrestored', onRestored);
          }}
          onPointerMissed={() => useAerionStore.getState().selectComponent(null, false)}
        >
          <StudioLighting />
          <EngineScene />
          <AirflowSystem />
          <StationPins />
          <CameraRig />
        </Canvas>
      </ViewportErrorBoundary>

      {contextLost && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#080D13]/90 text-sm text-[#FF8733]">
          WebGL context paused — restoring GPU renderer...
        </div>
      )}

      {/* Top Floating Quick Mode Strip + Contextual Section Bar (stacked in flow — zero overlap!) */}
      {!zenMode && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-lg p-1 ae-panel-glass">
              <ModePill
                active={viewMode === 'external' && cutawayMode === 'full'}
                onClick={() => setViewMode('external')}
                label="External"
              />
              <ModePill
                active={cutawayMode !== 'full' && viewMode !== 'exploded'}
                onClick={() => setViewMode('cutaway')}
                label="Cutaway"
                icon={<Layers className="h-3 w-3" />}
              />
              <ModePill
                active={explodeAmount > 0.02}
                onClick={() => setViewMode(explodeAmount > 0.02 ? 'cutaway' : 'exploded')}
                label="Explode"
                icon={<MoveHorizontal className="h-3 w-3" />}
              />
              <ModePill
                active={showAirflow}
                onClick={() => setShowAirflow(!showAirflow)}
                label="Airflow"
                icon={<Wind className="h-3 w-3" />}
              />
              <ModePill
                active={thermalMode}
                onClick={() => setThermalMode(!thermalMode)}
                label="Thermal"
                icon={<Flame className="h-3 w-3" />}
                accent="orange"
              />
              <ModePill
                active={sliceAxis !== 'none'}
                onClick={() => setSliceAxis(sliceAxis === 'none' ? 'axial' : sliceAxis === 'axial' ? 'radial' : 'none')}
                label={sliceAxis === 'none' ? 'Slice' : sliceAxis === 'axial' ? 'Slice X' : 'Slice Z'}
                icon={<Scissors className="h-3 w-3" />}
              />
              <ModePill
                active={showStations}
                onClick={() => setShowStations(!showStations)}
                label="Stations"
                icon={<Tag className="h-3 w-3" />}
              />
              <ModePill
                active={thrustReverser}
                onClick={toggleThrustReverser}
                label="Reverser"
                icon={<FlipHorizontal2 className="h-3 w-3" />}
              />
            </div>

            {/* Right Camera Preset Bar */}
            <div className="pointer-events-auto flex items-center gap-1 rounded-lg p-1 ae-panel-glass">
              {CAMERA_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => triggerCameraPreset(c.id)}
                  className="rounded px-2 py-1 font-mono-tech text-[10px] font-medium text-[#8193A5] transition hover:bg-[#162330] hover:text-[#E8F0F6]"
                >
                  {c.label}
                </button>
              ))}
              <button
                type="button"
                onClick={resetAssembly}
                title="Reset Assembly & Camera"
                className="ml-0.5 inline-flex items-center gap-1 rounded border border-[#8193A5]/25 px-2 py-1 font-mono-tech text-[10px] text-[#00D5FF] transition hover:border-[#00D5FF] hover:bg-[#00D5FF]/10"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-2">
            {cutawayMode !== 'full' && explodeAmount < 0.05 ? (
              <div className="pointer-events-auto flex items-center gap-1 rounded-md p-1 ae-panel-glass">
                <span className="px-1.5 font-mono-tech text-[9px] uppercase tracking-wider text-[#8193A5]">
                  Section:
                </span>
                {CUTAWAY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCutawayMode(opt.id)}
                    className={`rounded px-2 py-0.5 font-mono-tech text-[9.5px] transition ${
                      cutawayMode === opt.id
                        ? 'bg-[#00D5FF]/20 text-[#00D5FF] ring-1 ring-[#00D5FF]/50'
                        : 'text-[#8193A5] hover:text-[#E8F0F6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : <div />}

            {activeFault && (
              <div className="pointer-events-auto flex max-w-xs items-center gap-2 rounded-lg border border-[#FF4B4B]/60 bg-[#1B1014]/95 px-3 py-2 text-xs text-[#E8F0F6]">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF8733]" />
                <div className="min-w-0 flex-1">
                  <div className="font-mono-tech text-[9.5px] uppercase text-[#FF8733]">
                    {activeFault.code} · EDUCATIONAL FAULT
                  </div>
                  <div className="truncate font-medium">{activeFault.title}</div>
                </div>
                <button
                  type="button"
                  onClick={() => activateFault(null)}
                  className="rounded border border-[#8193A5]/30 px-1.5 py-0.5 font-mono-tech text-[9px] text-[#8193A5] hover:text-white"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CAD Clipping Plane Slicer Bar */}
      {!zenMode && sliceAxis !== 'none' && (
        <div className="absolute bottom-4 left-1/2 z-20 flex w-[min(360px,calc(100%-1.5rem))] -translate-x-1/2 items-center gap-3 rounded-lg px-3.5 py-2 ae-panel-glass">
          <span className="shrink-0 font-mono-tech text-[10px] uppercase text-[#00D5FF]">
            {sliceAxis === 'axial' ? 'Axial Cut' : 'Radial Cut'}
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={slicePos}
            onChange={(e) => setSlicePos(parseFloat(e.target.value))}
            className="ae-slider flex-1"
            aria-label="CAD clipping plane position"
          />
          <span className="w-9 text-right font-mono-tech text-[10px] text-[#E8F0F6]">
            {Math.round(slicePos * 100)}%
          </span>
        </div>
      )}

      {/* Thermal Heatmap Color Legend */}
      {thermalMode && (
        <div className="pointer-events-none absolute bottom-4 left-3 z-20 rounded-md px-3 py-2 ae-panel-glass">
          <div className="mb-1 font-mono-tech text-[9px] uppercase tracking-wider text-[#8193A5]">
            Illustrative Thermal Map (K)
          </div>
          <div
            className="h-2 w-44 rounded-full"
            style={{
              background:
                'linear-gradient(90deg, #00D5FF 0%, #2D7BFF 22%, #8E5CFF 46%, #FF6D2E 74%, #FFE066 100%)',
            }}
          />
          <div className="mt-1 flex justify-between font-mono-tech text-[8.5px] text-[#E8F0F6]">
            <span>288 K</span>
            <span>750 K</span>
            <span>1250 K</span>
            <span>1850 K</span>
          </div>
        </div>
      )}

      {/* Airflow Color Legend */}
      {showAirflow && !thermalMode && (
        <div className="pointer-events-none absolute bottom-4 left-3 z-20 flex flex-wrap items-center gap-3 rounded-md px-3 py-1.5 font-mono-tech text-[9px] ae-panel-glass">
          <span className="inline-flex items-center gap-1.5 text-[#E8F0F6]">
            <span className="h-2 w-2 rounded-full bg-[#00B8FF]" /> Bypass (~82% thrust)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#E8F0F6]">
            <span className="h-2 w-2 rounded-full bg-[#6CA8FF]" /> Core Compressed
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#E8F0F6]">
            <span className="h-2 w-2 rounded-full bg-[#FF8733]" /> Hot Core Exhaust
          </span>
          <span className="text-[#8193A5]">Illustrative (Not CFD)</span>
        </div>
      )}

      {/* Hover Component Identification Chip */}
      {hoveredSpec && !zenMode && (
        <div className="pointer-events-none absolute right-3 bottom-4 z-20 rounded-md border border-[#00D5FF]/50 bg-[#080D13]/95 px-3 py-1.5 shadow-lg">
          <div className="font-mono-tech text-[9px] uppercase tracking-wider text-[#00D5FF]">
            {hoveredSpec.code} · {hoveredSpec.station}
          </div>
          <div className="text-xs font-semibold text-[#E8F0F6]">{hoveredSpec.name}</div>
        </div>
      )}

      {/* Quiet studio disclaimer when idle */}
      {!showAirflow && !thermalMode && !hoveredSpec && !zenMode && (
        <div className="pointer-events-none absolute right-3 bottom-3 z-10 hidden font-mono-tech text-[9px] tracking-wider uppercase sm:block"
          style={{ color: lightingPreset === 'studio' ? '#2B3B4C' : 'rgba(129,147,165,0.75)' }}
        >
          Click any part to inspect · Drag to orbit · Illustrative Turbofan Model
        </div>
      )}
    </div>
  );
}

function ModePill({
  active,
  onClick,
  label,
  icon,
  accent = 'cyan',
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: ReactNode;
  accent?: 'cyan' | 'orange';
}) {
  const activeStyle =
    accent === 'orange'
      ? 'bg-[#FF8733]/20 text-[#FF8733] ring-1 ring-[#FF8733]/55'
      : 'bg-[#00D5FF]/20 text-[#00D5FF] ring-1 ring-[#00D5FF]/55';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded px-2 py-1 font-mono-tech text-[10px] font-medium transition ${
        active ? activeStyle : 'text-[#8193A5] hover:bg-[#162330] hover:text-[#E8F0F6]'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
