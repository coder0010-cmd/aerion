import { ChevronDown, ChevronRight, Eye, EyeOff, Focus, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ENGINE_COMPONENTS, SYSTEM_GROUPS } from '../data/components';
import { useAerionStore } from '../store/useAerionStore';

export function LeftSidebar() {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    'intake-fan': true,
    lpc: true,
    hpc: true,
    combustor: true,
    hpt: false,
    lpt: false,
    'shafts-support': true,
    bypass: false,
    exhaust: false,
    external: false,
  });

  const selectedId = useAerionStore((s) => s.selectedId);
  const isolatedId = useAerionStore((s) => s.isolatedId);
  const hiddenIds = useAerionStore((s) => s.hiddenIds);
  const selectComponent = useAerionStore((s) => s.selectComponent);
  const isolateComponent = useAerionStore((s) => s.isolateComponent);
  const toggleHidden = useAerionStore((s) => s.toggleHidden);
  const showAllComponents = useAerionStore((s) => s.showAllComponents);
  const flyTo = useAerionStore((s) => s.flyTo);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ENGINE_COMPONENTS;
    return ENGINE_COMPONENTS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.station.toLowerCase().includes(q),
    );
  }, [query]);

  const anyHidden = Object.values(hiddenIds).some(Boolean) || isolatedId !== null;

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-[#8193A5]/20 bg-[#101923]">
      {/* Header & Search */}
      <div className="border-b border-[#8193A5]/15 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8193A5]">
            Engine Hierarchy
          </span>
          {anyHidden && (
            <button
              type="button"
              onClick={showAllComponents}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-tech text-[9px] text-[#00D5FF] hover:bg-[#00D5FF]/15"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Show All
            </button>
          )}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8193A5]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search parts, codes..."
            className="w-full rounded-md border border-[#8193A5]/25 bg-[#080D13] py-1.5 pr-2.5 pl-8 text-xs text-[#E8F0F6] placeholder:text-[#8193A5]/70 focus:border-[#00D5FF] focus:outline-none"
          />
        </div>
      </div>

      {/* Scrollable Component Tree */}
      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {SYSTEM_GROUPS.map((group) => {
          const items = filtered.filter((c) => c.group === group.id);
          if (items.length === 0) return null;
          const isOpen = query.trim().length > 0 || expanded[group.id];

          return (
            <div key={group.id} className="rounded-md border border-[#8193A5]/12 bg-[#0C141D]">
              <button
                type="button"
                onClick={() => setExpanded((e) => ({ ...e, [group.id]: !isOpen }))}
                className="flex w-full items-center justify-between gap-2 px-2 py-2 text-left hover:bg-[#162330]/70"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8193A5]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8193A5]" />
                  )}
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: group.accent }}
                  />
                  <span className="truncate text-[11.5px] font-semibold text-[#E8F0F6]">
                    {group.shortName}
                  </span>
                </div>
                <span className="font-mono-tech text-[9px] text-[#8193A5]">{items.length}</span>
              </button>

              {isOpen && (
                <div className="space-y-0.5 px-1.5 pb-1.5">
                  {items.map((comp) => {
                    const isSel = selectedId === comp.id;
                    const isHidden = Boolean(hiddenIds[comp.id]);
                    const isIso = isolatedId === comp.id;
                    return (
                      <div
                        key={comp.id}
                        className={`group flex items-center justify-between gap-1 rounded px-2 py-1.5 text-[11px] transition ${
                          isSel
                            ? 'bg-[#00D5FF]/15 text-[#E8F0F6] ring-1 ring-[#00D5FF]/40'
                            : 'text-[#8193A5] hover:bg-[#162330] hover:text-[#E8F0F6]'
                        } ${isHidden ? 'opacity-45' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectComponent(comp.id, true);
                            flyTo(
                              [
                                comp.focusTarget[0] + comp.cameraOffset[0] * 0.72,
                                comp.focusTarget[1] + comp.cameraOffset[1] * 0.72,
                                comp.focusTarget[2] + comp.cameraOffset[2] * 0.72,
                              ],
                              comp.focusTarget,
                            );
                          }}
                          className="min-w-0 flex-1 truncate text-left"
                          title={comp.name}
                        >
                          <span className="mr-1.5 font-mono-tech text-[9px] text-[#00D5FF]/80">
                            {comp.code}
                          </span>
                          <span>{comp.name}</span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => isolateComponent(isIso ? null : comp.id)}
                            title={isIso ? 'Exit isolation' : 'Isolate component'}
                            className={`rounded p-1 hover:bg-[#080D13] ${
                              isIso ? 'text-[#FF8733]' : 'text-[#8193A5] hover:text-[#00D5FF]'
                            }`}
                          >
                            <Focus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleHidden(comp.id)}
                            title={isHidden ? 'Show component' : 'Hide component'}
                            className="rounded p-1 text-[#8193A5] hover:bg-[#080D13] hover:text-[#E8F0F6]"
                          >
                            {isHidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer note */}
      <div className="border-t border-[#8193A5]/15 px-3 py-2 font-mono-tech text-[9px] text-[#8193A5]">
        {ENGINE_COMPONENTS.length} COMPONENTS · 10 SYSTEMS
      </div>
    </aside>
  );
}
