import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useAerionStore } from '../store/useAerionStore';

interface FlowStream {
  curve: THREE.CatmullRomCurve3;
  color: string;
  speedMul: number;
  count: number;
  radius: number;
  isBypass?: boolean;
  isCoreHot?: boolean;
}

/**
 * Educational color-coded airflow streamlines + instanced directional chevron arrows.
 * Explicitly illustrative (NOT computational fluid dynamics).
 * Dynamically redirects cold bypass flow forward when Thrust Reverser is deployed.
 */
export function AirflowSystem() {
  const showAirflow = useAerionStore((s) => s.showAirflow);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const throttle = useAerionStore((s) => s.throttle);
  const playing = useAerionStore((s) => s.playing);
  const speed = useAerionStore((s) => s.speed);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);

  const arrowGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.048, 0.17, 6);
    g.rotateX(Math.PI / 2); // cone tip points along +Z so lookAt aims nose forward along tangent!
    return g;
  }, []);

  useEffect(() => {
    return () => {
      arrowGeo.dispose();
    };
  }, [arrowGeo]);

  const streams = useMemo<FlowStream[]>(() => {
    const list: FlowStream[] = [];
    const bypassScale = bypassRatio === 5 ? 0.92 : bypassRatio === 9 ? 1.0 : 1.08;

    // 4 Bypass cold streams distributed cleanly on front/top/bottom (+Z camera-visible hemisphere)
    const bypassAngles = [0.22, -0.35, 1.08, -1.05];
    for (const ang of bypassAngles) {
      const sy = Math.sin(ang);
      const cz = Math.cos(ang);
      if (thrustReverser) {
        // Redirect forward & outward out of cascade vanes!
        list.push({
          curve: new THREE.CatmullRomCurve3([
            new THREE.Vector3(-4.6, sy * 1.12 * bypassScale, cz * 1.12 * bypassScale),
            new THREE.Vector3(-2.6, sy * 1.14 * bypassScale, cz * 1.14 * bypassScale),
            new THREE.Vector3(-1.3, sy * 1.12 * bypassScale, cz * 1.12 * bypassScale),
            new THREE.Vector3(-0.1, sy * 1.24 * bypassScale, cz * 1.24 * bypassScale),
            new THREE.Vector3(-0.25, sy * 1.88 * bypassScale, cz * 1.88 * bypassScale),
            new THREE.Vector3(-1.85, sy * 2.38 * bypassScale, cz * 2.38 * bypassScale),
          ]),
          color: '#00D5FF',
          speedMul: 1.05,
          count: 8,
          radius: 0.012,
          isBypass: true,
        });
      } else {
        list.push({
          curve: new THREE.CatmullRomCurve3([
            new THREE.Vector3(-4.7, sy * 1.14 * bypassScale, cz * 1.14 * bypassScale),
            new THREE.Vector3(-2.5, sy * 1.15 * bypassScale, cz * 1.15 * bypassScale),
            new THREE.Vector3(-1.2, sy * 1.12 * bypassScale, cz * 1.12 * bypassScale),
            new THREE.Vector3(0.4, sy * 1.08 * bypassScale, cz * 1.08 * bypassScale),
            new THREE.Vector3(1.65, sy * 1.06 * bypassScale, cz * 1.06 * bypassScale),
            new THREE.Vector3(4.1, sy * 1.0 * bypassScale, cz * 1.0 * bypassScale),
          ]),
          color: '#00B8FF',
          speedMul: 1.0,
          count: 8,
          radius: 0.012,
          isBypass: true,
        });
      }
    }

    // 2 Incoming / Compressed Core streams (cool cyan → electric blue)
    for (const ang of [0.35, -0.45]) {
      const sy = Math.sin(ang);
      const cz = Math.cos(ang);
      list.push({
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.5, sy * 0.62, cz * 0.62),
          new THREE.Vector3(-2.5, sy * 0.56, cz * 0.56),
          new THREE.Vector3(-1.25, sy * 0.52, cz * 0.52),
          new THREE.Vector3(-0.3, sy * 0.48, cz * 0.48),
          new THREE.Vector3(1.05, sy * 0.5, cz * 0.5),
          new THREE.Vector3(1.32, sy * 0.54, cz * 0.54),
        ]),
        color: '#6CA8FF',
        speedMul: 1.25,
        count: 6,
        radius: 0.01,
      });

      // Hot Combustor → Turbine → Core Exhaust jet (amber → orange → glowing core)
      list.push({
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.32, sy * 0.54, cz * 0.54),
          new THREE.Vector3(1.75, sy * 0.54, cz * 0.54),
          new THREE.Vector3(2.2, sy * 0.53, cz * 0.53),
          new THREE.Vector3(2.8, sy * 0.58, cz * 0.58),
          new THREE.Vector3(3.45, sy * 0.56, cz * 0.56),
          new THREE.Vector3(5.35, sy * 0.38, cz * 0.38),
        ]),
        color: '#FF8733',
        speedMul: 1.65,
        count: 6,
        radius: 0.014,
        isCoreHot: true,
      });
    }

    return list;
  }, [thrustReverser, bypassRatio]);

  const tubeObjects = useMemo(() => {
    return streams.map((s) => {
      const geo = new THREE.TubeGeometry(s.curve, 48, s.radius, 6, false);
      const mat = new THREE.MeshBasicMaterial({
        color: s.color,
        transparent: true,
        opacity: s.isCoreHot ? 0.48 : 0.34,
        depthWrite: false,
      });
      return { geo, mat };
    });
  }, [streams]);

  useEffect(() => {
    return () => {
      tubeObjects.forEach((o) => {
        o.geo.dispose();
        o.mat.dispose();
      });
    };
  }, [tubeObjects]);

  if (!showAirflow) return null;

  return (
    <group name="aerion-airflow-system">
      {streams.map((stream, idx) => (
        <group key={idx}>
          <mesh geometry={tubeObjects[idx].geo} material={tubeObjects[idx].mat} />
          <StreamArrows
            stream={stream}
            arrowGeo={arrowGeo}
            throttle={throttle}
            playing={playing}
            speed={speed}
          />
        </group>
      ))}
    </group>
  );
}

function StreamArrows({
  stream,
  arrowGeo,
  throttle,
  playing,
  speed,
}: {
  stream: FlowStream;
  arrowGeo: THREE.BufferGeometry;
  throttle: number;
  playing: boolean;
  speed: number;
}) {
  const instRef = useRef<THREE.InstancedMesh | null>(null);
  const phaseRef = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const tan = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const mesh = instRef.current;
    if (!mesh) return;
    if (playing) {
      const dt = Math.min(delta, 0.05);
      const flowRate = (0.14 + throttle * 0.42) * stream.speedMul * speed;
      phaseRef.current = (phaseRef.current + dt * flowRate) % 1;
    }

    for (let i = 0; i < stream.count; i++) {
      const u = (phaseRef.current + i / stream.count) % 1;
      stream.curve.getPointAt(u, pos);
      stream.curve.getTangentAt(u, tan);
      dummy.position.copy(pos);
      lookTarget.copy(pos).add(tan);
      dummy.lookAt(lookTarget);
      // Soft fade-scale near entry/exit
      const env = Math.sin(u * Math.PI);
      const sc = (0.55 + env * 0.65) * (stream.isCoreHot ? 1.15 : 0.95);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={instRef} args={[arrowGeo, undefined, stream.count]} frustumCulled={false}>
      <meshBasicMaterial
        color={stream.color}
        transparent
        opacity={stream.isCoreHot ? 0.92 : 0.85}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
