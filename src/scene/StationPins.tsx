import { Html } from '@react-three/drei';
import { GAS_PATH_STATIONS, interpolateStation } from '../data/stations';
import { useAerionStore } from '../store/useAerionStore';

export function StationPins() {
  const showStations = useAerionStore((s) => s.showStations);
  const throttle = useAerionStore((s) => s.throttle);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const selectComponent = useAerionStore((s) => s.selectComponent);
  const selectedId = useAerionStore((s) => s.selectedId);

  if (!showStations) return null;

  return (
    <group name="aerion-station-pins">
      {GAS_PATH_STATIONS.map((st) => {
        const vals = interpolateStation(st, throttle, bypassRatio);
        const active = selectedId === st.componentId;
        const accent = st.isCold ? '#00D5FF' : '#FF8733';

        return (
          <Html
            key={st.id}
            position={st.position}
            center
            distanceFactor={10}
            style={{ pointerEvents: 'auto' }}
            zIndexRange={[10, 0]}
          >
            <button
              type="button"
              onClick={() => selectComponent(st.componentId, true)}
              className={`group flex flex-col items-start rounded-md border px-2 py-1 text-left shadow-lg transition ${
                active
                  ? 'border-white bg-[#101923]/95 scale-105'
                  : 'border-[#8193A5]/40 bg-[#080D13]/92 hover:border-[#00D5FF]'
              }`}
              style={{
                borderLeftColor: accent,
                borderLeftWidth: 2,
                minWidth: 92,
              }}
              title={st.description}
            >
              <div className="flex w-full items-center justify-between gap-1.5 font-mono-tech text-[9px] font-semibold uppercase tracking-wider">
                <span style={{ color: accent }}>ST {st.number}</span>
                <span className="text-[#E8F0F6]">{st.label}</span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 font-mono-tech text-[8.5px] text-[#8193A5]">
                <span className="text-[#E8F0F6]">{vals.ttK} K</span>
                <span>{vals.ptBar} bar</span>
              </div>
            </button>
          </Html>
        );
      })}
    </group>
  );
}
