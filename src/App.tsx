import { useEffect } from 'react';
import { turbineSynth } from './audio/turbineSynth';
import { AxiomFloatingDrawer } from './components/AxiomFloatingDrawer';
import { BottomDock } from './components/BottomDock';
import { DiagnosticsView } from './components/DiagnosticsView';
import { EngineScienceView } from './components/EngineScienceView';
import { LeftSidebar } from './components/LeftSidebar';
import { RightSidebar } from './components/RightSidebar';
import { TopBar } from './components/TopBar';
import { ValidationView } from './components/ValidationView';
import { COMPONENT_MAP } from './data/components';
import { AerionViewport } from './scene/AerionViewport';
import { computeTelemetry } from './scene/engineConfig';
import { useAerionStore } from './store/useAerionStore';

export function App() {
  const workspaceTab = useAerionStore((s) => s.workspaceTab);
  const leftOpen = useAerionStore((s) => s.leftOpen);
  const rightOpen = useAerionStore((s) => s.rightOpen);
  const zenMode = useAerionStore((s) => s.zenMode);
  const audioOn = useAerionStore((s) => s.audioOn);
  const throttle = useAerionStore((s) => s.throttle);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const selectedId = useAerionStore((s) => s.selectedId);
  const setLeftOpen = useAerionStore((s) => s.setLeftOpen);
  const setRightOpen = useAerionStore((s) => s.setRightOpen);

  // Sync optional procedural Web Audio turbine synth cleanly
  useEffect(() => {
    if (audioOn) {
      turbineSynth.start(throttle, thrustReverser);
    } else {
      turbineSynth.stop();
    }
  }, [audioOn, throttle, thrustReverser]);

  // Live AXIOM sync with parent NEXORA window when embedded in /aerion
  useEffect(() => {
    if (typeof window === 'undefined' || window.parent === window) return;
    if (!selectedId) return;
    const spec = COMPONENT_MAP.get(selectedId);
    if (!spec) return;
    const tel = computeTelemetry(throttle, bypassRatio, thrustReverser);
    window.parent.postMessage(
      {
        source: 'aerion-lab',
        type: 'component-selected',
        payload: {
          id: spec.id,
          code: spec.code,
          name: spec.name,
          category: spec.category,
          station: spec.station,
          summary: `${spec.primaryFunction} ${spec.workingPrinciple}`,
          material: spec.material.name,
          tempLimitK: spec.material.tempLimitK,
          spool: spec.spool ?? 'static',
          specs: [
            { label: 'Station', value: spec.station },
            { label: 'Material', value: spec.material.name },
            { label: 'Temp Limit', value: `~${spec.material.tempLimitK} K` },
            { label: 'Live State', value: `N1 ${tel.n1.toFixed(0)}% · N2 ${tel.n2.toFixed(0)}%` },
          ],
        },
      },
      '*',
    );
  }, [selectedId, throttle, bypassRatio, thrustReverser]);

  useEffect(() => () => turbineSynth.stop(), []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#080D13] text-[#E8F0F6]">
      <TopBar />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {workspaceTab === 'lab' ? (
          <>
            {/* Desktop Left Sidebar */}
            {leftOpen && !zenMode && (
              <div className="hidden h-full lg:block">
                <LeftSidebar />
              </div>
            )}

            {/* Mobile Left Drawer Overlay */}
            {leftOpen && !zenMode && (
              <div className="fixed inset-0 z-50 flex lg:hidden">
                <div className="h-full shadow-2xl">
                  <LeftSidebar />
                </div>
                <button
                  type="button"
                  aria-label="Close hierarchy drawer"
                  onClick={() => setLeftOpen(false)}
                  className="flex-1 bg-black/60"
                />
              </div>
            )}

            {/* Center 3D Hero Engine Viewport */}
            <main className="relative min-w-0 flex-1">
              <AerionViewport />
            </main>

            {/* Desktop Right Inspector */}
            {rightOpen && !zenMode && (
              <div className="hidden h-full lg:block">
                <RightSidebar />
              </div>
            )}

            {/* Mobile Right Drawer Overlay */}
            {rightOpen && !zenMode && (
              <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
                <button
                  type="button"
                  aria-label="Close inspector drawer"
                  onClick={() => setRightOpen(false)}
                  className="flex-1 bg-black/60"
                />
                <div className="h-full shadow-2xl">
                  <RightSidebar />
                </div>
              </div>
            )}
          </>
        ) : (
          <main className="min-w-0 flex-1">
            {workspaceTab === 'science' && <EngineScienceView />}
            {workspaceTab === 'diagnostics' && <DiagnosticsView />}
            {workspaceTab === 'validation' && <ValidationView />}
          </main>
        )}
      </div>

      {!zenMode && <BottomDock />}
      <AxiomFloatingDrawer />
    </div>
  );
}
