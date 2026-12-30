import * as THREE from 'three';
import { ENGINE_DIM } from '../engineConfig';
import {
  buildBladeRingMesh,
  createRevolvedProfile,
  createThickRevolvedShell,
  createTwistedAirfoilBlade,
  getCutawayArc,
} from '../geometry';
import type { AerionTextureSet } from '../textures';
import type { CutawayMode } from '../../types/engine';

export function tagComponent(obj: THREE.Object3D, componentId: string) {
  obj.userData.componentId = componentId;
  obj.traverse((child) => {
    child.userData.componentId = componentId;
  });
}

export interface BuilderContext {
  textures: AerionTextureSet;
  cutawayMode: CutawayMode;
  parts: Map<string, THREE.Group>;
  lpRotating: THREE.Object3D[];
  hpRotating: THREE.Object3D[];
  casings: THREE.Object3D[];
  registerMaterial: (componentId: string, mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial) => void;
  disposables: Array<{ dispose: () => void }>;
}

function track<T extends { dispose: () => void }>(ctx: BuilderContext, item: T): T {
  ctx.disposables.push(item);
  return item;
}

export function buildIntakeFanAndCompression(ctx: BuilderContext) {
  const { textures, cutawayMode } = ctx;
  const arc = getCutawayArc(cutawayMode);
  const segs = 48;

  // === A. AIR INTAKE & FAN SYSTEM ===

  // 1. Aerodynamic Intake Lip (thick gleaming curved leading edge)
  const intakeGroup = new THREE.Group();
  const lipGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [ENGINE_DIM.intakeLipX, 1.5],
        [-3.48, 1.6],
        [-3.25, 1.66],
        [-2.75, 1.71],
      ],
      inner: [
        [ENGINE_DIM.intakeLipX, 1.49],
        [-3.46, 1.42],
        [-3.22, 1.43],
        [-2.75, 1.47],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const lipMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xd4e2ee,
      map: textures.brushedTitanium,
      bumpMap: textures.titaniumBump,
      bumpScale: 0.008,
      metalness: 0.9,
      roughness: 0.22,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('intake-lip', lipMat);
  intakeGroup.add(new THREE.Mesh(lipGeo, lipMat));
  tagComponent(intakeGroup, 'intake-lip');
  ctx.parts.set('intake-lip', intakeGroup);
  ctx.casings.push(intakeGroup);

  // 2. Acoustic Inlet Liner (inner barrel ahead of fan blades)
  const acousticGroup = new THREE.Group();
  const acGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-3.3, 1.46],
        [-2.72, 1.48],
      ],
      inner: [
        [-3.3, 1.41],
        [-2.72, 1.43],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const acMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x768ca2,
      map: textures.acousticLiner,
      metalness: 0.35,
      roughness: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('acoustic-liner', acMat);
  acousticGroup.add(new THREE.Mesh(acGeo, acMat));
  tagComponent(acousticGroup, 'acoustic-liner');
  ctx.parts.set('acoustic-liner', acousticGroup);
  ctx.casings.push(acousticGroup);

  // 3. Spiral Spinner Cone (rotating with N1)
  const spinnerGroup = new THREE.Group();
  const spGeo = track(
    ctx,
    createRevolvedProfile(
      [
        [-3.18, 0.008],
        [-3.06, 0.14],
        [-2.88, 0.28],
        [-2.72, 0.38],
        [-2.58, 0.44],
      ],
      48,
    ),
  );
  const spMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.spinnerSpiral,
      metalness: 0.32,
      roughness: 0.36,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('spinner-cone', spMat);
  const spMesh = new THREE.Mesh(spGeo, spMat);
  spinnerGroup.add(spMesh);
  tagComponent(spinnerGroup, 'spinner-cone');
  ctx.parts.set('spinner-cone', spinnerGroup);
  ctx.lpRotating.push(spinnerGroup);

  // 4. Fan Rotor Hub & Forged Disc (rotating with N1)
  const hubGroup = new THREE.Group();
  const hubGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-2.62, 0.44],
        [-2.42, 0.46],
        [-2.22, 0.43],
      ],
      inner: [
        [-2.62, 0.09],
        [-2.42, 0.09],
        [-2.22, 0.09],
      ],
      segments: 48,
    }),
  );
  const hubMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x8ea4ba,
      map: textures.brushedTitanium,
      metalness: 0.85,
      roughness: 0.3,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('fan-hub', hubMat);
  hubGroup.add(new THREE.Mesh(hubGeo, hubMat));
  // Machined front flange bolts
  const boltGeo = track(ctx, new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6));
  boltGeo.rotateZ(Math.PI / 2);
  const boltMat = track(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xdbe7f2, metalness: 0.92, roughness: 0.2 }),
  );
  const bolts = new THREE.InstancedMesh(boltGeo, boltMat, 16);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dummy.position.set(-2.6, Math.sin(a) * 0.31, Math.cos(a) * 0.31);
    dummy.rotation.set(a, 0, 0);
    dummy.updateMatrix();
    bolts.setMatrixAt(i, dummy.matrix);
  }
  bolts.instanceMatrix.needsUpdate = true;
  hubGroup.add(bolts);
  tagComponent(hubGroup, 'fan-hub');
  ctx.parts.set('fan-hub', hubGroup);
  ctx.lpRotating.push(hubGroup);

  // 5. 22 Swept Wide-Chord Twisted Fan Blades (composite body + titanium leading edge highlight)
  const fanBladesGroup = new THREE.Group();
  const fanBladeGeo = track(
    ctx,
    createTwistedAirfoilBlade({
      rRoot: ENGINE_DIM.fanHubR - 0.04,
      rTip: ENGINE_DIM.fanTipR - 0.03,
      chordRoot: 0.38,
      chordTip: 0.56,
      twistRootDeg: 24,
      twistTipDeg: 58,
      sweepTip: 0.14,
      leanTip: -0.09,
      thicknessRatio: 0.075,
      camber: 0.065,
      spanSegs: 8,
      chordSegs: 10,
    }),
  );
  const fanBladeMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x768fa8,
      map: textures.carbonWeave,
      bumpMap: textures.titaniumBump,
      bumpScale: 0.005,
      metalness: 0.72,
      roughness: 0.28,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('fan-blades', fanBladeMat);
  const fanRing = buildBladeRingMesh(fanBladeGeo, fanBladeMat, 22, ENGINE_DIM.fanPlaneX);
  fanBladesGroup.add(fanRing);

  // Gleaming metallic leading-edge sheath accent strip
  const sheathGeo = track(
    ctx,
    createTwistedAirfoilBlade({
      rRoot: ENGINE_DIM.fanHubR - 0.02,
      rTip: ENGINE_DIM.fanTipR - 0.025,
      chordRoot: 0.085,
      chordTip: 0.105,
      twistRootDeg: 24,
      twistTipDeg: 58,
      sweepTip: 0.155,
      leanTip: -0.09,
      thicknessRatio: 0.22,
      camber: 0.03,
      spanSegs: 10,
      chordSegs: 6,
    }),
  );
  sheathGeo.translate(-0.18, 0, -0.01);
  const sheathMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xd9e8f5,
      metalness: 0.94,
      roughness: 0.18,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('fan-blades', sheathMat);
  fanBladesGroup.add(buildBladeRingMesh(sheathGeo, sheathMat, 22, ENGINE_DIM.fanPlaneX - 0.01));

  tagComponent(fanBladesGroup, 'fan-blades');
  ctx.parts.set('fan-blades', fanBladesGroup);
  ctx.lpRotating.push(fanBladesGroup);

  // 6. Fan Containment Casing
  const fanCaseGroup = new THREE.Group();
  const fcGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-2.75, 1.56],
        [-2.2, 1.59],
        [-1.55, 1.56],
      ],
      inner: [
        [-2.75, 1.46],
        [-2.2, 1.47],
        [-1.55, 1.45],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const fcMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x62778c,
      map: textures.brushedTitanium,
      metalness: 0.72,
      roughness: 0.36,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('fan-casing', fcMat);
  fanCaseGroup.add(new THREE.Mesh(fcGeo, fcMat));
  tagComponent(fanCaseGroup, 'fan-casing');
  ctx.parts.set('fan-casing', fanCaseGroup);
  ctx.casings.push(fanCaseGroup);

  // 7. Outlet Guide Vanes (Fan Structural Frame)
  const ogvGroup = new THREE.Group();
  const ogvGeo = track(
    ctx,
    createTwistedAirfoilBlade({
      rRoot: 0.68,
      rTip: 1.46,
      chordRoot: 0.24,
      chordTip: 0.27,
      twistRootDeg: -10,
      twistTipDeg: -3,
      sweepTip: 0.05,
      thicknessRatio: 0.11,
      camber: -0.05,
      spanSegs: 6,
      chordSegs: 8,
    }),
  );
  const ogvMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x8aa1b8,
      metalness: 0.75,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('ogv-frame', ogvMat);
  ogvGroup.add(buildBladeRingMesh(ogvGeo, ogvMat, 30, ENGINE_DIM.ogvPlaneX));
  tagComponent(ogvGroup, 'ogv-frame');
  ctx.parts.set('ogv-frame', ogvGroup);

  // === B. LOW-PRESSURE COMPRESSOR (LPC / BOOSTER) ===

  // Splitter Fairing (divides bypass cold air from core air)
  const splitterGroup = new THREE.Group();
  const splGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-1.38, 0.71],
        [-1.2, 0.75],
        [-0.78, 0.74],
        [-0.36, 0.68],
      ],
      inner: [
        [-1.38, 0.68],
        [-1.2, 0.65],
        [-0.78, 0.62],
        [-0.36, 0.58],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const splMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xb8cede,
      map: textures.brushedTitanium,
      metalness: 0.88,
      roughness: 0.25,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('splitter-fairing', splMat);
  splitterGroup.add(new THREE.Mesh(splGeo, splMat));
  tagComponent(splitterGroup, 'splitter-fairing');
  ctx.parts.set('splitter-fairing', splitterGroup);
  ctx.casings.push(splitterGroup);

  // LPC Rotors (3 stages, rotating with N1)
  const lpcRotorsGroup = new THREE.Group();
  const lpcRotorMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x80bdf0,
      map: textures.brushedTitanium,
      metalness: 0.84,
      roughness: 0.26,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('lpc-rotors', lpcRotorMat);
  const lpcDrumGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-1.28, 0.35],
        [-0.5, 0.39],
      ],
      inner: [
        [-1.28, 0.17],
        [-0.5, 0.17],
      ],
      segments: 48,
    }),
  );
  lpcRotorsGroup.add(new THREE.Mesh(lpcDrumGeo, lpcRotorMat));

  for (let st = 0; st < 3; st++) {
    const f = st / 2;
    const x = THREE.MathUtils.lerp(-1.2, -0.64, f);
    const rRoot = THREE.MathUtils.lerp(0.35, 0.38, f);
    const rTip = THREE.MathUtils.lerp(0.66, 0.58, f);
    const geo = track(
      ctx,
      createTwistedAirfoilBlade({
        rRoot,
        rTip,
        chordRoot: 0.1,
        chordTip: 0.11,
        twistRootDeg: 28,
        twistTipDeg: 44,
        thicknessRatio: 0.095,
        spanSegs: 4,
        chordSegs: 6,
      }),
    );
    lpcRotorsGroup.add(buildBladeRingMesh(geo, lpcRotorMat, 32 + st * 4, x, st * 0.13));
  }
  tagComponent(lpcRotorsGroup, 'lpc-rotors');
  ctx.parts.set('lpc-rotors', lpcRotorsGroup);
  ctx.lpRotating.push(lpcRotorsGroup);

  // LPC Stators (stationary interleaved)
  const lpcStatorsGroup = new THREE.Group();
  const lpcStatorMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x627c96,
      metalness: 0.78,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('lpc-stators', lpcStatorMat);
  for (let st = 0; st < 3; st++) {
    const f = st / 2;
    const x = THREE.MathUtils.lerp(-1.05, -0.5, f);
    const rRoot = THREE.MathUtils.lerp(0.37, 0.4, f);
    const rTip = THREE.MathUtils.lerp(0.64, 0.57, f);
    const geo = track(
      ctx,
      createTwistedAirfoilBlade({
        rRoot,
        rTip,
        chordRoot: 0.085,
        chordTip: 0.095,
        twistRootDeg: -22,
        twistTipDeg: -12,
        thicknessRatio: 0.1,
        spanSegs: 4,
        chordSegs: 6,
      }),
    );
    lpcStatorsGroup.add(buildBladeRingMesh(geo, lpcStatorMat, 36 + st * 4, x, st * 0.17));
  }
  tagComponent(lpcStatorsGroup, 'lpc-stators');
  ctx.parts.set('lpc-stators', lpcStatorsGroup);

  // LPC Outer Casing
  const lpcCaseGroup = new THREE.Group();
  const lcGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-1.32, 0.74],
        [-0.36, 0.65],
      ],
      inner: [
        [-1.32, 0.68],
        [-0.36, 0.58],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const lcMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x5d7691,
      map: textures.brushedTitanium,
      metalness: 0.76,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('lpc-casing', lcMat);
  lpcCaseGroup.add(new THREE.Mesh(lcGeo, lcMat));
  tagComponent(lpcCaseGroup, 'lpc-casing');
  ctx.parts.set('lpc-casing', lpcCaseGroup);
  ctx.casings.push(lpcCaseGroup);

  // === C. HIGH-PRESSURE COMPRESSOR (HPC) ===

  // HPC Rotors (6 tapered stages, rotating fast with N2 HP spool)
  const hpcRotorsGroup = new THREE.Group();
  const hpcRotorMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xa6bed8,
      map: textures.brushedTitanium,
      metalness: 0.88,
      roughness: 0.22,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('hpc-rotors', hpcRotorMat);
  const hpcDrumGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-0.25, 0.38],
        [1.04, 0.46],
      ],
      inner: [
        [-0.25, 0.165],
        [1.04, 0.165],
      ],
      segments: 48,
    }),
  );
  hpcRotorsGroup.add(new THREE.Mesh(hpcDrumGeo, hpcRotorMat));

  for (let st = 0; st < 6; st++) {
    const f = st / 5;
    const x = THREE.MathUtils.lerp(-0.18, 0.94, f);
    const rRoot = THREE.MathUtils.lerp(0.38, 0.455, f);
    const rTip = THREE.MathUtils.lerp(0.57, 0.548, f);
    const geo = track(
      ctx,
      createTwistedAirfoilBlade({
        rRoot,
        rTip,
        chordRoot: THREE.MathUtils.lerp(0.088, 0.068, f),
        chordTip: THREE.MathUtils.lerp(0.092, 0.072, f),
        twistRootDeg: 32,
        twistTipDeg: 46,
        thicknessRatio: 0.1,
        spanSegs: 4,
        chordSegs: 5,
      }),
    );
    hpcRotorsGroup.add(buildBladeRingMesh(geo, hpcRotorMat, 36 + st * 4, x, st * 0.11));
  }
  tagComponent(hpcRotorsGroup, 'hpc-rotors');
  ctx.parts.set('hpc-rotors', hpcRotorsGroup);
  ctx.hpRotating.push(hpcRotorsGroup);

  // HPC Stators + external VSV actuator ring bands
  const hpcStatorsGroup = new THREE.Group();
  const hpcStatorMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x6f849c,
      metalness: 0.8,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('hpc-stators', hpcStatorMat);
  for (let st = 0; st < 5; st++) {
    const f = st / 4;
    const x = THREE.MathUtils.lerp(-0.07, 0.83, f);
    const rRoot = THREE.MathUtils.lerp(0.395, 0.45, f);
    const rTip = THREE.MathUtils.lerp(0.565, 0.55, f);
    const geo = track(
      ctx,
      createTwistedAirfoilBlade({
        rRoot,
        rTip,
        chordRoot: 0.072,
        chordTip: 0.075,
        twistRootDeg: -26,
        twistTipDeg: -16,
        thicknessRatio: 0.1,
        spanSegs: 3,
        chordSegs: 5,
      }),
    );
    hpcStatorsGroup.add(buildBladeRingMesh(geo, hpcStatorMat, 40 + st * 4, x, st * 0.19));
  }
  // VSV external synchronization rings on forward HPC stages
  const vsvMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xd0a25a,
      metalness: 0.85,
      roughness: 0.28,
    }),
  );
  ctx.registerMaterial('hpc-stators', vsvMat);
  for (const x of [-0.07, 0.16, 0.39]) {
    const ringGeo = track(ctx, new THREE.TorusGeometry(0.645, 0.018, 8, 56));
    ringGeo.rotateY(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, vsvMat);
    ring.position.x = x;
    hpcStatorsGroup.add(ring);
  }
  tagComponent(hpcStatorsGroup, 'hpc-stators');
  ctx.parts.set('hpc-stators', hpcStatorsGroup);

  // HPC Pressure Casing
  const hpcCaseGroup = new THREE.Group();
  const hcGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-0.32, 0.64],
        [1.06, 0.62],
      ],
      inner: [
        [-0.32, 0.575],
        [1.06, 0.555],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const hcMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x6f8296,
      map: textures.brushedTitanium,
      metalness: 0.82,
      roughness: 0.32,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('hpc-casing', hcMat);
  hpcCaseGroup.add(new THREE.Mesh(hcGeo, hcMat));
  tagComponent(hpcCaseGroup, 'hpc-casing');
  ctx.parts.set('hpc-casing', hpcCaseGroup);
  ctx.casings.push(hpcCaseGroup);

  // Compressor Exit Diffuser
  const diffGroup = new THREE.Group();
  const diffGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [1.04, 0.62],
        [1.28, 0.72],
      ],
      inner: [
        [1.04, 0.55],
        [1.28, 0.64],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const diffMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x9b8878,
      map: textures.inconelHeat,
      metalness: 0.84,
      roughness: 0.32,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('diffuser', diffMat);
  diffGroup.add(new THREE.Mesh(diffGeo, diffMat));
  tagComponent(diffGroup, 'diffuser');
  ctx.parts.set('diffuser', diffGroup);
}
