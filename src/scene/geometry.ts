import * as THREE from 'three';

/**
 * Reusable aerospace procedural geometry builders aligned cleanly to the X-axis.
 * Intake faces -X, exhaust exits +X.
 */

export interface ThickShellOptions {
  /** Outer profile points as [x, r] from front to back */
  outer: Array<[number, number]>;
  /** Inner profile points as [x, r] from front to back */
  inner: Array<[number, number]>;
  segments?: number;
  phiStart?: number;
  phiLength?: number;
  /** Cap the open longitudinal cut edges when phiLength < 2*PI so walls read as solid metal */
  capCutEdges?: boolean;
}

/**
 * Creates a closed solid-wall revolved shell along the X-axis.
 * Uses LatheGeometry convention rotated -90° around Z:
 *   phi = 0       → +Z (facing camera)
 *   phi = PI/2    → -Y (bottom)
 *   phi = PI      → -Z (back)
 *   phi = 3*PI/2  → +Y (top)
 */
export function createThickRevolvedShell({
  outer,
  inner,
  segments = 64,
  phiStart = 0,
  phiLength = Math.PI * 2,
  capCutEdges = true,
}: ThickShellOptions): THREE.BufferGeometry {
  const isClosedRing = phiLength >= Math.PI * 2 - 1e-4;
  // Build closed loop profile: outer front→back, inner back→front, back to outer[0]
  const pts: THREE.Vector2[] = [];
  for (const [x, r] of outer) pts.push(new THREE.Vector2(Math.max(0.002, r), x));
  for (let i = inner.length - 1; i >= 0; i--) {
    const [x, r] = inner[i];
    pts.push(new THREE.Vector2(Math.max(0.002, r), x));
  }
  // Close loop
  pts.push(pts[0].clone());

  const lathe = new THREE.LatheGeometry(pts, segments, phiStart, phiLength);
  lathe.rotateZ(-Math.PI / 2);

  if (isClosedRing || !capCutEdges || outer.length !== inner.length || outer.length < 2) {
    lathe.computeVertexNormals();
    return lathe;
  }

  // Merge longitudinal solid edge caps at phiStart and phiStart + phiLength
  const posArr = Array.from(lathe.attributes.position.array);
  const uvArr = Array.from(lathe.attributes.uv.array);
  const idxArr = lathe.index ? Array.from(lathe.index.array) : [];

  // Re-create non-indexed triangle list for crisp hard normals on cut faces
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    uvs.push(0, 0, 1, 0, 0, 1);
  };

  if (idxArr.length > 0) {
    for (let i = 0; i < idxArr.length; i += 3) {
      const i0 = idxArr[i] * 3;
      const i1 = idxArr[i + 1] * 3;
      const i2 = idxArr[i + 2] * 3;
      positions.push(
        posArr[i0], posArr[i0 + 1], posArr[i0 + 2],
        posArr[i1], posArr[i1 + 1], posArr[i1 + 2],
        posArr[i2], posArr[i2 + 1], posArr[i2 + 2],
      );
      const u0 = idxArr[i] * 2;
      const u1 = idxArr[i + 1] * 2;
      const u2 = idxArr[i + 2] * 2;
      uvs.push(
        uvArr[u0], uvArr[u0 + 1],
        uvArr[u1], uvArr[u1 + 1],
        uvArr[u2], uvArr[u2 + 1],
      );
    }
  }

  const toWorld = (x: number, r: number, phi: number): [number, number, number] => [
    x,
    -r * Math.sin(phi),
    r * Math.cos(phi),
  ];

  // Add cut-plane quad strips for both phi edges
  const addCap = (phi: number, flip: boolean) => {
    for (let i = 0; i < outer.length - 1; i++) {
      const o0 = toWorld(outer[i][0], outer[i][1], phi);
      const o1 = toWorld(outer[i + 1][0], outer[i + 1][1], phi);
      const i0 = toWorld(inner[i][0], inner[i][1], phi);
      const i1 = toWorld(inner[i + 1][0], inner[i + 1][1], phi);
      if (!flip) {
        pushTri(...o0, ...i0, ...o1);
        pushTri(...o1, ...i0, ...i1);
      } else {
        pushTri(...o0, ...o1, ...i0);
        pushTri(...o1, ...i1, ...i0);
      }
    }
  };

  addCap(phiStart, true);
  addCap(phiStart + phiLength, false);

  lathe.dispose();
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.computeVertexNormals();
  return merged;
}

/**
 * Simple open single-surface revolved lathe aligned to X-axis (ideal for cones & spinners).
 */
