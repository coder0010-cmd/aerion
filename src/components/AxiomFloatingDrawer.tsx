import { ExternalLink, Send, Sparkles, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { askAxiomAboutPart, getInstantAxiomSummary } from '../axiom/axiomClient';
import { COMPONENT_MAP } from '../data/components';
import { DIAGNOSTIC_SCENARIOS } from '../data/diagnostics';
import { computeTelemetry } from '../scene/engineConfig';
import { useAerionStore } from '../store/useAerionStore';

interface ChatMessage {
  role: 'user' | 'axiom';
  text: string;
}

const GENERAL_PROMPTS = [
  'Turbofan kaise kaam karta hai?',
  'Bypass ratio (BPR) kya hai?',
  'N1 vs N2 shafts?',
  'Brayton cycle explain karo',
];

const PART_PROMPTS = [
  'Yeh part kya hai?',
  'Kaise kaam karta hai?',
  'Material & Temp limit?',
  'Agar yeh fail ho jaye?',
];

export function AxiomFloatingDrawer() {
  const axiomOpen = useAerionStore((s) => s.axiomOpen);
  const toggleAxiom = useAerionStore((s) => s.toggleAxiom);
  const setAxiomOpen = useAerionStore((s) => s.setAxiomOpen);
  const selectedId = useAerionStore((s) => s.selectedId);
  const throttle = useAerionStore((s) => s.throttle);
  const bypassRatio = useAerionStore((s) => s.bypassRatio);
  const thrustReverser = useAerionStore((s) => s.thrustReverser);
  const activeFaultId = useAerionStore((s) => s.activeFaultId);

  const spec = selectedId ? COMPONENT_MAP.get(selectedId) ?? null : null;
  const activeFaultTitle = activeFaultId
    ? DIAGNOSTIC_SCENARIOS.find((d) => d.id === activeFaultId)?.title ?? null
    : null;
  const tel = computeTelemetry(throttle, bypassRatio, thrustReverser);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'axiom',
      text: 'Hey! Main **AXIOM** hoon — **PROJECT AERION** ka AI guide.\n\nMujhse **koi bhi sawaal** puch sakte ho — turbofan physics, bypass ratio, N1/N2, Brayton cycle, materials — ya 3D engine par kisi bhi part ko tap karke pucho wo kya hai!',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastBriefedRef = useRef<string | null>(null);
  const isEmbedded = typeof window !== 'undefined' && window.parent !== window;

  // Whenever a user selects a new part while AXIOM is open, auto-post a crisp briefing!
  useEffect(() => {
    if (!axiomOpen || !spec || lastBriefedRef.current === spec.id) return;
    lastBriefedRef.current = spec.id;
    const brief = getInstantAxiomSummary(spec, {
      part: spec,
      throttle,
      bpr: bypassRatio,
      thrustReverser,
      activeFaultTitle,
    });
    setMessages((prev) => [...prev.slice(-12), { role: 'axiom', text: brief }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [axiomOpen, spec?.id]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, axiomOpen]);

  const sendQuestion = async (raw: string) => {
    const q = raw.trim();
    if (!q || loading) return;
    setInput('');
    setMessages((prev) => [...prev.slice(-14), { role: 'user', text: q }]);
    setLoading(true);
    const ans = await askAxiomAboutPart(q, {
      part: spec,
      throttle,
      bpr: bypassRatio,
      thrustReverser,
      activeFaultTitle,
    });
    setMessages((prev) => [...prev.slice(-15), { role: 'axiom', text: ans.text }]);
    setLoading(false);
  };

  const clearChat = () => {
    lastBriefedRef.current = null;
    setMessages([
      {
        role: 'axiom',
        text: 'Chat clear! Ab **koi bhi question** pucho — engine ke baare mein ya kisi bhi 3D component ke baare mein.',
      },
    ]);
  };

  const openInNexoraAxiom = () => {
    if (!isEmbedded) return;
    window.parent.postMessage(
      {
        source: 'aerion-lab',
        type: 'open-axiom',
        payload: spec
          ? {
              id: spec.id,
              code: spec.code,
              name: spec.name,
              category: spec.category,
              station: spec.station,
              summary: `${spec.primaryFunction} ${spec.workingPrinciple}`,
              material: spec.material.name,
              tempLimitK: spec.material.tempLimitK,
              spool: spec.spool ?? 'static',
            }
          : {
              id: 'aerion-engine',
              code: 'AERION',
              name: 'PROJECT AERION Turbofan',
              category: 'High-Bypass Propulsion Lab',
              station: 'ST 0 → 19',
              summary: `Interactive two-spool turbofan at ${Math.round(throttle * 100)}% throttle (BPR ${bypassRatio}:1, N1 ${tel.n1.toFixed(0)}%, N2 ${tel.n2.toFixed(0)}%).`,
              material: 'CFRP / Ti-6Al-4V / Inconel / Single-Crystal Ni',
              tempLimitK: 1850,
              spool: 'lp/hp',
            },
      },
      '*',
    );
  };

  const prompts = spec ? PART_PROMPTS : GENERAL_PROMPTS;

  return (
    <>
      {/* ALWAYS-VISIBLE Floating AXIOM AI Button (works on EVERY tab, mobile & laptop!) */}
      {!axiomOpen && (
        <button
          type="button"
          onClick={toggleAxiom}
          aria-label="Open AXIOM AI Assistant"
          className="fixed right-4 bottom-20 z-50 inline-flex items-center gap-2 rounded-full border border-[#00D5FF]/70 bg-[#0A1826]/95 px-4 py-2.5 text-xs font-semibold tracking-wider text-[#E8F0F6] shadow-[0_12px_34px_-6px_rgba(0,213,255,0.45)] transition hover:scale-[1.03] hover:bg-[#10263A] active:scale-[0.98] sm:bottom-16"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00D5FF] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00D5FF]" />
          </span>
          <Sparkles className="h-3.5 w-3.5 text-[#00D5FF]" />
          <span className="font-mono-tech">AXIOM AI</span>
        </button>
      )}

      {/* Floating AXIOM AI Chat Drawer (Mobile Bottom Sheet / Desktop Right Drawer) */}
      {axiomOpen && (
        <div
          role="dialog"
          aria-label="AXIOM AI Assistant"
          className="fixed inset-x-2 bottom-2 z-[60] flex max-h-[76vh] flex-col overflow-hidden rounded-2xl border border-[#00D5FF]/50 bg-[#0B141F]/98 shadow-[0_24px_80px_-16px_rgba(0,0,0,0.92)] sm:inset-x-auto sm:right-4 sm:bottom-16 sm:h-[520px] sm:max-h-[calc(100vh-110px)] sm:w-[370px]"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#8193A5]/20 bg-[#101923] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#00D5FF]/45 bg-[#00D5FF]/15">
                <Sparkles className="h-3.5 w-3.5 text-[#00D5FF]" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="font-display text-xs font-bold tracking-[0.14em] text-[#E8F0F6]">
                  AXIOM AI
                </div>
                <div className="truncate font-mono-tech text-[9px] text-[#00D5FF]">
                  {spec ? `CONTEXT: ${spec.code} · ${spec.name}` : `LIVE · ${Math.round(throttle * 100)}% · N1 ${tel.n1.toFixed(0)}%`}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {isEmbedded && (
                <button
                  type="button"
                  onClick={openInNexoraAxiom}
                  title="Open in NEXORA global AXIOM console"
                  className="inline-flex items-center gap-1 rounded border border-[#00D5FF]/40 px-1.5 py-1 font-mono-tech text-[8.5px] text-[#00D5FF] hover:bg-[#00D5FF]/15"
                >
                  <span>NEXORA</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </button>
              )}
              <button
                type="button"
                onClick={clearChat}
                title="Clear chat"
                className="rounded p-1.5 text-[#8193A5] hover:bg-[#162330] hover:text-[#E8F0F6]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setAxiomOpen(false)}
                aria-label="Close AXIOM AI"
                className="rounded p-1.5 text-[#8193A5] hover:bg-[#162330] hover:text-[#E8F0F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs leading-relaxed"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`whitespace-pre-line rounded-xl px-3 py-2 ${
                  m.role === 'user'
                    ? 'ml-8 bg-[#00D5FF]/20 text-[#E8F0F6] ring-1 ring-[#00D5FF]/35'
                    : 'mr-3 border border-[#8193A5]/20 bg-[#101923] text-[#E8F0F6]/92'
                }`}
              >
                {renderFormattedText(m.text)}
              </div>
            ))}
            {loading && (
              <div className="mr-12 rounded-xl border border-[#00D5FF]/25 bg-[#101923] px-3 py-2 font-mono-tech text-[10.5px] text-[#00D5FF]">
                AXIOM soch raha hai...
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex shrink-0 flex-wrap gap-1 border-t border-[#8193A5]/15 bg-[#0C141D] px-3 py-2">
            {prompts.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => void sendQuestion(qp)}
                disabled={loading}
                className="rounded-full border border-[#8193A5]/30 bg-[#101923] px-2.5 py-1 text-[10px] text-[#8193A5] transition hover:border-[#00D5FF]/60 hover:text-[#E8F0F6] disabled:opacity-40"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="flex shrink-0 items-center gap-2 border-t border-[#8193A5]/20 bg-[#101923] p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                spec
                  ? `${spec.code} ya engine ke baare mein pucho...`
                  : 'Apna koi bhi question pucho...'
              }
              className="min-w-0 flex-1 rounded-lg border border-[#8193A5]/30 bg-[#080D13] px-3 py-2 text-xs text-[#E8F0F6] placeholder:text-[#8193A5]/75 focus:border-[#00D5FF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question to AXIOM"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00D5FF] text-[#080D13] transition hover:bg-[#3CE0FF] disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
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
        <code key={idx} className="rounded bg-[#080D13] px-1 font-mono-tech text-[10px] text-[#00D5FF]">
          {p.slice(1, -1)}
        </code>
      );
    }
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2) {
      return (
        <em key={idx} className="text-[#8193A5]">
          {p.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{p}</span>;
  });
}
