import { ExternalLink, Send, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { askAxiomAboutPart, getInstantAxiomSummary } from '../axiom/axiomClient';
import { DIAGNOSTIC_SCENARIOS } from '../data/diagnostics';
import { useAerionStore } from '../store/useAerionStore';
import type { EngineComponentSpec } from '../types/engine';

interface Message {
  role: 'user' | 'axiom';
  text: string;
  source?: 'axiom-core' | 'local-engine';
}

const QUICK_PROMPTS = [
  'Yeh part kya hai?',
  'Kaise kaam karta hai?',
  'Material & Temp limit?',
  'Agar yeh fail ho jaye?',
];

export function AxiomPartPanel({ spec }: { spec: EngineComponentSpec | null }) {
  const throttle = useAerionStore((s) => s.throttle);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const activeFaultId = useAerionStore((s) => s.activeFaultId);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);

  const activeFaultTitle = activeFaultId
    ? DIAGNOSTIC_SCENARIOS.find((d) => d.id === activeFaultId)?.title ?? null
    : null;

  const isEmbedded = typeof window !== 'undefined' && window.parent !== window;

  // Auto-brief immediately whenever user selects a new 3D engine component!
  useEffect(() => {
    if (!spec) {
      setMessages([
        {
          role: 'axiom',
          text: 'Main **AXIOM** hoon. 3D engine par kisi bhi part ko select karo — main turant explain karunga wo kya hai, kaise kaam karta hai, aur live telemetry ke saath uska role.',
          source: 'local-engine',
        },
      ]);
      return;
    }
    const instant = getInstantAxiomSummary(spec, {
      part: spec,
      throttle,
      bpr: bypassRatio,
      thrustReverser,
      activeFaultTitle,
    });
    setMessages([{ role: 'axiom', text: instant, source: 'local-engine' }]);
    // Intentionally reset conversation only when selected component changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec?.id]);

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setInput('');
    setMessages((prev) => [...prev.slice(-4), { role: 'user', text: trimmed }]);
    setLoading(true);
    const ans = await askAxiomAboutPart(trimmed, {
      part: spec,
      throttle,
      bpr: bypassRatio,
      thrustReverser,
      activeFaultTitle,
    });
    setMessages((prev) => [
      ...prev.slice(-5),
      { role: 'axiom', text: ans.text, source: ans.source },
    ]);
    setLoading(false);
  };

  const openInNexoraAxiom = () => {
    if (!isEmbedded || !spec) return;
    window.parent.postMessage(
      {
        source: 'aerion-lab',
        type: 'open-axiom',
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
        },
      },
      '*',
    );
  };

  return (
    <div className="rounded-lg border border-[#00D5FF]/35 bg-[#0A131D] p-2.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#00D5FF]" />
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#00D5FF]">
            AXIOM AI · {spec ? spec.code : 'READY'}
          </span>
        </div>
        {isEmbedded && spec && (
          <button
            type="button"
            onClick={openInNexoraAxiom}
            className="inline-flex items-center gap-1 rounded border border-[#00D5FF]/40 px-1.5 py-0.5 font-mono-tech text-[8.5px] text-[#00D5FF] hover:bg-[#00D5FF]/15"
          >
            <span>NEXORA AXIOM</span>
            <ExternalLink className="h-2.5 w-2.5" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="max-h-44 space-y-1.5 overflow-y-auto pr-0.5 text-[11px] leading-relaxed">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`whitespace-pre-line rounded-md px-2 py-1.5 ${
              m.role === 'user'
                ? 'ml-4 bg-[#162330] text-[#E8F0F6]'
                : 'border border-[#8193A5]/18 bg-[#101923] text-[#E8F0F6]/90'
            }`}
          >
            {renderSimpleBold(m.text)}
          </div>
        ))}
        {loading && (
          <div className="rounded-md border border-[#00D5FF]/20 bg-[#101923] px-2 py-1.5 font-mono-tech text-[10px] text-[#00D5FF]">
            AXIOM analyzing {spec?.code ?? 'engine'}...
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="mt-2 flex flex-wrap gap-1">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => void sendQuestion(qp)}
            disabled={loading}
            className="rounded border border-[#8193A5]/25 bg-[#101923] px-1.5 py-0.5 text-[9.5px] text-[#8193A5] transition hover:border-[#00D5FF]/50 hover:text-[#E8F0F6] disabled:opacity-40"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Ask input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
        className="mt-2 flex items-center gap-1"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={spec ? `${spec.code} ke baare mein pucho...` : 'Engine ke baare mein pucho...'}
          className="min-w-0 flex-1 rounded border border-[#8193A5]/25 bg-[#080D13] px-2 py-1 text-[11px] text-[#E8F0F6] placeholder:text-[#8193A5]/70 focus:border-[#00D5FF] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Ask AXIOM"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#00D5FF] text-[#080D13] transition hover:bg-[#3CE0FF] disabled:opacity-40"
        >
          <Send className="h-3 w-3" />
        </button>
      </form>
    </div>
  );
}

/** Tiny safe renderer for **bold** and `code` spans without dangerouslySetInnerHTML */
function renderSimpleBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, idx) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#E8F0F6]">
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (p.startsWith('`') && p.endsWith('`')) {
      return (
        <code key={idx} className="rounded bg-[#080D13] px-1 font-mono-tech text-[9.5px] text-[#00D5FF]">
          {p.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{p}</span>;
  });
}
