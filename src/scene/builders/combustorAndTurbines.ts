import * as THREE from 'three';
import { ENGINE_DIM } from '../engineConfig';
import {
  buildBladeRingMesh,
  createThickRevolvedShell,
  createTwistedAirfoilBlade,
  getCutawayArc,
} from '../geometry';
import { type BuilderContext, tagComponent } from './intakeAndCompression';

export interface CombustorMaterials {
  flameGlow: THREE.MeshBasicMaterial;
  corePlume: THREE.MeshBasicMaterial;
}

export function buildCombustorAndTurbines(ctx: BuilderContext): CombustorMaterials {
  const { textures, cutawayMode } = ctx;
  const arc = getCutawayArc(cutawayMode);
  const segs = 48;

  // === D. COMBUSTION SYSTEM ===

  // 1. Annular Combustor Liner (outer & inner ceramic TBC walls + volumetric flame ring)
  const combGroup = new THREE.Group();
  const linerOuterGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [1.3, 0.65],
        [1.45, 0.72],
        [1.82, 0.71],
        [1.99, 0.64],
      ],
      inner: [
        [1.3, 0.62],
        [1.45, 0.69],
        [1.82, 0.68],
        [1.99, 0.61],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const linerInnerGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [1.3, 0.45],
        [1.46, 0.4],
        [1.82, 0.41],
        [1.99, 0.44],
      ],
      inner: [
        [1.3, 0.42],
        [1.46, 0.37],
        [1.82, 0.38],
        [1.99, 0.41],
      ],
      segments: segs,
    }),
  );
  const linerMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xa68976,
      map: textures.combustorLiner,
      emissive: new THREE.Color('#FF6D20'),
      emissiveIntensity: 0.45,
      metalness: 0.42,
      roughness: 0.56,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('combustor-liner', linerMat);
  combGroup.add(new THREE.Mesh(linerOuterGeo, linerMat));
  combGroup.add(new THREE.Mesh(linerInnerGeo, linerMat));

  // Subtle volumetric annular combustion flame glow (additive, scales with throttle)
  const flameGeo = track(ctx, new THREE.TorusGeometry(0.545, 0.088, 16, 48));
  flameGeo.rotateY(Math.PI / 2);
  const flameGlow = track(
    ctx,
    new THREE.MeshBasicMaterial({
      color: 0xff8f33,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const flameRing = new THREE.Mesh(flameGeo, flameGlow);
  flameRing.position.x = 1.62;
  combGroup.add(flameRing);

  const flameGeoInner = track(ctx, new THREE.TorusGeometry(0.545, 0.048, 12, 40));
  flameGeoInner.rotateY(Math.PI / 2);
  const flameRingInner = new THREE.Mesh(
    flameGeoInner,
    track(
      ctx,
      new THREE.MeshBasicMaterial({
        color: 0xffe08a,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  flameRingInner.position.x = 1.54;
  combGroup.add(flameRingInner);

  tagComponent(combGroup, 'combustor-liner');
  ctx.parts.set('combustor-liner', combGroup);

  // 2. Fuel Injector Swirl Nozzles (18 + manifold ring)
  const nozGroup = new THREE.Group();
  const manifoldGeo = track(ctx, new THREE.TorusGeometry(0.79, 0.02, 8, 56));
  manifoldGeo.rotateY(Math.PI / 2);
  const nozMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xd0dce8,
      metalness: 0.9,
      roughness: 0.24,
    }),
  );
  ctx.registerMaterial('fuel-nozzles', nozMat);
  const manifold = new THREE.Mesh(manifoldGeo, nozMat);
  manifold.position.x = 1.3;
  nozGroup.add(manifold);

  const stemGeo = track(ctx, new THREE.CylinderGeometry(0.015, 0.024, 0.28, 8));
  const nozzleTips = new THREE.InstancedMesh(stemGeo, nozMat, 18);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    dummy.position.set(1.31, Math.sin(a) * 0.65, Math.cos(a) * 0.65);
    dummy.rotation.set(0, 0, a - Math.PI / 2);
    dummy.updateMatrix();
    // Place radially cleanly in YZ plane
    dummy.rotation.set(a, 0, 0);
    dummy.position.set(1.31, Math.cos(a) * 0.64, Math.sin(a) * 0.64);
    dummy.rotateX(Math.PI / 2);
    dummy.updateMatrix();
    nozzleTips.setMatrixAt(i, dummy.matrix);
  }
  nozzleTips.instanceMatrix.needsUpdate = true;
  nozGroup.add(nozzleTips);

  // Swirl cones at combustor dome
  const swirlGeo = track(ctx, new THREE.ConeGeometry(0.042, 0.08, 12));
  swirlGeo.rotateZ(-Math.PI / 2);
  const swirlMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xe6a15c,
      emissive: 0xff6a1a,
      emissiveIntensity: 0.22,
      metalness: 0.78,
      roughness: 0.3,
    }),
  );
  const swirlInst = new THREE.InstancedMesh(swirlGeo, swirlMat, 18);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    dummy.position.set(1.36, Math.cos(a) * 0.545, Math.sin(a) * 0.545);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    swirlInst.setMatrixAt(i, dummy.matrix);
  }
  swirlInst.instanceMatrix.needsUpdate = true;
  nozGroup.add(swirlInst);

  tagComponent(nozGroup, 'fuel-nozzles');
  ctx.parts.set('fuel-nozzles', nozGroup);

  // 3. Dual Igniter Plugs
  const ignGroup = new THREE.Group();
  const ignMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x00d5ff,
      emissiveIntensity: 0.35,
      metalness: 0.6,
      roughness: 0.3,
    }),
  );
  ctx.registerMaterial('igniters', ignMat);
  const ignGeo = track(ctx, new THREE.CylinderGeometry(0.025, 0.032, 0.24, 10));
  for (const sign of [1, -1]) {
    const plug = new THREE.Mesh(ignGeo, ignMat);
    plug.position.set(1.5, sign * 0.78, 0);
    ignGroup.add(plug);
  }
  tagComponent(ignGroup, 'igniters');
  ctx.parts.set('igniters', ignGroup);

  // 4. Combustor Outer Casing
  const ccGroup = new THREE.Group();
  const ccGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [1.22, 0.77],
        [1.62, 0.82],
        [2.02, 0.74],
      ],
      inner: [
        [1.22, 0.71],
        [1.62, 0.76],
        [2.02, 0.68],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const ccMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x7b6a60,
      map: textures.inconelHeat,
      metalness: 0.8,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('combustor-casing', ccMat);
  ccGroup.add(new THREE.Mesh(ccGeo, ccMat));
  tagComponent(ccGroup, 'combustor-casing');
  ctx.parts.set('combustor-casing', ccGroup);
  ctx.casings.push(ccGroup);

  // === E. HIGH-PRESSURE TURBINE (HPT) ===

  // HPT NGV (stationary cooled vanes)
  const ngvGroup = new THREE.Group();
  const ngvGeo = track(
    ctx,
    createTwistedAirfoilBlade({
      rRoot: ENGINE_DIM.hptInnerR,
      rTip: ENGINE_DIM.hptOuterR,
      chordRoot: 0.11,
      chordTip: 0.115,
      twistRootDeg: -34,
      twistTipDeg: -22,
      thicknessRatio: 0.14,
      camber: -0.09,
      spanSegs: 4,
      chordSegs: 6,
    }),
  );
  const ngvMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xd49c74,
      map: textures.inconelHeat,
      emissive: new THREE.Color('#FF6D20'),
      emissiveIntensity: 0.25,
      metalness: 0.75,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('hpt-ngv', ngvMat);
  ngvGroup.add(buildBladeRingMesh(ngvGeo, ngvMat, 34, ENGINE_DIM.hptNgvX));
  tagComponent(ngvGroup, 'hpt-ngv');
  ctx.parts.set('hpt-ngv', ngvGroup);

  // HPT Rotor Disc & Cooled Single-Crystal Blades (rotating fast with N2 HP spool)
  const hptRotorGroup = new THREE.Group();
  const hptMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xe6ad72,
      map: textures.inconelHeat,
      emissive: new THREE.Color('#FF7A28'),
      emissiveIntensity: 0.22,
      metalness: 0.85,
      roughness: 0.26,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('hpt-rotor', hptMat);
  const hptDiscGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [2.11, 0.43],
        [2.25, 0.43],
      ],
      inner: [
        [2.11, 0.165],
        [2.25, 0.165],
      ],
      segments: 48,
    }),
  );
  hptRotorGroup.add(new THREE.Mesh(hptDiscGeo, hptMat));

  const hptBladeGeo = track(
    ctx,
    createTwistedAirfoilBlade({
      rRoot: ENGINE_DIM.hptInnerR - 0.01,
      rTip: ENGINE_DIM.hptOuterR,
      chordRoot: 0.105,
      chordTip: 0.11,
      twistRootDeg: 36,
      twistTipDeg: 22,
      thicknessRatio: 0.13,
      camber: 0.085,
      spanSegs: 5,
      chordSegs: 6,
    }),
  );
  hptRotorGroup.add(buildBladeRingMesh(hptBladeGeo, hptMat, 42, ENGINE_DIM.hptRotorX));
  tagComponent(hptRotorGroup, 'hpt-rotor');
  ctx.parts.set('hpt-rotor', hptRotorGroup);
  ctx.hpRotating.push(hptRotorGroup);

  // HPT Casing
  const hptCaseGroup = new THREE.Group();
  const hptcGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [1.99, 0.72],
        [2.32, 0.74],
      ],
      inner: [
        [1.99, 0.65],
        [2.32, 0.66],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const hptcMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x8b7061,
      map: textures.inconelHeat,
      metalness: 0.8,
      roughness: 0.36,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('hpt-casing', hptcMat);
  hptCaseGroup.add(new THREE.Mesh(hptcGeo, hptcMat));
  tagComponent(hptCaseGroup, 'hpt-casing');
  ctx.parts.set('hpt-casing', hptCaseGroup);
  ctx.casings.push(hptCaseGroup);

  // === F. LOW-PRESSURE TURBINE (LPT) ===

  // LPT Expanding Stages (4 rotor stages rotating with N1 LP spool + stator rings)
  const lptGroup = new THREE.Group();
  const lptRotorMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xb9937a,
      map: textures.inconelHeat,
      emissive: new THREE.Color('#FF5A1F'),
      emissiveIntensity: 0.08,
      metalness: 0.82,
      roughness: 0.3,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('lpt-stages', lptRotorMat);

  const lptDrumGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [2.36, 0.41],
        [3.18, 0.34],
      ],
      inner: [
        [2.36, 0.092],
        [3.18, 0.092],
      ],
      segments: 48,
    }),
  );
  lptGroup.add(new THREE.Mesh(lptDrumGeo, lptRotorMat));

  for (let st = 0; st < 4; st++) {
    const f = st / 3;
    const x = THREE.MathUtils.lerp(2.44, 3.08, f);
    const rRoot = THREE.MathUtils.lerp(0.41, 0.34, f);
    const rTip = THREE.MathUtils.lerp(0.67, 0.88, f);
    const geo = track(
      ctx,
      createTwistedAirfoilBlade({
        rRoot,
        rTip,
        chordRoot: THREE.MathUtils.lerp(0.085, 0.115, f),
        chordTip: THREE.MathUtils.lerp(0.09, 0.125, f),
        twistRootDeg: 32,
        twistTipDeg: 18,
        thicknessRatio: 0.11,
        camber: 0.075,
        spanSegs: 5,
        chordSegs: 6,
      }),
    );
    lptGroup.add(buildBladeRingMesh(geo, lptRotorMat, 38 + st * 4, x, st * 0.15));
  }
  tagComponent(lptGroup, 'lpt-stages');
  ctx.parts.set('lpt-stages', lptGroup);
  ctx.lpRotating.push(lptGroup);

  // LPT Expanding Casing
  const lptCaseGroup = new THREE.Group();
  const lptcGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [2.32, 0.74],
        [3.24, 0.96],
      ],
      inner: [
        [2.32, 0.66],
        [3.24, 0.88],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const lptcMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x736c70,
      map: textures.inconelHeat,
      metalness: 0.78,
      roughness: 0.38,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('lpt-casing', lptcMat);
  lptCaseGroup.add(new THREE.Mesh(lptcGeo, lptcMat));
  tagComponent(lptCaseGroup, 'lpt-casing');
  ctx.parts.set('lpt-casing', lptCaseGroup);
  ctx.casings.push(lptCaseGroup);

  // Turbine Rear Frame (TRF) with radial struts
  const trfGroup = new THREE.Group();
  const trfRingGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [3.16, 0.96],
        [3.32, 0.95],
      ],
      inner: [
        [3.16, 0.86],
        [3.32, 0.85],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const trfMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x7d767c,
      map: textures.inconelHeat,
      metalness: 0.82,
      roughness: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('rear-frame', trfMat);
  trfGroup.add(new THREE.Mesh(trfRingGeo, trfMat));

  const strutGeo = track(
    ctx,
    createTwistedAirfoilBlade({
      rRoot: 0.34,
      rTip: 0.88,
      chordRoot: 0.16,
      chordTip: 0.18,
      twistRootDeg: 0,
      twistTipDeg: 0,
      thicknessRatio: 0.22,
      camber: 0,
      spanSegs: 4,
      chordSegs: 6,
    }),
  );
  trfGroup.add(buildBladeRingMesh(strutGeo, trfMat, 12, ENGINE_DIM.rearFrameX));
  tagComponent(trfGroup, 'rear-frame');
  ctx.parts.set('rear-frame', trfGroup);

  // Subtle internal exhaust heat plume glow (additive cone behind core nozzle)
  const corePlume = track(
    ctx,
    new THREE.MeshBasicMaterial({
      color: 0xff6b24,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  return { flameGlow, corePlume };
}

function track<T extends { dispose: () => void }>(ctx: BuilderContext, item: T): T {
  ctx.disposables.push(item);
  return item;
}
