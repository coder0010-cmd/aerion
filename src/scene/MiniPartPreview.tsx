import { Canvas, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { COMPONENT_MAP } from '../data/components';
import { createThickRevolvedShell, createTwistedAirfoilBlade, buildBladeRingMesh } from './geometry';

/**
 * Compact rotating 3D schematic preview rendered inside the desktop Right Inspector.
 * Represents the selected component family clearly without duplicating the full engine scene.
 */
function MiniModel({ componentId }: { componentId: string }) {
  const ref = useRef<THREE.Group | null>(null);
  const spec = COMPONENT_MAP.get(componentId);

  const built = useMemo(() => {
    const grp = new THREE.Group();
    const matPrimary = new THREE.MeshStandardMaterial({
      color: spec && spec.thermalTempK > 1100 ? 0xff9e54 : 0x7fd8ff,
      metalness: 0.78,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });
    const matSecondary = new THREE.MeshStandardMaterial({
      color: 0xb8cede,
      metalness: 0.85,
      roughness: 0.3,
      side: THREE.DoubleSide,
    });

    const g = spec?.group;
    if (g === 'intake-fan' && componentId.includes('blade')) {
      const blade = createTwistedAirfoilBlade({
        rRoot: 0.28,
        rTip: 0.92,
        chordRoot: 0.28,
        chordTip: 0.42,
        twistRootDeg: 24,
        twistTipDeg: 56,
        sweepTip: 0.12,
      });
      grp.add(buildBladeRingMesh(blade, matPrimary, 10, 0));
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 24).rotateZ(Math.PI / 2), matSecondary);
      grp.add(hub);
    } else if (g === 'lpc' || g === 'hpc' || g === 'hpt' || g === 'lpt') {
      const blade = createTwistedAirfoilBlade({
        rRoot: 0.38,
        rTip: 0.86,
        chordRoot: 0.14,
        chordTip: 0.16,
        twistRootDeg: 30,
        twistTipDeg: 44,
      });
      grp.add(buildBladeRingMesh(blade, matPrimary, 18, 0));
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.2, 28).rotateZ(Math.PI / 2), matSecondary);
      grp.add(disc);
    } else if (g === 'combustor') {
      const liner = createThickRevolvedShell({
        outer: [
          [-0.4, 0.65],
          [0.4, 0.65],
        ],
        inner: [
          [-0.4, 0.56],
          [0.4, 0.56],
        ],
        segments: 36,
        phiStart: Math.PI * 0.4,
        phiLength: Math.PI * 1.3,
      });
      grp.add(new THREE.Mesh(liner, matPrimary));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 12, 32).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8733, transparent: true, opacity: 0.65 }));
      grp.add(ring);
    } else if (g === 'shafts-support') {
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 24).rotateZ(Math.PI / 2), matPrimary);
      grp.add(inner);
      const outer = createThickRevolvedShell({
        outer: [
          [-0.55, 0.32],
          [0.55, 0.32],
        ],
        inner: [
          [-0.55, 0.24],
          [0.55, 0.24],
        ],
        segments: 28,
        phiStart: 0.2,
        phiLength: Math.PI * 1.45,
      });
      grp.add(new THREE.Mesh(outer, matSecondary));
    } else {
      const shell = createThickRevolvedShell({
        outer: [
          [-0.55, 0.78],
          [0.55, 0.66],
        ],
        inner: [
          [-0.55, 0.66],
          [0.55, 0.54],
        ],
        segments: 36,
        phiStart: Math.PI * 0.45,
        phiLength: Math.PI * 1.25,
      });
      grp.add(new THREE.Mesh(shell, matPrimary));
    }

    return grp;
  }, [componentId, spec]);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += Math.min(delta, 0.05) * 0.7;
    }
  });

  return (
    <group ref={ref} rotation={[0.25, 0.4, 0]}>
      <primitive object={built} />
    </group>
  );
}

export function MiniPartPreview({ componentId }: { componentId: string }) {
  const isDesktop =
    typeof window !== 'undefined' &&
    window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches;

  if (!isDesktop) return null;

  return (
    <div className="relative h-28 w-full overflow-hidden rounded-md border border-[#8193A5]/20 bg-[radial-gradient(circle_at_50%_50%,#182838_0%,#090F17_100%)]">
      <Canvas camera={{ position: [0, 0.6, 2.35], fov: 38 }} dpr={[1, 1.25]}>
        <ambientLight intensity={0.75} />
        <directionalLight position={[3, 4, 3]} intensity={2.2} color="#F2F8FF" />
        <directionalLight position={[-3, -2, -2]} intensity={1.1} color="#00D5FF" />
        <MiniModel componentId={componentId} />
      </Canvas>
      <span className="pointer-events-none absolute right-2 bottom-1 font-mono-tech text-[8.5px] uppercase tracking-wider text-[#8193A5]">
        Isolated Schematic
      </span>
    </div>
  );
}
