import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { GUIDED_TOUR_STOPS } from '../data/stations';
import { THROTTLE_PRESETS } from '../scene/engineConfig';
import { useAerionStore } from '../store/useAerionStore';

export function BottomDock() {
  const playing = useAerionStore((s) => s.playing);
  const speed = useAerionStore((s) => s.speed);
  const throttle = useAerionStore((s) => s.throttle);
  const explodeAmount = useAerionStore((s) => s.explodeAmount);
  const assemblyStep = useAerionStore((s) => s.assemblyStep);
  const tourActive = useAerionStore((s) => s.tourActive);
  const tourStep = useAerionStore((s) => s.tourStep);

  const setPlaying = useAerionStore((s) => s.setPlaying);
  const setSpeed = useAerionStore((s) => s.setSpeed);
  const setThrottle = useAerionStore((s) => s.setThrottle);
  const setExplodeAmount = useAerionStore((s) => s.setExplodeAmount);
  const setAssemblyStep = useAerionStore((s) => s.setAssemblyStep);
  const resetAssembly = useAerionStore((s) => s.resetAssembly);
  const startTour = useAerionStore((s) => s.startTour);
  const stopTour = useAerionStore((s) => s.stopTour);
  const setTourStep = useAerionStore((s) => s.setTourStep);
  const selectComponent = useAerionStore((s) => s.selectComponent);

  const goTour = (next: number) => {
    const clamped = Math.max(0, Math.min(GUIDED_TOUR_STOPS.length - 1, next));
    setTourStep(clamped);
    selectComponent(GUIDED_TOUR_STOPS[clamped].componentId, true);
  };

  return (
    <footer className="z-30 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#8193A5]/20 bg-[#080D13] px-3 py-2 sm:px-4">
      {/* Left: Playback & Guided Tour */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          title={playing ? 'Pause simulation' : 'Play simulation'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#00D5FF]/45 bg-[#00D5FF]/15 text-[#00D5FF] transition hover:bg-[#00D5FF]/25"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={resetAssembly}
          title="Reset engine & view"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#8193A5]/25 bg-[#101923] text-[#8193A5] hover:text-[#E8F0F6]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <select
          value={speed}
          onChange={(e) => setSpeed(parseFloat(e.target.value))}
          aria-label="Simulation speed"
          className="h-8 rounded-md border border-[#8193A5]/25 bg-[#101923] px-2 font-mono-tech text-[10px] text-[#E8F0F6] focus:border-[#00D5FF] focus:outline-none"
        >
          <option value={0.25}>0.25×</option>
          <option value={0.5}>0.5×</option>
          <option value={1}>1.0×</option>
          <option value={1.5}>1.5×</option>
          <option value={2}>2.0×</option>
        </select>

        {!tourActive ? (
          <button
            type="button"
            onClick={() => {
              startTour();
              selectComponent(GUIDED_TOUR_STOPS[0].componentId, true);
            }}
            className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-md border border-[#00D5FF]/40 bg-[#101923] px-2.5 font-mono-tech text-[10px] font-medium text-[#00D5FF] transition hover:bg-[#00D5FF]/15"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Guided Tour</span>
          </button>
        ) : (
          <div className="ml-1 flex items-center gap-1 rounded-md border border-[#00D5FF]/45 bg-[#162330] px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => goTour(tourStep - 1)}
              disabled={tourStep === 0}
              className="rounded p-1 text-[#E8F0F6] disabled:opacity-30"
              aria-label="Previous tour stop"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tech text-[10px] text-[#00D5FF]">
              {tourStep + 1}/{GUIDED_TOUR_STOPS.length}
            </span>
            <button
              type="button"
              onClick={() => goTour(tourStep + 1)}
              disabled={tourStep === GUIDED_TOUR_STOPS.length - 1}
              className="rounded p-1 text-[#E8F0F6] disabled:opacity-30"
              aria-label="Next tour stop"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={stopTour}
              className="rounded p-1 text-[#8193A5] hover:text-white"
              aria-label="Close guided tour"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Center: Interactive Throttle Lever (IDLE → TOGA) */}
      <div className="flex min-w-[210px] flex-1 items-center gap-2.5 max-w-md">
        <span className="shrink-0 font-mono-tech text-[9.5px] font-semibold uppercase tracking-wider text-[#FF8733]">
          Throttle
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={throttle}
          onChange={(e) => setThrottle(parseFloat(e.target.value))}
          className="ae-slider ae-slider-orange flex-1"
          aria-label="Engine throttle power lever"
        />
        <span className="w-10 text-right font-mono-tech text-[10.5px] font-semibold text-[#E8F0F6]">
          {Math.round(throttle * 100)}%
        </span>
        <div className="hidden items-center gap-1 xl:flex">
          {THROTTLE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setThrottle(p.value)}
              className={`rounded px-1.5 py-0.5 font-mono-tech text-[8.5px] transition ${
                Math.abs(throttle - p.value) < 0.06
                  ? 'bg-[#FF8733]/20 text-[#FF8733] ring-1 ring-[#FF8733]/40'
                  : 'text-[#8193A5] hover:text-[#E8F0F6]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Explode & Assembly Step Sliders */}
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="font-mono-tech text-[9px] uppercase tracking-wider text-[#8193A5] sm:text-[9.5px]">
            Explode
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explodeAmount}
            onChange={(e) => setExplodeAmount(parseFloat(e.target.value))}
            className="ae-slider w-16 sm:w-24"
            aria-label="Exploded view amount"
          />
          <span className="w-7 text-right font-mono-tech text-[9.5px] text-[#00D5FF]">
            {Math.round(explodeAmount * 100)}%
          </span>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <span className="font-mono-tech text-[9.5px] uppercase tracking-wider text-[#8193A5]">
            Build
          </span>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={assemblyStep}
            onChange={(e) => setAssemblyStep(parseInt(e.target.value, 10))}
            className="ae-slider w-20"
            aria-label="Assembly sequence step"
          />
          <span className="w-8 text-right font-mono-tech text-[9.5px] text-[#E8F0F6]">
            {assemblyStep}/10
          </span>
        </div>
      </div>
    </footer>
  );
}
