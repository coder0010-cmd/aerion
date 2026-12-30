import { create } from 'zustand';
import type {
  BypassRatio,
  CameraPreset,
  CutawayMode,
  LightingPreset,
  SliceAxis,
  ViewMode,
  WorkspaceTab,
} from '../types/engine';

export interface AerionState {
  workspaceTab: WorkspaceTab;
  viewMode: ViewMode;
  cutawayMode: CutawayMode;
  lightingPreset: LightingPreset;
  throttle: number; // 0..1
  bypassRatio: BypassRatio;
  thrustReverser: boolean;
  thermalMode: boolean;
  sliceAxis: SliceAxis;
  slicePos: number; // 0..1
  explodeAmount: number; // 0..1
  assemblyStep: number; // 1..10
  showAirflow: boolean;
  showStations: boolean;
  showConnections: boolean;
  selectedId: string | null;
  hoveredId: string | null;
  isolatedId: string | null;
  hiddenIds: Record<string, boolean>;
  playing: boolean;
  speed: number;
  tourActive: boolean;
  tourStep: number;
  audioOn: boolean;
  axiomOpen: boolean;
  compareId: string | null;
  activeFaultId: string | null;
  leftOpen: boolean;
  rightOpen: boolean;
  zenMode: boolean;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  customCamera: { pos: [number, number, number]; target: [number, number, number] } | null;

  // Actions
  setWorkspaceTab: (tab: WorkspaceTab) => void;
  setViewMode: (mode: ViewMode) => void;
  setCutawayMode: (mode: CutawayMode) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  setThrottle: (v: number) => void;
  setBypassRatio: (bpr: BypassRatio) => void;
  toggleThrustReverser: () => void;
  setThermalMode: (on: boolean) => void;
  setSliceAxis: (axis: SliceAxis) => void;
  setSlicePos: (pos: number) => void;
  setExplodeAmount: (v: number) => void;
  setAssemblyStep: (step: number) => void;
  setShowAirflow: (on: boolean) => void;
  setShowStations: (on: boolean) => void;
  setShowConnections: (on: boolean) => void;
  selectComponent: (id: string | null, openInspector?: boolean) => void;
  setHoveredId: (id: string | null) => void;
  isolateComponent: (id: string | null) => void;
  toggleHidden: (id: string) => void;
  showAllComponents: () => void;
  setPlaying: (on: boolean) => void;
  setSpeed: (s: number) => void;
  startTour: () => void;
  stopTour: () => void;
  setTourStep: (step: number) => void;
  toggleAudio: () => void;
  setAxiomOpen: (open: boolean) => void;
  toggleAxiom: () => void;
  setCompareId: (id: string | null) => void;
  activateFault: (faultId: string | null, camera?: [number, number, number], target?: [number, number, number], componentId?: string) => void;
  setLeftOpen: (open: boolean) => void;
  setRightOpen: (open: boolean) => void;
  toggleZenMode: () => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  flyTo: (pos: [number, number, number], target: [number, number, number]) => void;
  resetAssembly: () => void;
}

const isDesktopDefault =
  typeof window !== 'undefined' ? window.innerWidth >= 1180 : true;