export function createRevolvedProfile(
  profile: Array<[number, number]>,
  segments = 64,
  phiStart = 0,
  phiLength = Math.PI * 2,
): THREE.BufferGeometry {
  const pts = profile.map(([x, r]) => new THREE.Vector2(Math.max(0.001, r), x));
  const geo = new THREE.LatheGeometry(pts, segments, phiStart, phiLength);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a scalloped chevron exhaust nozzle shell along X with serrated triangular teeth.
 */
export function createChevronNozzleGeometry({
  xStart,
  xEnd,
  rStart,
  rEnd,
  thickness = 0.032,
  chevrons = 16,
  toothDepth = 0.2,
  radialSegments = 128,
  phiStart = 0,
  phiLength = Math.PI * 2,
}: {
  xStart: number;
  xEnd: number;
  rStart: number;
  rEnd: number;
  thickness?: number;
  chevrons?: number;
  toothDepth?: number;
  radialSegments?: number;
  phiStart?: number;
  phiLength?: number;
}): THREE.BufferGeometry {
  const axialSegs = 6;
  const positions: number[] = [];
  const uvs: number[] = [];

  const sample = (u: number, v: number, isInner: boolean): [number, number, number] => {
    const phi = phiStart + u * phiLength;
    const wave = Math.abs(((phi / (Math.PI * 2)) * chevrons) % 1 - 0.5) * 2; // 0..1 triangle wave
    const chevronOffset = (1 - wave) * toothDepth * Math.pow(v, 1.4);
    const x = THREE.MathUtils.lerp(xStart, xEnd, v) + chevronOffset;
    // Slight inward pinch on chevron tips for authentic vortex-mixing silhouette
    const pinch = isInner ? -thickness : 0;
    const tipPinch = -0.025 * (1 - wave) * Math.pow(v, 1.8);
    const r = THREE.MathUtils.lerp(rStart, rEnd, v) + pinch + tipPinch;
    return [x, -r * Math.sin(phi), r * Math.cos(phi)];
  };

  const pushQuad = (a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number], u0: number, v0: number, u1: number, v1: number) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    uvs.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };

  for (let i = 0; i < radialSegments; i++) {
    const u0 = i / radialSegments;
    const u1 = (i + 1) / radialSegments;
    for (let j = 0; j < axialSegs; j++) {
      const v0 = j / axialSegs;
      const v1 = (j + 1) / axialSegs;
      // Outer surface
      pushQuad(
        sample(u0, v0, false),
        sample(u0, v1, false),
        sample(u1, v1, false),
        sample(u1, v0, false),
        u0, v0, u1, v1,
      );
      // Inner surface (reversed winding)
      pushQuad(
        sample(u0, v0, true),
        sample(u1, v0, true),
        sample(u1, v1, true),
        sample(u0, v1, true),
        u0, v0, u1, v1,
      );
    }
    // Trailing edge lip cap
    pushQuad(
      sample(u0, 1, false),
      sample(u1, 1, false),
      sample(u1, 1, true),
      sample(u0, 1, true),
      u0, 1, u1, 1,
    );
    // Leading edge cap
    pushQuad(
      sample(u0, 0, true),
      sample(u1, 0, true),
      sample(u1, 0, false),
      sample(u0, 0, false),
      u0, 0, u1, 0,
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export interface BladeOptions {
  rRoot: number;
  rTip: number;
  chordRoot: number;
  chordTip: number;
  twistRootDeg: number;
  twistTipDeg: number;
  /** Axial sweep at tip (+X backward or -X forward) */
  sweepTip?: number;
  /** Tangential lean at tip */
  leanTip?: number;
  thicknessRatio?: number;
  camber?: number;
  spanSegs?: number;
  chordSegs?: number;
}

/**
 * Generates a genuinely twisted, swept, cambered 3D airfoil blade extending radially along +Y
 * from y = rRoot to y = rTip (ready for instancing around the X-axis engine shaft).
 */
export function createTwistedAirfoilBlade({
  rRoot,
  rTip,
  chordRoot,
  chordTip,
  twistRootDeg,
  twistTipDeg,
  sweepTip = 0,
  leanTip = 0,
  thicknessRatio = 0.085,
  camber = 0.06,
  spanSegs = 8,
  chordSegs = 12,
}: BladeOptions): THREE.BufferGeometry {
  // Build closed airfoil loop points around chord axis (s: 0..1 leading→trailing→back)
  const loopCount = chordSegs * 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s <= spanSegs; s++) {
    const f = s / spanSegs; // 0 = root, 1 = tip
    const r = THREE.MathUtils.lerp(rRoot, rTip, f);
    const chord = THREE.MathUtils.lerp(chordRoot, chordTip, Math.pow(f, 0.85));
    // Natural wide-chord bell-ish bulge for fan blades when chordTip > chordRoot
    const bulge = chordTip > chordRoot ? Math.sin(f * Math.PI) * 0.1 * chordTip : 0;
    const c = chord + bulge;
    const twist = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(twistRootDeg, twistTipDeg, f));
    const sweep = sweepTip * Math.sin(f * Math.PI * 0.65);
    const lean = leanTip * f * f;
    const maxThick = c * thicknessRatio * (1 - f * 0.45);
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);

    for (let k = 0; k < loopCount; k++) {
      const upper = k < chordSegs;
      const u = upper ? k / chordSegs : 1 - (k - chordSegs) / chordSegs;
      // NACA-style thickness distribution
      const yt =
        5 *
        maxThick *
        (0.2969 * Math.sqrt(Math.max(0.0001, u)) -
          0.126 * u -
          0.3516 * u * u +
          0.2843 * u * u * u -
          0.1015 * u * u * u * u);
      const yc = 4 * camber * c * u * (1 - u);
      const lx = (u - 0.45) * c; // chord runs along X when untwisted
      const lz = yc + (upper ? yt : -yt);

      // Twist around radial +Y axis
      const rx = lx * cosT - lz * sinT + sweep;
      const rz = lx * sinT + lz * cosT + lean;

      positions.push(rx, r, rz);
      uvs.push(u, f);
    }
  }

  for (let s = 0; s < spanSegs; s++) {
    for (let k = 0; k < loopCount; k++) {
      const nextK = (k + 1) % loopCount;
      const a = s * loopCount + k;
      const b = s * loopCount + nextK;
      const c = (s + 1) * loopCount + nextK;
      const d = (s + 1) * loopCount + k;
      indices.push(a, d, c, a, c, b);
    }
  }

  // Cap tip face
  const tipCenterIdx = positions.length / 3;
  const topTwist = THREE.MathUtils.degToRad(twistTipDeg);
  positions.push(
    sweepTip * Math.sin(Math.PI * 0.65),
    rTip,
    leanTip + 0.01 * Math.sin(topTwist),
  );
  uvs.push(0.5, 1);
  const tipOffset = spanSegs * loopCount;
  for (let k = 0; k < loopCount; k++) {
    const nextK = (k + 1) % loopCount;
    indices.push(tipOffset + k, tipCenterIdx, tipOffset + nextK);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper to create an InstancedMesh ring of blades evenly distributed around the X-axis.
 */
export function buildBladeRingMesh(
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  count: number,
  xPos: number,
  phaseOffset = 0,
): THREE.InstancedMesh {
  const inst = new THREE.InstancedMesh(geo, material, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + phaseOffset;
    dummy.position.set(xPos, 0, 0);
    dummy.rotation.set(angle, 0, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;
  inst.receiveShadow = false;
  return inst;
}

/**
 * Cutaway angular windows matched to camera at +Z / +Y so open internals always face the user.
 */
export function getCutawayArc(mode: 'full' | 'half' | 'quarter' | 'transparent' | 'core'): {
  phiStart: number;
  phiLength: number;
} {
  if (mode === 'half') {
    // Keeps bottom (-Y) through back (-Z) to top (+Y) solid; opens the entire +Z side toward the camera
    return { phiStart: Math.PI * 0.5, phiLength: Math.PI * 1.02 };
  }
  if (mode === 'quarter') {
    // Opens the front-upper quadrant (+Y to +Z) facing the 3/4 camera
    return { phiStart: 0.04, phiLength: Math.PI * 1.48 };
  }
  return { phiStart: 0, phiLength: Math.PI * 2 };
}

/**
 * Smooth thermal color ramp mapping temperature (280 K → 1900 K) to scientific RGB heatmap.
 */
export function temperatureToColor(tempK: number, target = new THREE.Color()): THREE.Color {
  const t = Math.max(0, Math.min(1, (tempK - 285) / 1565));
  if (t < 0.2) {
    return target.lerpColors(new THREE.Color('#00D5FF'), new THREE.Color('#2D7BFF'), t / 0.2);
  }
  if (t < 0.45) {
    return target.lerpColors(new THREE.Color('#2D7BFF'), new THREE.Color('#8E5CFF'), (t - 0.2) / 0.25);
  }
  if (t < 0.72) {
    return target.lerpColors(new THREE.Color('#8E5CFF'), new THREE.Color('#FF6D2E'), (t - 0.45) / 0.27);
  }
  return target.lerpColors(new THREE.Color('#FF6D2E'), new THREE.Color('#FFE066'), (t - 0.72) / 0.28);
}

/**
 * Builds curved aerospace manifold tubing along 3D waypoints.
 */
export function createPipeGeometry(points: Array<[number, number, number]>, radius = 0.022, tubularSegments = 36): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, tubularSegments, radius, 8, false);
}
