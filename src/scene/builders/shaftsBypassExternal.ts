import * as THREE from 'three';
import { ENGINE_DIM } from '../engineConfig';
import {
  createChevronNozzleGeometry,
  createPipeGeometry,
  createRevolvedProfile,
  createThickRevolvedShell,
  getCutawayArc,
} from '../geometry';
import { type BuilderContext, tagComponent } from './intakeAndCompression';

export interface ExternalHandles {
  reverserSleeve: THREE.Group;
  plumeMesh: THREE.Mesh;
}

function track<T extends { dispose: () => void }>(ctx: BuilderContext, item: T): T {
  ctx.disposables.push(item);
  return item;
}

export function buildShaftsBypassExhaustAndExternal(
  ctx: BuilderContext,
  corePlumeMat: THREE.MeshBasicMaterial,
): ExternalHandles {
  const { textures, cutawayMode } = ctx;
  const arc = getCutawayArc(cutawayMode);
  const segs = 48;

  // === G. SHAFTS, BEARINGS & SUPPORT SYSTEM ===

  // 1. Inner Low-Pressure Shaft (N1 — bright cyan-steel slim shaft running FULL length)
  const lpShaftGroup = new THREE.Group();
  const lpGeo = track(ctx, new THREE.CylinderGeometry(ENGINE_DIM.lpShaftR, ENGINE_DIM.lpShaftR, 5.75, 28));
  lpGeo.rotateZ(Math.PI / 2);
  const lpMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x4cc9f0,
      map: textures.brushedTitanium,
      metalness: 0.9,
      roughness: 0.2,
    }),
  );
  ctx.registerMaterial('lp-shaft', lpMat);
  const lpMesh = new THREE.Mesh(lpGeo, lpMat);
  lpMesh.position.x = 0.32;
  lpShaftGroup.add(lpMesh);
  tagComponent(lpShaftGroup, 'lp-shaft');
  ctx.parts.set('lp-shaft', lpShaftGroup);
  ctx.lpRotating.push(lpShaftGroup);

  // 2. Outer Hollow High-Pressure Shaft (N2 — warm champagne-gold hollow tube around LP shaft)
  const hpShaftGroup = new THREE.Group();
  const hpGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-0.28, ENGINE_DIM.hpShaftOuterR],
        [2.24, ENGINE_DIM.hpShaftOuterR],
      ],
      inner: [
        [-0.28, ENGINE_DIM.hpShaftInnerR],
        [2.24, ENGINE_DIM.hpShaftInnerR],
      ],
      segments: 36,
      ...getCutawayArc(cutawayMode === 'full' ? 'full' : 'quarter'),
    }),
  );
  const hpMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xe6c17a,
      map: textures.brushedTitanium,
      metalness: 0.92,
      roughness: 0.22,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('hp-shaft', hpMat);
  hpShaftGroup.add(new THREE.Mesh(hpGeo, hpMat));
  tagComponent(hpShaftGroup, 'hp-shaft');
  ctx.parts.set('hp-shaft', hpShaftGroup);
  ctx.hpRotating.push(hpShaftGroup);

  // 3. Bearings, Sumps & Labyrinth Seals
  const bearingGroup = new THREE.Group();
  const bearingMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x9ab0c7,
      metalness: 0.88,
      roughness: 0.25,
    }),
  );
  ctx.registerMaterial('bearings-sump', bearingMat);
  for (const x of [-1.42, -0.34, 2.3, 3.24]) {
    const raceGeo = track(ctx, new THREE.TorusGeometry(x === -0.34 || x === 2.3 ? 0.23 : 0.17, 0.045, 12, 32));
    raceGeo.rotateY(Math.PI / 2);
    const race = new THREE.Mesh(raceGeo, bearingMat);
    race.position.x = x;
    bearingGroup.add(race);
  }
  tagComponent(bearingGroup, 'bearings-sump');
  ctx.parts.set('bearings-sump', bearingGroup);

  // 4. Accessory Gearbox (AGB) & Radial Drive Tower mounted below core
  const agbGroup = new THREE.Group();
  const agbMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x52677c,
      map: textures.brushedTitanium,
      metalness: 0.68,
      roughness: 0.42,
    }),
  );
  ctx.registerMaterial('agb', agbMat);
  // Radial bevel drive shaft tower from N2 down to AGB
  const towerGeo = track(ctx, new THREE.CylinderGeometry(0.065, 0.078, 0.88, 14));
  const tower = new THREE.Mesh(towerGeo, agbMat);
  tower.position.set(0.28, -0.78, 0.12);
  tower.rotation.x = 0.16;
  agbGroup.add(tower);

  // Sculpted AGB housing
  const boxGeo = track(ctx, new THREE.BoxGeometry(0.95, 0.34, 0.56));
  const body = new THREE.Mesh(boxGeo, agbMat);
  body.position.set(0.18, -1.24, 0.2);
  body.rotation.z = 0.08;
  agbGroup.add(body);

  // Starter / Generator / Hydraulic Pump cylindrical pads
  const padMat = track(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0x7b93ab, metalness: 0.78, roughness: 0.32 }),
  );
  ctx.registerMaterial('agb', padMat);
  const padGeo = track(ctx, new THREE.CylinderGeometry(0.13, 0.13, 0.36, 16));
  padGeo.rotateZ(Math.PI / 2);
  const p1 = new THREE.Mesh(padGeo, padMat);
  p1.position.set(-0.34, -1.26, 0.28);
  agbGroup.add(p1);
  const p2 = new THREE.Mesh(track(ctx, new THREE.CylinderGeometry(0.09, 0.09, 0.3, 14)), padMat);
  p2.rotation.z = Math.PI / 2;
  p2.position.set(0.68, -1.2, 0.14);
  agbGroup.add(p2);

  tagComponent(agbGroup, 'agb');
  ctx.parts.set('agb', agbGroup);

  // === H. BYPASS SYSTEM ===

  // 1. Contoured Cold Bypass Duct (inner core fairing + outer duct wall)
  const bypassGroup = new THREE.Group();
  const bypassOuterGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-1.55, 1.56],
        [-0.35, 1.52],
      ],
      inner: [
        [-1.55, 1.45],
        [-0.35, 1.38],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const bypassMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x56718a,
      map: textures.carbonWeave,
      metalness: 0.48,
      roughness: 0.46,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('bypass-duct', bypassMat);
  bypassGroup.add(new THREE.Mesh(bypassOuterGeo, bypassMat));

  // Inner bypass core fairing (smoothly hides raw compressor casing in external view)
  const coreFairingGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-0.36, 0.72],
        [1.18, 0.85],
        [2.32, 0.82],
        [3.16, 0.96],
      ],
      inner: [
        [-0.36, 0.69],
        [1.18, 0.81],
        [2.32, 0.78],
        [3.16, 0.92],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const coreFairMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x45586b,
      map: textures.brushedTitanium,
      metalness: 0.74,
      roughness: 0.36,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('bypass-duct', coreFairMat);
  bypassGroup.add(new THREE.Mesh(coreFairingGeo, coreFairMat));

  tagComponent(bypassGroup, 'bypass-duct');
  ctx.parts.set('bypass-duct', bypassGroup);
  ctx.casings.push(bypassGroup);

  // 2. Translating Cowl & Cascade Thrust Reverser
  const reverserGroup = new THREE.Group();
  const cascadeGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-0.25, 1.46],
        [0.45, 1.42],
      ],
      inner: [
        [-0.25, 1.38],
        [0.45, 1.34],
      ],
      segments: 48,
      ...arc,
    }),
  );
  const cascadeMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x9ab0c7,
      map: textures.acousticLiner,
      metalness: 0.68,
      roughness: 0.4,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('thrust-reverser', cascadeMat);
  reverserGroup.add(new THREE.Mesh(cascadeGeo, cascadeMat));

  // Animated translating outer cowl sleeve
  const reverserSleeve = new THREE.Group();
  const sleeveGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-0.35, 1.62],
        [0.55, 1.54],
        [1.38, 1.36],
      ],
      inner: [
        [-0.35, 1.48],
        [0.55, 1.4],
        [1.38, 1.24],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const sleeveMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x6c8299,
      map: textures.nacelleSkin,
      metalness: 0.56,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('thrust-reverser', sleeveMat);
  reverserSleeve.add(new THREE.Mesh(sleeveGeo, sleeveMat));
  reverserGroup.add(reverserSleeve);

  tagComponent(reverserGroup, 'thrust-reverser');
  ctx.parts.set('thrust-reverser', reverserGroup);
  ctx.casings.push(reverserGroup);

  // === I. EXHAUST SYSTEM ===

  // 1. Bypass Chevron Exhaust Nozzle
  const bypNozGroup = new THREE.Group();
  const bnGeo = track(
    ctx,
    createChevronNozzleGeometry({
      xStart: 1.22,
      xEnd: 1.48,
      rStart: 1.4,
      rEnd: 1.32,
      thickness: 0.036,
      chevrons: 18,
      toothDepth: 0.22,
      radialSegments: 72,
      ...arc,
    }),
  );
  const bnMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x8ea4ba,
      map: textures.brushedTitanium,
      metalness: 0.72,
      roughness: 0.3,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('bypass-nozzle', bnMat);
  bypNozGroup.add(new THREE.Mesh(bnGeo, bnMat));
  tagComponent(bypNozGroup, 'bypass-nozzle');
  ctx.parts.set('bypass-nozzle', bypNozGroup);
  ctx.casings.push(bypNozGroup);

  // 2. Core Chevron Exhaust Nozzle
  const coreNozGroup = new THREE.Group();
  const cnGeo = track(
    ctx,
    createChevronNozzleGeometry({
      xStart: ENGINE_DIM.coreNozzleStartX,
      xEnd: ENGINE_DIM.coreNozzleEndX,
      rStart: 0.94,
      rEnd: 0.72,
      thickness: 0.032,
      chevrons: 14,
      toothDepth: 0.18,
      radialSegments: 64,
      ...arc,
    }),
  );
  const cnMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x9c887d,
      map: textures.inconelHeat,
      metalness: 0.86,
      roughness: 0.32,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('core-nozzle', cnMat);
  coreNozGroup.add(new THREE.Mesh(cnGeo, cnMat));
  tagComponent(coreNozGroup, 'core-nozzle');
  ctx.parts.set('core-nozzle', coreNozGroup);

  // 3. Core Exhaust Cone (Plug) + subtle heat plume
  const plugGroup = new THREE.Group();
  const plugGeo = track(
    ctx,
    createRevolvedProfile(
      [
        [3.24, 0.34],
        [3.55, 0.28],
        [3.88, 0.16],
        [ENGINE_DIM.plugTipX, 0.012],
      ],
      48,
    ),
  );
  const plugMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x5c5354,
      map: textures.inconelHeat,
      metalness: 0.78,
      roughness: 0.44,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('exhaust-plug', plugMat);
  plugGroup.add(new THREE.Mesh(plugGeo, plugMat));

  // Translucent hot core plume shimmer behind nozzle
  const plumeGeo = track(ctx, new THREE.CylinderGeometry(0.18, 0.62, 1.85, 28, 1, true));
  plumeGeo.rotateZ(-Math.PI / 2);
  const plumeMesh = new THREE.Mesh(plumeGeo, corePlumeMat);
  plumeMesh.position.x = 4.6;
  plugGroup.add(plumeMesh);

  tagComponent(plugGroup, 'exhaust-plug');
  ctx.parts.set('exhaust-plug', plugGroup);

  // === J. EXTERNAL STRUCTURE & INSTRUMENTATION ===

  // 1. Aerodynamic Outer Nacelle Cowl
  const nacelleGroup = new THREE.Group();
  const nacGeo = track(
    ctx,
    createThickRevolvedShell({
      outer: [
        [-2.75, 1.71],
        [-1.8, 1.72],
        [-0.35, 1.62],
      ],
      inner: [
        [-2.75, 1.56],
        [-1.8, 1.56],
        [-0.35, 1.48],
      ],
      segments: segs,
      ...arc,
    }),
  );
  const nacMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x9ab0c4,
      map: textures.nacelleSkin,
      metalness: 0.48,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
  );
  ctx.registerMaterial('nacelle-cowl', nacMat);
  nacelleGroup.add(new THREE.Mesh(nacGeo, nacMat));
  tagComponent(nacelleGroup, 'nacelle-cowl');
  ctx.parts.set('nacelle-cowl', nacelleGroup);
  ctx.casings.push(nacelleGroup);

  // 2. Wing Pylon Mount Brackets (top spine)
  const mountGroup = new THREE.Group();
  const mountMat = track(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xb0c4d6,
      map: textures.brushedTitanium,
      metalness: 0.86,
      roughness: 0.28,
    }),
  );
  ctx.registerMaterial('front-mount', mountMat);
  const fwdYoke = new THREE.Mesh(track(ctx, new THREE.BoxGeometry(0.62, 0.36, 0.56)), mountMat);
  fwdYoke.position.set(-1.58, 1.78, 0);
  mountGroup.add(fwdYoke);

  const pylonSpine = new THREE.Mesh(track(ctx, new THREE.BoxGeometry(2.85, 0.26, 0.32)), mountMat);
  pylonSpine.position.set(0.7, 1.76, 0);
  pylonSpine.rotation.z = -0.04;
  mountGroup.add(pylonSpine);

  const aftYoke = new THREE.Mesh(track(ctx, new THREE.BoxGeometry(0.45, 0.72, 0.38)), mountMat);
  aftYoke.position.set(3.2, 1.28, 0);
  mountGroup.add(aftYoke);

  tagComponent(mountGroup, 'front-mount');
  ctx.parts.set('front-mount', mountGroup);

  // 3. Fuel, Oil, Bleed-Air Piping & Sensor Harness + Bolted Flanges
  const pipeGroup = new THREE.Group();
  const steelPipeMat = track(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xcbe0f2, metalness: 0.92, roughness: 0.22 }),
  );
  const bronzePipeMat = track(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xdca56c, metalness: 0.88, roughness: 0.28 }),
  );
  ctx.registerMaterial('piping-harness', steelPipeMat);
  ctx.registerMaterial('piping-harness', bronzePipeMat);

  const fuelLine = track(
    ctx,
    createPipeGeometry(
      [
        [0.18, -1.1, 0.34],
        [0.65, -0.82, 0.58],
        [1.15, -0.58, 0.68],
        [1.3, -0.22, 0.79],
      ],
      0.024,
    ),
  );
  pipeGroup.add(new THREE.Mesh(fuelLine, steelPipeMat));

  const bleedLine = track(
    ctx,
    createPipeGeometry(
      [
        [0.45, -0.58, -0.35],
        [0.95, -0.68, -0.45],
        [1.7, -0.64, -0.48],
        [2.2, -0.62, -0.44],
      ],
      0.032,
    ),
  );
  pipeGroup.add(new THREE.Mesh(bleedLine, bronzePipeMat));

  // Sensor pod bosses
  const bossGeo = track(ctx, new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10));
  for (const [x, y, z] of [
    [1.06, -0.62, 0.12],
    [2.16, -0.72, 0.18],
    [3.22, -0.96, 0.16],
  ]) {
    const boss = new THREE.Mesh(bossGeo, bronzePipeMat);
    boss.position.set(x, y, z);
    pipeGroup.add(boss);
  }
  tagComponent(pipeGroup, 'piping-harness');
  ctx.parts.set('piping-harness', pipeGroup);

  return { reverserSleeve, plumeMesh };
}
