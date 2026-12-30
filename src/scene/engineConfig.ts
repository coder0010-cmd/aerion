/**
 * Single source of truth for PROJECT AERION turbofan axial coordinates (X) and radii (R).
 * Engine centerline is along the X-axis:
 *   Intake face  ≈ -3.65 (front, air enters moving toward +X)
 *   Exhaust plug ≈ +3.90 (rear, exhaust exits toward +X)
 * Proportions inspired by a modern two-spool high-bypass turbofan (~9:1 baseline BPR).
 * All dimensions are normalized illustrative laboratory units (1 unit ≈ 0.5–0.6 m).
 */

export const ENGINE_DIM = {
  // Axial stations along X
  intakeLipX: -3.55,
  fanPlaneX: -2.45,
  ogvPlaneX: -1.65,
  splitterX: -1.35,

  lpcStartX: -1.32,
  lpcEndX: -0.45,

  hpcStartX: -0.25,
  hpcEndX: 1.05,

  diffuserEndX: 1.28,
  combustorStartX: 1.28,
  combustorEndX: 1.98,

  hptNgvX: 2.04,
  hptRotorX: 2.18,

  lptStartX: 2.38,
  lptEndX: 3.18,

  rearFrameX: 3.24,
  coreNozzleStartX: 3.18,
  coreNozzleEndX: 3.68,
  plugTipX: 4.18,

  bypassDuctEndX: 1.38,
  reverserStartX: -0.35,
  reverserEndX: 1.38,

  // Radii
  nacelleOuterMaxR: 1.72,
  fanTipR: 1.46,
  fanHubR: 0.44,
  bypassInnerStartR: 0.68,

  lpShaftR: 0.088,
  hpShaftInnerR: 0.118,
  hpShaftOuterR: 0.165,

  // Core flow path radii (smoothly compressing in LPC/HPC, expanding in HPT/LPT)
  lpcInnerR: [0.35, 0.39] as [number, number],
  lpcOuterR: [0.68, 0.58] as [number, number],

  hpcInnerR: [0.38, 0.46] as [number, number],
  hpcOuterR: [0.57, 0.55] as [number, number],

  combustorInnerR: 0.44,
  combustorOuterR: 0.72,

  hptInnerR: 0.43,
  hptOuterR: 0.64,

  lptInnerR: [0.41, 0.34] as [number, number],
  lptOuterR: [0.65, 0.89] as [number, number],
} as const;

export const THROTTLE_PRESETS = [
  { id: 'idle', label: 'IDLE', value: 0.12, n1: 22, n2: 61, egtC: 410 },
  { id: 'taxi', label: 'TAXI', value: 0.28, n1: 36, n2: 71, egtC: 485 },
  { id: 'cruise', label: 'CRUISE', value: 0.68, n1: 82, n2: 91, egtC: 760 },
  { id: 'climb', label: 'CLIMB', value: 0.85, n1: 92, n2: 96, egtC: 845 },
  { id: 'toga', label: 'TOGA', value: 1.0, n1: 101, n2: 100, egtC: 925 },
] as const;

/** Computes illustrative live telemetry values from normalized throttle (0..1) and BPR. */
export function computeTelemetry(throttle: number, bpr: 5 | 9 | 12, reverser: boolean) {
  const t = Math.max(0, Math.min(1, throttle));
  const n1 = 18 + t * 83; // LP spool % RPM
  const n2 = 58 + Math.pow(t, 0.65) * 42; // HP spool % RPM
  const opr = 6 + Math.pow(t, 1.35) * 38; // Overall Pressure Ratio (illustrative sea-level)
  const egtK = 650 + Math.pow(t, 1.08) * 555; // Exhaust Gas Temp (K)
  const titK = 890 + Math.pow(t, 1.05) * 930; // Turbine Inlet Temp (K)
  const totalAirflowKgS = 140 + Math.pow(t, 1.1) * (bpr === 5 ? 480 : bpr === 9 ? 980 : 1240);
  const bypassFlowKgS = totalAirflowKgS * (bpr / (bpr + 1));
  const coreFlowKgS = totalAirflowKgS - bypassFlowKgS;
  const bypassThrustPct = bpr === 5 ? 68 : bpr === 9 ? 82 : 88;
  const coreThrustPct = 100 - bypassThrustPct;
  const maxThrustKn = bpr === 5 ? 195 : bpr === 9 ? 310 : 340;
  const netThrustKn = reverser ? -maxThrustKn * Math.pow(t, 1.3) * 0.38 : maxThrustKn * Math.pow(t, 1.5);
  const stateLabel = reverser
    ? 'THRUST REVERSAL'
    : t < 0.2
      ? 'GROUND IDLE'
      : t < 0.42
        ? 'TAXI / APPROACH'
        : t < 0.76
          ? 'CRUISE'
          : t < 0.92
            ? 'CLIMB'
            : 'TOGA MAX';
  const tsfcRel = bpr === 5 ? 1.16 : bpr === 9 ? 1.0 : 0.92;

  return {
    n1,
    n2,
    opr,
    egtK,
    egtC: egtK - 273.15,
    titK,
    totalAirflowKgS,
    bypassFlowKgS,
    coreFlowKgS,
    bypassThrustPct,
    coreThrustPct,
    netThrustKn,
    stateLabel,
    tsfcRel,
  };
}
