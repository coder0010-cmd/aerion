import { Environment, Lightformer } from '@react-three/drei';
import { useAerionStore } from '../store/useAerionStore';

/**
 * Calibrated aerospace studio lighting & procedural softbox HDRI environment.
 * Guarantees dark brushed metals, titanium blades, and Inconel superalloys gleam sharply
 * in DARK HANGAR, BRIGHT STUDIO, and CAD BLUEPRINT presets.
 */
export function StudioLighting() {
  const lightingPreset = useAerionStore((s) => s.lightingPreset);
  const throttle = useAerionStore((s) => s.throttle);
  const cutawayMode = useAerionStore((s) => s.cutawayMode);

  const isStudio = lightingPreset === 'studio';
  const isBlueprint = lightingPreset === 'blueprint';
  const showInteriorLight = cutawayMode !== 'full';

  return (
    <>
      {/* Procedural softbox studio environment reflections (zero external HDR fetch required!) */}
      <Environment resolution={128} frames={1} environmentIntensity={isStudio ? 1.15 : isBlueprint ? 0.7 : 0.95}>
        {/* Overhead wide softbox key */}
        <Lightformer
          form="rect"
          intensity={isStudio ? 2.8 : 3.2}
          position={[0, 8, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[18, 8, 1]}
          color="#F2F8FF"
        />
        {/* Front-left intake highlight strip */}
        <Lightformer
          form="rect"
          intensity={isStudio ? 2.2 : 2.6}
          position={[-9, 3, 6]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[10, 5, 1]}
          color="#D6F0FF"
        />
        {/* Rear-right warm rim softbox */}
        <Lightformer
          form="rect"
          intensity={isBlueprint ? 1.0 : 1.8}
          position={[9, 2, -4]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[10, 5, 1]}
          color={isStudio ? '#FFF2E0' : '#FFB97A'}
        />
        {/* Bottom fill bounce strip so lower gearbox/piping never crush to black */}
        <Lightformer
          form="rect"
          intensity={isStudio ? 1.5 : 1.25}
          position={[0, -6, 3]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[18, 9, 1]}
          color={isStudio ? '#FFFFFF' : '#7CA4CC'}
        />
      </Environment>

      {/* Hemisphere base ambient */}
      <hemisphereLight
        args={[
          isStudio ? '#FFFFFF' : '#DCEEFF',
          isStudio ? '#8A9BB0' : '#26384C',
          isStudio ? 1.15 : isBlueprint ? 0.95 : 0.88,
        ]}
      />

      {/* 1. Primary cool-white overhead/front softbox key */}
      <directionalLight
        position={[-5.5, 7.5, 6.5]}
        intensity={isStudio ? 2.6 : 2.8}
        color="#F6FAFF"
      />

      {/* 2. Cool cyan side/rear silhouette rim separating engine cleanly from obsidian void */}
      <directionalLight
        position={[4.5, 3.8, -6.5]}
        intensity={isBlueprint ? 2.8 : 2.1}
        color={isBlueprint ? '#00D5FF' : '#96E2FF'}
      />

      {/* 3. Subtle warm exhaust rim accent */}
      <directionalLight
        position={[7.5, 1.8, 3.5]}
        intensity={isBlueprint ? 0.8 : 1.35}
        color="#FFB168"
      />

      {/* 4. Soft under-fill illuminating AGB, piping & underside casings */}
      <directionalLight
        position={[-2, -5.5, 4.5]}
        intensity={isStudio ? 1.1 : 0.9}
        color="#8AB4DE"
      />

      {/* Dynamic interior combustor/HPT glow when cutaway, slice, or transparent mode is active */}
      {showInteriorLight && !isBlueprint && (
        <pointLight
          position={[1.65, 0.05, 0.3]}
          intensity={1.8 + throttle * 6.2}
          distance={5.5}
          decay={1.8}
          color="#FF8C36"
        />
      )}
    </>
  );
}
