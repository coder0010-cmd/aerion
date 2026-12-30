export type WorkspaceTab = 'lab' | 'science' | 'diagnostics' | 'validation';

export type ViewMode =
  | 'external'
  | 'cutaway'
  | 'exploded'
  | 'airflow'
  | 'inspection'
  | 'assembly';

export type CutawayMode = 'full' | 'half' | 'quarter' | 'transparent' | 'core';

export type LightingPreset = 'hangar' | 'studio' | 'blueprint';

export type SliceAxis = 'none' | 'axial' | 'radial';

export type CameraPreset = 'hero' | 'front' | 'side' | 'rear' | 'top' | 'combustor';

export type BypassRatio = 5 | 9 | 12;

export type SystemGroupId =
  | 'intake-fan'
  | 'lpc'
  | 'hpc'
  | 'combustor'
  | 'hpt'
  | 'lpt'
  | 'shafts-support'
  | 'bypass'
  | 'exhaust'
  | 'external';

export interface SystemGroupMeta {
  id: SystemGroupId;
  code: string;
  name: string;
  shortName: string;
  accent: string;
  assemblyOrder: number;
}

export interface EngineComponentSpec {
  id: string;
  code: string;
  name: string;
  group: SystemGroupId;
  category: string;
  station: string;
  location: string;
  primaryFunction: string;
  workingPrinciple: string;
  connectedIds: string[];
  material: {
    name: string;
    class: string;
    tempLimitK: number;
    coating: string;
    failureModes: string;
  };
  physicalPrinciples: string[];
  internalStructure: string;
  fidelityNote: 'established' | 'simplified' | 'illustrative';
  engineeringSignificance: string;
  /** Default camera position offset relative to focus target when inspecting */
  cameraOffset: [number, number, number];
  /** World-space focus target in assembled state */
  focusTarget: [number, number, number];
  /** Axial explode offset (along X) when explodeAmount = 1 */
  explodeOffset: [number, number, number];
  /** Representative temperature (K) at TOGA 100% for thermal heatmap overlay */
  thermalTempK: number;
  /** Assembly sequence step (1..10) */
  assemblyStep: number;
  /** Spool association if rotating */
  spool?: 'lp' | 'hp' | 'static';
  /** Whether component is an outer casing affected by cutaway modes */
  isCasing?: boolean;
}

export interface StationMeta {
  id: string;
  number: string;
  label: string;
  position: [number, number, number];
  componentId: string;
  description: string;
  /** Base ambient temp (K) and pressure (kPa) at idle / takeoff for illustrative interpolation */
  ttIdle: number;
  ttTakeoff: number;
  ptIdle: number;
  ptTakeoff: number;
  machHint: string;
  isCold: boolean;
}

export interface DiagnosticScenario {
  id: string;
  code: string;
  title: string;
  severity: 'warning' | 'caution' | 'advisory';
  affectedIds: string[];
  symptom: string;
  meaning: string;
  componentFamily: string;
  underlyingConcept: string;
  engineerInvestigates: string[];
  focusCamera: [number, number, number];
  focusTarget: [number, number, number];
}

export interface ValidationItem {
  id: string;
  system: string;
  item: string;
  classification: 'fact' | 'simplified' | 'illustrative';
  notes: string;
}

export interface GuidedTourStop {
  id: string;
  station: string;
  title: string;
  componentId: string;
  cameraPos: [number, number, number];
  target: [number, number, number];
  summary: string;
  physicsTakeaway: string;
}