export const useAerionStore = create<AerionState>((set) => ({
  workspaceTab: 'lab',
  viewMode: 'cutaway',
  cutawayMode: 'half',
  lightingPreset: 'hangar',
  throttle: 0.62,
  bypassRatio: 9,
  thrustReverser: false,
  thermalMode: false,
  sliceAxis: 'none',
  slicePos: 0.52,
  explodeAmount: 0,
  assemblyStep: 10,
  showAirflow: false,
  showStations: false,
  showConnections: false,
  selectedId: null,
  hoveredId: null,
  isolatedId: null,
  hiddenIds: {},
  playing: true,
  speed: 1,
  tourActive: false,
  tourStep: 0,
  audioOn: false,
  axiomOpen: false,
  compareId: null,
  activeFaultId: null,
  leftOpen: isDesktopDefault,
  rightOpen: isDesktopDefault,
  zenMode: false,
  cameraPreset: 'hero',
  cameraTrigger: 0,
  customCamera: null,

  setWorkspaceTab: (workspaceTab) => set({ workspaceTab }),

  setViewMode: (mode) =>
    set((s) => {
      if (mode === 'external') {
        return {
          viewMode: mode,
          cutawayMode: 'full',
          explodeAmount: 0,
          assemblyStep: 10,
          sliceAxis: 'none',
          isolatedId: null,
          showAirflow: false,
          tourActive: false,
        };
      }
      if (mode === 'cutaway') {
        return {
          viewMode: mode,
          cutawayMode: s.cutawayMode === 'full' ? 'half' : s.cutawayMode,
          explodeAmount: 0,
          assemblyStep: 10,
          isolatedId: null,
        };
      }
      if (mode === 'exploded') {
        return {
          viewMode: mode,
          explodeAmount: s.explodeAmount < 0.15 ? 0.65 : s.explodeAmount,
          cutawayMode: 'half',
          assemblyStep: 10,
          isolatedId: null,
          tourActive: false,
        };
      }
      if (mode === 'airflow') {
        return {
          viewMode: mode,
          showAirflow: true,
          cutawayMode: s.cutawayMode === 'full' ? 'half' : s.cutawayMode,
          explodeAmount: 0,
          assemblyStep: 10,
          isolatedId: null,
        };
      }
      if (mode === 'inspection') {
        return {
          viewMode: mode,
          cutawayMode: 'transparent',
          explodeAmount: 0,
          assemblyStep: 10,
          rightOpen: true,
        };
      }
      // assembly
      return {
        viewMode: mode,
        assemblyStep: s.assemblyStep === 10 ? 2 : s.assemblyStep,
        explodeAmount: 0,
        cutawayMode: 'half',
        isolatedId: null,
        tourActive: false,
      };
    }),

  setCutawayMode: (cutawayMode) =>
    set({ cutawayMode, viewMode: cutawayMode === 'full' ? 'external' : 'cutaway' }),

  setLightingPreset: (lightingPreset) => set({ lightingPreset }),
  setThrottle: (throttle) => set({ throttle: Math.max(0, Math.min(1, throttle)) }),
  setBypassRatio: (bypassRatio) => set({ bypassRatio }),
  toggleThrustReverser: () =>
    set((s) => ({
      thrustReverser: !s.thrustReverser,
      showAirflow: !s.thrustReverser ? true : s.showAirflow,
    })),
  setThermalMode: (thermalMode) => set({ thermalMode }),
  setSliceAxis: (sliceAxis) => set({ sliceAxis }),
  setSlicePos: (slicePos) => set({ slicePos: Math.max(0, Math.min(1, slicePos)) }),
  setExplodeAmount: (explodeAmount) =>
    set({
      explodeAmount: Math.max(0, Math.min(1, explodeAmount)),
      viewMode: explodeAmount > 0.02 ? 'exploded' : 'cutaway',
    }),
  setAssemblyStep: (assemblyStep) =>
    set({
      assemblyStep: Math.max(1, Math.min(10, Math.round(assemblyStep))),
      viewMode: assemblyStep < 10 ? 'assembly' : 'cutaway',
    }),
  setShowAirflow: (showAirflow) => set({ showAirflow }),
  setShowStations: (showStations) => set({ showStations }),
  setShowConnections: (showConnections) => set({ showConnections }),

  selectComponent: (id, openInspector = true) =>
    set((s) => ({
      selectedId: id,
      rightOpen: id && openInspector && !s.zenMode ? true : s.rightOpen,
      showConnections: id ? s.showConnections : false,
    })),

  setHoveredId: (hoveredId) => set({ hoveredId }),
  isolateComponent: (isolatedId) => set({ isolatedId, selectedId: isolatedId }),

  toggleHidden: (id) =>
    set((s) => ({
      hiddenIds: { ...s.hiddenIds, [id]: !s.hiddenIds[id] },
    })),

  showAllComponents: () => set({ hiddenIds: {}, isolatedId: null }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),

  startTour: () =>
    set({
      workspaceTab: 'lab',
      tourActive: true,
      tourStep: 0,
      cutawayMode: 'half',
      explodeAmount: 0,
      assemblyStep: 10,
      sliceAxis: 'none',
      isolatedId: null,
      showAirflow: true,
      showStations: true,
      rightOpen: true,
    }),
  stopTour: () => set({ tourActive: false, customCamera: null }),
  setTourStep: (tourStep) => set({ tourStep }),
  toggleAudio: () => set((s) => ({ audioOn: !s.audioOn })),
  setAxiomOpen: (axiomOpen) => set({ axiomOpen }),
  toggleAxiom: () => set((s) => ({ axiomOpen: !s.axiomOpen })),
  setCompareId: (compareId) => set({ compareId }),

  activateFault: (activeFaultId, camera, target, componentId) =>
    set((s) => ({
      activeFaultId,
      selectedId: componentId ?? s.selectedId,
      cutawayMode: activeFaultId ? 'half' : s.cutawayMode,
      explodeAmount: activeFaultId ? 0 : s.explodeAmount,
      assemblyStep: 10,
      isolatedId: null,
      customCamera: camera && target ? { pos: camera, target } : null,
      cameraTrigger: camera ? s.cameraTrigger + 1 : s.cameraTrigger,
    })),

  setLeftOpen: (leftOpen) => set({ leftOpen }),
  setRightOpen: (rightOpen) => set({ rightOpen }),
  toggleZenMode: () => set((s) => ({ zenMode: !s.zenMode })),

  triggerCameraPreset: (cameraPreset) =>
    set((s) => ({
      cameraPreset,
      customCamera: null,
      tourActive: false,
      cameraTrigger: s.cameraTrigger + 1,
    })),

  flyTo: (pos, target) =>
    set((s) => ({
      customCamera: { pos, target },
      cameraTrigger: s.cameraTrigger + 1,
    })),

  resetAssembly: () =>
    set((s) => ({
      viewMode: 'cutaway',
      cutawayMode: 'half',
      explodeAmount: 0,
      assemblyStep: 10,
      sliceAxis: 'none',
      slicePos: 0.52,
      isolatedId: null,
      hiddenIds: {},
      selectedId: null,
      compareId: null,
      activeFaultId: null,
      showConnections: false,
      thrustReverser: false,
      thermalMode: false,
      tourActive: false,
      cameraPreset: 'hero',
      customCamera: null,
      cameraTrigger: s.cameraTrigger + 1,
    })),
}));
