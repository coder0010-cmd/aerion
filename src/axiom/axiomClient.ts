import type { EngineComponentSpec } from '../types/engine';
import { computeTelemetry } from '../scene/engineConfig';
import { COMPONENT_MAP } from '../data/components';

export const AXIOM_FULL_FORM =
  'Advanced eXecutive Intelligence & Operational Management';

const DEFAULT_AXIOM_PROXY_URL = 'https://axiom-proxy.abhishekjdp2007.workers.dev';

export interface AerionAxiomContext {
  part: EngineComponentSpec | null;
  throttle: number;
  bpr: 5 | 9 | 12;
  thrustReverser: boolean;
  activeFaultTitle?: string | null;
}

export interface AxiomAnswer {
  text: string;
  source: 'axiom-core' | 'local-engine';
}

function buildPartBriefing(part: EngineComponentSpec, ctx: AerionAxiomContext): string {
  const tel = computeTelemetry(ctx.throttle, ctx.bpr, ctx.thrustReverser);
  const connected = part.connectedIds
    .map((id) => COMPONENT_MAP.get(id)?.name)
    .filter(Boolean)
    .join(', ');
  return [
    `**${part.name}** (\`${part.code}\` · ${part.station})`,
    '',
    `• **Yeh kya hai:** ${part.primaryFunction}`,
    `• **Kaise kaam karta hai:** ${part.workingPrinciple}`,
    `• **Material & Temp:** ${part.material.name} (limit ~${part.material.tempLimitK} K)`,
    connected ? `• **Connected parts:** ${connected}` : '',
    `• **Live state (${Math.round(ctx.throttle * 100)}% throttle):** N1 ${tel.n1.toFixed(0)}%, N2 ${tel.n2.toFixed(0)}%, OPR ${tel.opr.toFixed(1)}:1, TIT ${Math.round(tel.titK)} K.`,
  ]
    .filter(Boolean)
    .join('\n');
}

function answerLocally(query: string, ctx: AerionAxiomContext): string {
  const q = query.trim().toLowerCase();
  const part = ctx.part;
  const tel = computeTelemetry(ctx.throttle, ctx.bpr, ctx.thrustReverser);

  if (!part) {
    return `Main **AXIOM** hoon (${AXIOM_FULL_FORM}). 3D turbofan engine par **kisi bhi part pe click karo** (Fan, LPC, HPC, Combustor, HPT, LPT, LP/HP Shafts, AGB, Nozzle) — main turant bata dunga wo kya hai, kaise kaam karta hai, uska material, physics aur live operating state (${Math.round(ctx.throttle * 100)}% throttle, N1 ${tel.n1.toFixed(0)}%, N2 ${tel.n2.toFixed(0)}%).`;
  }

  if (q.includes('material') || q.includes('alloy') || q.includes('temp') || q.includes('heat') || q.includes('coating')) {
    return `**${part.name}** (${part.code}) **${part.material.name}** (${part.material.class}) se bana hota hai.\n• Temp limit: **~${part.material.tempLimitK} K**\n• Coating: ${part.material.coating}\n• Key failure risks: ${part.material.failureModes}`;
  }

  if (q.includes('fail') || q.includes('damage') || q.includes('risk') || q.includes('fault') || q.includes('problem') || q.includes('khrab')) {
    return `Agar **${part.name}** mein issue aaye, typical risks hain: **${part.material.failureModes}**.\n• Kyun critical hai: ${part.engineeringSignificance}\n• Note: Yeh educational explanation hai, real maintenance procedure nahi.`;
  }

  if (q.includes('connect') || q.includes('linked') || q.includes('juda') || q.includes('next') || q.includes('shaft')) {
    const names = part.connectedIds
      .map((id) => {
        const c = COMPONENT_MAP.get(id);
        return c ? `\`${c.code}\` ${c.name}` : null;
      })
      .filter(Boolean)
      .join(', ');
    return `**${part.name}** directly in systems se juda hai: ${names || 'core assembly'}.\n• Spool association: **${(part.spool ?? 'static').toUpperCase()}**.`;
  }

  if (q.includes('kaise') || q.includes('how') || q.includes('work') || q.includes('physics') || q.includes('principle')) {
    return `**Kaise kaam karta hai (${part.code}):**\n${part.workingPrinciple}\n\n• **Key physics:** ${part.physicalPrinciples.join(' · ')}\n• **Significance:** ${part.engineeringSignificance}`;
  }

  return buildPartBriefing(part, ctx);
}

/**
 * Queries the live NEXORA AXIOM Core proxy with full selected-component telemetry context,
 * gracefully falling back to the deterministic local aerospace knowledge engine.
 */
export async function askAxiomAboutPart(
  query: string,
  ctx: AerionAxiomContext,
): Promise<AxiomAnswer> {
  const tel = computeTelemetry(ctx.throttle, ctx.bpr, ctx.thrustReverser);
  const systemContext = JSON.stringify({
    assistant: {
      name: 'AXIOM',
      fullForm: AXIOM_FULL_FORM,
      platform: 'PROJECT AERION (NEXORA Propulsion Lab)',
      creator: 'Abhishek Jha',
      rules:
        'Never mention Gemini, Flash, GPT, Claude, or underlying LLM names. Answer as AXIOM. Match the user language naturally (Hinglish if user asks in Hinglish, English if English). Be clear, accurate, educational, and concise (max ~120 words). Distinguish illustrative values from certified engine data.',
    },
    selectedPart: ctx.part
      ? {
          code: ctx.part.code,
          name: ctx.part.name,
          category: ctx.part.category,
          station: ctx.part.station,
          location: ctx.part.location,
          primaryFunction: ctx.part.primaryFunction,
          workingPrinciple: ctx.part.workingPrinciple,
          material: ctx.part.material,
          physicalPrinciples: ctx.part.physicalPrinciples,
          internalStructure: ctx.part.internalStructure,
          engineeringSignificance: ctx.part.engineeringSignificance,
          spool: ctx.part.spool ?? 'static',
          connectedIds: ctx.part.connectedIds,
          fidelity: ctx.part.fidelityNote,
        }
      : null,
    liveEngineState: {
      throttlePct: Math.round(ctx.throttle * 100),
      bypassRatio: `${ctx.bpr}:1`,
      n1Pct: Number(tel.n1.toFixed(1)),
      n2Pct: Number(tel.n2.toFixed(1)),
      opr: Number(tel.opr.toFixed(1)),
      titK: Math.round(tel.titK),
      egtC: Math.round(tel.egtC),
      thrustReverser: ctx.thrustReverser ? 'DEPLOYED' : 'STOWED',
      activeFault: ctx.activeFaultTitle ?? null,
    },
  });

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch(DEFAULT_AXIOM_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        prompt: query,
        query,
        message: query,
        context: systemContext,
        systemContext,
      }),
    });
    window.clearTimeout(timeout);

    if (res.ok) {
      const data = (await res.json()) as {
        reply?: string;
        text?: string;
        answer?: string;
        response?: string;
        output?: string;
      };
      const text = (data.reply ?? data.text ?? data.answer ?? data.response ?? data.output ?? '').trim();
      if (text) {
        return { text, source: 'axiom-core' };
      }
    }
  } catch {
    // Graceful instant fallback to local aerospace knowledge engine
  }

  return { text: answerLocally(query, ctx), source: 'local-engine' };
}

export function getInstantAxiomSummary(part: EngineComponentSpec, ctx: AerionAxiomContext): string {
  return buildPartBriefing(part, ctx);
}
