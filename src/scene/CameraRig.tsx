import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { GUIDED_TOUR_STOPS } from '../data/stations';
import { useAerionStore } from '../store/useAerionStore';
import type { CameraPreset } from '../types/engine';

export const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  // Dramatic 3/4 front-intake angle filling ~60–70% of unobstructed viewport width
  hero: { pos: [-6.6, 2.25, 6.2], target: [0.15, -0.05, 0] },
  front: { pos: [-8.6, 0.35, 0.25], target: [-1.2, 0, 0] },
  side: { pos: [0.25, 0.35, 9.6], target: [0.25, 0, 0] },
  rear: { pos: [8.4, 1.55, 3.8], target: [1.4, 0, 0] },
  top: { pos: [0.15, 9.2, 1.4], target: [0.15, 0, 0] },
  combustor: { pos: [1.85, 1.15, 3.2], target: [1.62, 0, 0] },
};

export function CameraRig() {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const goalPos = useRef<THREE.Vector3 | null>(null);
  const goalTarget = useRef<THREE.Vector3 | null>(null);

  const cameraPreset = useAerionStore((s) => s.cameraPreset);
  const cameraTrigger = useAerionStore((s) => s.cameraTrigger);
  const customCamera = useAerionStore((s) => s.customCamera);
  const tourActive = useAerionStore((s) => s.tourActive);
  const tourStep = useAerionStore((s) => s.tourStep);

  // React to explicit camera preset or custom flyTo trigger
  useEffect(() => {
    if (tourActive) return;
    if (customCamera) {
      goalPos.current = new THREE.Vector3(...customCamera.pos);
      goalTarget.current = new THREE.Vector3(...customCamera.target);
    } else {
      const p = CAMERA_PRESETS[cameraPreset];
      goalPos.current = new THREE.Vector3(...p.pos);
      goalTarget.current = new THREE.Vector3(...p.target);
    }
  }, [cameraPreset, cameraTrigger, customCamera, tourActive]);

  // React to Guided Tour step changes
  useEffect(() => {
    if (!tourActive) return;
    const stop = GUIDED_TOUR_STOPS[tourStep];
    if (!stop) return;
    goalPos.current = new THREE.Vector3(...stop.cameraPos);
    goalTarget.current = new THREE.Vector3(...stop.target);
  }, [tourActive, tourStep]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || !goalPos.current || !goalTarget.current) return;
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 5.2);
    camera.position.lerp(goalPos.current, k);
    controls.target.lerp(goalTarget.current, k);
    controls.update();

    if (
      camera.position.distanceTo(goalPos.current) < 0.03 &&
      controls.target.distanceTo(goalTarget.current) < 0.03
    ) {
      goalPos.current = null;
      goalTarget.current = null;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={2.2}
      maxDistance={18}
      target={[0.15, -0.05, 0]}
      onStart={() => {
        // Yield immediately whenever user grabs, zooms, or pans!
        goalPos.current = null;
        goalTarget.current = null;
      }}
    />
  );
}
