import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { COMPONENT_MAP, ENGINE_COMPONENTS } from '../data/components';
import { DIAGNOSTIC_SCENARIOS } from '../data/diagnostics';
import { useAerionStore } from '../store/useAerionStore';
import { buildCombustorAndTurbines } from './builders/combustorAndTurbines';
import { type BuilderContext, buildIntakeFanAndCompression } from './builders/intakeAndCompression';
import { buildShaftsBypassExhaustAndExternal } from './builders/shaftsBypassExternal';
import { temperatureToColor } from './geometry';
import { createAerionTextures } from './textures';

interface TrackedMat {
  mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  baseColor: THREE.Color;
  baseEmissive: THREE.Color;
  baseEmissiveIntensity: number;
  baseOpacity: number;
  baseTransparent: boolean;
  baseMetalness: number;
  baseRoughness: number;
}

export function EngineScene() {
  const { gl } = useThree();
  const rootRef = useRef<THREE.Group | null>(null);
  const slicePlaneRef = useRef<THREE.Plane>(new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10));
  const curExplodeRef = useRef(0);
  const curReverserRef = useRef(0);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const highlightCyan = useMemo(() => new THREE.Color('#00D5FF'), []);
  const highlightOrange = useMemo(() => new THREE.Color('#FF8733'), []);
  const highlightFault = useMemo(() => new THREE.Color('#FF4B4B'), []);

  const cutawayMode = useAerionStore((s) => s.cutawayMode);
  const lightingPreset = useAerionStore((s) => s.lightingPreset);
  const throttle = useAerionStore((s) => s.throttle);
  const playing = useAerionStore((s) => s.playing);
  const speed = useAerionStore((s) => s.speed);
  const explodeAmount = useAerionStore((s) => s.explodeAmount);
  const assemblyStep = useAerionStore((s) => s.assemblyStep);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const thermalMode = useAerionStore((s) => s.thermalMode);
  const sliceAxis = useAerionStore((s) => s.sliceAxis);
  const slicePos = useAerionStore((s) => s.slicePos);
  const selectedId = useAerionStore((s) => s.selectedId);
  const hoveredId = useAerionStore((s) => s.hoveredId);
  const isolatedId = useAerionStore((s) => s.isolatedId);
  const hiddenIds = useAerionStore((s) => s.hiddenIds);
  const showConnections = useAerionStore((s) => s.showConnections);
  const activeFaultId = useAerionStore((s) => s.activeFaultId);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const selectComponent = useAerionStore((s) => s.selectComponent);
  const setHoveredId = useAerionStore((s) => s.setHoveredId);

  const isMobile = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px), (pointer: coarse)').matches,
    [],
  );

  // Build textures once per mount
  const textures = useMemo(() => createAerionTextures(isMobile), [isMobile]);
  useEffect(() => () => textures.dispose(), [textures]);

  // Build engine assembly cleanly whenever cutawayMode geometry arc changes
  const assembly = useMemo(() => {
    const parts = new Map<string, THREE.Group>();
    const lpRotating: THREE.Object3D[] = [];
    const hpRotating: THREE.Object3D[] = [];
    const casings: THREE.Object3D[] = [];
    const trackedMats = new Map<string, TrackedMat[]>();
    const disposables: Array<{ dispose: () => void }> = [];

    const registerMaterial = (
      componentId: string,
      mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
    ) => {
      const entry: TrackedMat = {
        mat,
        baseColor: mat.color.clone(),
        baseEmissive: mat.emissive.clone(),
        baseEmissiveIntensity: mat.emissiveIntensity,
        baseOpacity: mat.opacity,
        baseTransparent: mat.transparent,
        baseMetalness: mat.metalness,
        baseRoughness: mat.roughness,
      };
      const arr = trackedMats.get(componentId) ?? [];
      arr.push(entry);
      trackedMats.set(componentId, arr);
    };

    const ctx: BuilderContext = {
      textures,
      cutawayMode,
      parts,
      lpRotating,
      hpRotating,
      casings,
      registerMaterial,
      disposables,
    };

    buildIntakeFanAndCompression(ctx);
    const combMats = buildCombustorAndTurbines(ctx);
    const ext = buildShaftsBypassExhaustAndExternal(ctx, combMats.corePlume);

    const container = new THREE.Group();
    container.name = 'aerion-engine-assembly';
    for (const grp of parts.values()) {
      container.add(grp);
    }

    return {
      container,
      parts,
      lpRotating,
      hpRotating,
      casings,
      trackedMats,
      disposables,
      combMats,
      ...ext,
    };
  }, [textures, cutawayMode]);

  useEffect(() => {
    return () => {
      assembly.disposables.forEach((d) => d.dispose());
    };
  }, [assembly]);

  // Enable local clipping planes only when slicing is active
  useEffect(() => {
    gl.localClippingEnabled = sliceAxis !== 'none';
    const plane = slicePlaneRef.current;
    if (sliceAxis === 'axial') {
      const xCut = THREE.MathUtils.lerp(-3.7, 4.2, slicePos);
      plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(xCut, 0, 0));
    } else if (sliceAxis === 'radial') {
      const zCut = THREE.MathUtils.lerp(-1.8, 1.8, slicePos);
      plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, zCut));
    }
    const activePlanes = sliceAxis === 'none' ? null : [plane];
    for (const arr of assembly.trackedMats.values()) {
      for (const tm of arr) {
        const hadPlanes = tm.mat.clippingPlanes !== null && tm.mat.clippingPlanes.length > 0;
        const hasPlanes = activePlanes !== null;
        tm.mat.clippingPlanes = activePlanes;
        tm.mat.clipShadows = false;
        if (hadPlanes !== hasPlanes) tm.mat.needsUpdate = true;
      }
    }
  }, [gl, sliceAxis, slicePos, assembly]);

  // Compute connected & fault sets cleanly
  const activeSets = useMemo(() => {
    const connected = new Set<string>();
    if (selectedId && showConnections) {
      const spec = COMPONENT_MAP.get(selectedId);
      spec?.connectedIds.forEach((id) => connected.add(id));
    }
    const faulted = new Set<string>();
    if (activeFaultId) {
      const sc = DIAGNOSTIC_SCENARIOS.find((d) => d.id === activeFaultId);
      sc?.affectedIds.forEach((id) => faulted.add(id));
    }
    return { connected, faulted };
  }, [selectedId, showConnections, activeFaultId]);

  // Update part visibility, cutaway opacity, thermal heatmap, wireframe blueprint, and selection/fault highlights
  useEffect(() => {
    const isTransparent = cutawayMode === 'transparent';
    const isCoreOnly = cutawayMode === 'core';
    const isBlueprint = lightingPreset === 'blueprint';

    for (const spec of ENGINE_COMPONENTS) {
      const grp = assembly.parts.get(spec.id);
      if (!grp) continue;

      const userHidden = Boolean(hiddenIds[spec.id]);
      const hiddenByAssembly = spec.assemblyStep > assemblyStep;
      const hiddenByCore = isCoreOnly && Boolean(spec.isCasing);
      const hiddenByIsolate = isolatedId !== null && isolatedId !== spec.id;
      const visible = !userHidden && !hiddenByAssembly && !hiddenByCore && !hiddenByIsolate;
      grp.visible = visible;

      const mats = assembly.trackedMats.get(spec.id) ?? [];
      const isSelected = selectedId === spec.id;
      const isHovered = hoveredId === spec.id;
      const isConnected = activeSets.connected.has(spec.id);
      const isFaulted = activeSets.faulted.has(spec.id);
      const ghostedByFocus =
        isolatedId === null &&
        ((selectedId !== null && showConnections && !isSelected && !isConnected) ||
          (activeFaultId !== null && !isFaulted));

      for (const tm of mats) {
        const { mat } = tm;
        mat.wireframe = isBlueprint && Boolean(spec.isCasing);

        if (thermalMode) {
          temperatureToColor(spec.thermalTempK, tempColor);
          mat.color.copy(tempColor);
          mat.emissive.copy(tempColor);
          mat.emissiveIntensity = spec.thermalTempK > 1100 ? 0.55 : spec.thermalTempK > 700 ? 0.28 : 0.14;
          mat.metalness = 0.28;
          mat.roughness = 0.48;
        } else if (isBlueprint) {
          mat.color.set(spec.isCasing ? '#00D5FF' : '#8ADFFF');
          mat.emissive.set('#0078B8');
          mat.emissiveIntensity = spec.isCasing ? 0.18 : 0.08;
          mat.metalness = 0.4;
          mat.roughness = 0.5;
        } else {
          mat.color.copy(tm.baseColor);
          mat.emissive.copy(tm.baseEmissive);
          mat.emissiveIntensity = tm.baseEmissiveIntensity;
          mat.metalness = tm.baseMetalness;
          mat.roughness = tm.baseRoughness;
        }

        // Highlights override gently
        if (isFaulted) {
          mat.emissive.copy(highlightFault);
          mat.emissiveIntensity = 0.65;
        } else if (isSelected) {
          mat.emissive.copy(spec.thermalTempK > 1100 ? highlightOrange : highlightCyan);
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.52);
        } else if (isConnected) {
          mat.emissive.copy(highlightCyan);
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.28);
        } else if (isHovered) {
          mat.emissive.copy(highlightCyan);
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.22);
        }

        // Transparency handling (transparent casing mode or ghosted focus mode)
        if (isTransparent && spec.isCasing && !isSelected) {
          mat.transparent = true;
          mat.opacity = 0.18;
          mat.depthWrite = false;
        } else if (ghostedByFocus) {
          mat.transparent = true;
          mat.opacity = 0.18;
          mat.depthWrite = false;
        } else {
          mat.transparent = tm.baseTransparent;
          mat.opacity = tm.baseOpacity;
          mat.depthWrite = !tm.baseTransparent;
        }
      }
    }
  }, [
    assembly,
    cutawayMode,
    lightingPreset,
    assemblyStep,
    hiddenIds,
    isolatedId,
    selectedId,
    hoveredId,
    showConnections,
    activeFaultId,
    activeSets,
    thermalMode,
    tempColor,
    highlightCyan,
    highlightOrange,
    highlightFault,
  ]);

  // Subtle Bypass Ratio radial scaling on outer bypass/fan group vs compact core
  const outerBypassScale = bypassRatio === 5 ? 0.91 : bypassRatio === 9 ? 1.0 : 1.07;
  useEffect(() => {
    for (const id of [
      'intake-lip',
      'acoustic-liner',
      'fan-blades',
      'fan-casing',
      'ogv-frame',
      'bypass-duct',
      'thrust-reverser',
      'bypass-nozzle',
      'nacelle-cowl',
    ]) {
      const grp = assembly.parts.get(id);
      if (grp) {
        grp.scale.set(1, outerBypassScale, outerBypassScale);
      }
    }
  }, [assembly, outerBypassScale]);

  // Real-time animation loop (dual-spool N1 vs N2 RPM, combustor flame, explode lerp, thrust reverser slide, fault pulse)
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Dual-spool rotation (N2 HP spins significantly faster than N1 LP!)
    if (playing) {
      const n1Rate = (0.55 + throttle * 4.2) * speed;
      const n2Rate = (1.65 + Math.pow(throttle, 0.72) * 8.4) * speed;
      for (const obj of assembly.lpRotating) {
        obj.rotation.x += dt * n1Rate;
      }
      for (const obj of assembly.hpRotating) {
        obj.rotation.x += dt * n2Rate;
      }
    }

    // Smooth spring-damped exploded assembly separation
    curExplodeRef.current = THREE.MathUtils.lerp(
      curExplodeRef.current,
      explodeAmount,
      1 - Math.exp(-dt * 7.5),
    );
    const ex = curExplodeRef.current;
    for (const spec of ENGINE_COMPONENTS) {
      const grp = assembly.parts.get(spec.id);
      if (!grp) continue;
      grp.position.set(
        spec.explodeOffset[0] * ex,
        spec.explodeOffset[1] * ex,
        spec.explodeOffset[2] * ex,
      );
    }

    // Thrust reverser translating cowl sleeve animation
    const targetRev = thrustReverser ? 0.58 : 0;
    curReverserRef.current = THREE.MathUtils.lerp(
      curReverserRef.current,
      targetRev,
      1 - Math.exp(-dt * 6.0),
    );
    assembly.reverserSleeve.position.x = curReverserRef.current;

    // Dynamic combustor flame glow & exhaust core plume scaled with throttle
    const flicker = 0.92 + Math.sin(t * 14) * 0.05 + Math.cos(t * 23) * 0.03;
    assembly.combMats.flameGlow.opacity = (0.14 + throttle * 0.58) * flicker;
    assembly.combMats.corePlume.opacity = thrustReverser
      ? 0.05
      : (0.04 + Math.pow(throttle, 1.5) * 0.28) * flicker;
    assembly.plumeMesh.scale.set(0.65 + throttle * 0.65, 0.8 + throttle * 0.22, 0.8 + throttle * 0.22);

    // Subtle pulse on diagnostic faulted parts
    if (activeFaultId && activeSets.faulted.size > 0) {
      const pulse = 0.35 + Math.abs(Math.sin(t * 4.2)) * 0.55;
      for (const id of activeSets.faulted) {
        const mats = assembly.trackedMats.get(id);
        if (!mats) continue;
        for (const tm of mats) {
          tm.mat.emissiveIntensity = pulse;
        }
      }
    }
  });

  // Pointer raycast selection & hover
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const id = e.object.userData.componentId as string | undefined;
    if (id && COMPONENT_MAP.has(id)) {
      if (hoveredId !== id) setHoveredId(id);
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = () => {
    setHoveredId(null);
    document.body.style.cursor = '';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const id = e.object.userData.componentId as string | undefined;
    if (id && COMPONENT_MAP.has(id)) {
      selectComponent(id, true);
    }
  };

  // Visual slicing plane guide ring
  const sliceX = THREE.MathUtils.lerp(-3.7, 4.2, slicePos);
  const sliceZ = THREE.MathUtils.lerp(-1.8, 1.8, slicePos);

  return (
    <group ref={rootRef}>
      <primitive
        object={assembly.container}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      />

      {/* Crisp slice indicator plane guide when CAD clipping slicer is active */}
      {sliceAxis === 'axial' && (
        <mesh position={[sliceX, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <ringGeometry args={[0.05, 1.98, 64]} />
          <meshBasicMaterial
            color="#00D5FF"
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      {sliceAxis === 'radial' && (
        <mesh position={[0.25, 0, sliceZ]}>
          <planeGeometry args={[8.4, 3.9]} />
          <meshBasicMaterial
            color="#FF8733"
            transparent
            opacity={0.09}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}
