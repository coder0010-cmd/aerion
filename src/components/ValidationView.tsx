import { CheckCircle2, Info, Sparkles } from 'lucide-react';
import { VALIDATION_ITEMS } from '../data/validation';

const BADGES = {
  fact: {
    label: 'Established Fact',
    icon: CheckCircle2,
    cls: 'border-[#00D5FF]/40 bg-[#00D5FF]/12 text-[#00D5FF]',
  },
  simplified: {
    label: 'Simplified Model',
    icon: Info,
    cls: 'border-[#8193A5]/45 bg-[#162330] text-[#E8F0F6]',
  },
  illustrative: {
    label: 'Illustrative Assumption',
    icon: Sparkles,
    cls: 'border-[#FF8733]/45 bg-[#FF8733]/12 text-[#FF8733]',
  },
};

export function ValidationView() {
  const counts = {
    fact: VALIDATION_ITEMS.filter((i) => i.classification === 'fact').length,
    simplified: VALIDATION_ITEMS.filter((i) => i.classification === 'simplified').length,
    illustrative: VALIDATION_ITEMS.filter((i) => i.classification === 'illustrative').length,
  };

  return (
    <div className="h-full overflow-y-auto bg-[#080D13] p-4 sm:p-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="border-b border-[#8193A5]/20 pb-4">
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#00D5FF]">
            MODULE // SCIENTIFIC TRANSPARENCY &amp; VALIDATION
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#E8F0F6]">
            Engineering Accuracy &amp; Fidelity Checklist
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[#8193A5]">
            PROJECT AERION explicitly distinguishes verified aerospace architecture from simplified educational geometry and illustrative simulation curves. This model is NOT certified CAD, CFD, or FADEC software.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 font-mono-tech text-[10px]">
            <span className="rounded border border-[#00D5FF]/40 bg-[#00D5FF]/10 px-2.5 py-1 text-[#00D5FF]">
              {counts.fact} Established Facts
            </span>
            <span className="rounded border border-[#8193A5]/40 bg-[#162330] px-2.5 py-1 text-[#E8F0F6]">
              {counts.simplified} Simplified Models
            </span>
            <span className="rounded border border-[#FF8733]/40 bg-[#FF8733]/10 px-2.5 py-1 text-[#FF8733]">
              {counts.illustrative} Illustrative Assumptions
            </span>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#8193A5]/20">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#101923] font-mono-tech text-[10px] uppercase tracking-wider text-[#8193A5]">
              <tr>
                <th className="px-3 py-2.5">System</th>
                <th className="px-3 py-2.5">Element</th>
                <th className="px-3 py-2.5">Classification</th>
                <th className="hidden px-3 py-2.5 md:table-cell">Verification Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#8193A5]/15 bg-[#0C141D]">
              {VALIDATION_ITEMS.map((item) => {
                const badge = BADGES[item.classification];
                const Icon = badge.icon;
                return (
                  <tr key={item.id} className="hover:bg-[#162330]/45">
                    <td className="px-3 py-3 font-medium text-[#E8F0F6]">{item.system}</td>
                    <td className="px-3 py-3 text-[#E8F0F6]/90">
                      <div>{item.item}</div>
                      <div className="mt-1 text-[10.5px] text-[#8193A5] md:hidden">{item.notes}</div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded border px-2 py-0.5 font-mono-tech text-[9.5px] ${badge.cls}`}
                      >
                        <Icon className="h-3 w-3" />
                        {badge.label}
                      </span>
                    </td>
                    <td className="hidden px-3 py-3 text-[11px] leading-relaxed text-[#8193A5] md:table-cell">
                      {item.notes}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
