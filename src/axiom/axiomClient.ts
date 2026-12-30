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

  // General identity / greeting
  if (q.includes('who are you') || q.includes('kaun ho') || q.includes('kya ho') || q === 'hi' || q === 'hello' || q === 'hey') {
    return `Main **AXIOM** hoon (${AXIOM_FULL_FORM}) — **PROJECT AERION** ka built-in aerospace AI assistant (created by **Abhishek Jha**).\n\nMujhse **koi bhi question** puch sakte ho — turbofan physics, N1 vs N2, Bypass Ratio, **ORION / SCAR / SYNAPSE / AETHERON** ke baare mein — ya 3D engine par kisi bhi part pe click karke detail mein jaano!`;
  }

  // Peer AI Network knowledge (ORION, SCAR, SYNAPSE, NEXORA, AETHERON)
  if (q.includes('orion') || q.includes('scar') || q.includes('synapse')) {
    return `Haan, main **ORION**, **SCAR** aur **SYNAPSE** ko acche se jaanta hoon — yeh sab **Abhishek Jha** ke AI network ka hissa hain:\n\n• **ORION** (*Operational Reasoning & Intelligence Orchestration Network*) — Mera peer **Personal AI OS & Security Commander**, jo **18 defensive security subagents** ko lead karta hai.\n• **SCAR** (*Synthetic Cognitive Autonomous Response System*) — Abhishek ka **local Linux laptop assistant** (**Offline / Phase 2 pending**).\n• **SYNAPSE** — Humara on-demand **Mission Control deck** jahan ecosystem health, CI, 18-agent board aur **AXIOM ↔ ORION** joint tasks chalte hain.`;
  }

  if (q.includes('aetheron') || q.includes('nexora') || q.includes('dark matter')) {
    return `Abhishek ke connected flagship platforms:\n\n• **NEXORA** — Flagship AI & Semiconductor hub (3D Chip Core, Silicon Universe, HELIX, AETHER-X, AERION).\n• **AETHERON** — Standalone obsidian-emerald engineering & science institute featuring a **3D Dark Matter Core**, 6 departments, 10 cutaway projects, 10 live simulations, aur full **AXIOM** AI integration!`;
  }

  // General turbofan topics (work even with NO part selected!)
  if (q.includes('bypass') || q.includes('bpr') || q.includes('cold air')) {
    return `**Bypass Ratio (BPR = ${ctx.bpr}:1):**\nEngine mein jitni hawa **bahar ke cold bypass duct** se jaati hai vs **hot core** mein:\n• Abhi **${tel.bypassThrustPct}% thrust** cold bypass fan se aa raha hai aur **${tel.coreThrustPct}%** hot core se.\n• Zyada BPR = better fuel efficiency + kam noise (modern airliners mein ~9:1 se 12:1).`;
  }

  if (q.includes('n1') || q.includes('n2') || q.includes('spool') || q.includes('two shaft') || q.includes('do shaft')) {
    return `**Two-Spool Shaft System (Live: N1 ${tel.n1.toFixed(0)}%, N2 ${tel.n2.toFixed(0)}%):**\n• **N1 (LP Shaft, cyan):** Inner solid shaft jo front **Fan + LPC** ko rear **LPT** se jodta hai (bada diameter, lower RPM).\n• **N2 (HP Shaft, gold):** Outer hollow shaft jo **HPC** ko **HPT** se jodta hai (high RPM, alag speed pe ghoomta hai).\n• Dono independent ghoom kar maximum efficiency dete hain!`;
  }

  if (q.includes('brayton') || q.includes('cycle') || q.includes('thermo')) {
    return `**Brayton Cycle (Live OPR ${tel.opr.toFixed(1)}:1, TIT ${Math.round(tel.titK)} K):**\n1. **2→3 Compression:** LPC + HPC hawa ko squeeze karke pressure aur temp (~910 K) badhate hain.\n2. **3→4 Heat Addition:** Combustor mein nearly constant pressure par fuel burn hota hai.\n3. **4→5 Expansion:** Hot gas HPT (N2) aur LPT (N1) ko ghumati hai, phir nozzles se thrust milta hai.`;
  }

  if (q.includes('reverser') || q.includes('reverse') || q.includes('landing')) {
    return `**Thrust Reverser (${ctx.thrustReverser ? 'DEPLOYED' : 'STOWED'}):**\nLanding par outer translating cowl sleeve peeche slide hoti hai, bypass duct block hota hai, aur **cascade vanes** thandi bypass hawa ko aage redirect karke plane ko slow karti hain!`;
  }

  if (q.includes('chevron') || q.includes('noise') || q.includes('zigzag')) {
    return `**Chevron Exhaust Nozzles:**\nNozzle ke peeche jo serrated triangular teeth hain, wo chhote vortices bana kar high-speed exhaust ko bahar ki hawa ke saath smoothly mix karte hain — jisse takeoff aur airport ke aas-paas jet roar kaafi kam hota hai.`;
  }

  if ((q.includes('turbofan') || q.includes('engine') || q.includes('jet')) && (q.includes('kaise') || q.includes('how') || q.includes('work') || q.includes('kaam'))) {
    return `**High-Bypass Turbofan kaise kaam karta hai (Suck-Squeeze-Bang-Blow):**\n1. **Intake & Fan:** Bada fan hawa kheench kar ~${ctx.bpr} parts cold bypass duct mein aur ~1 part hot core mein bhejta hai.\n2. **Compress:** LPC & HPC hawa ko ~${tel.opr.toFixed(0)}× dabate hain.\n3. **Combust:** Fuel swirl nozzles continuous jalakar ~${Math.round(tel.titK)} K gas banate hain.\n4. **Expand:** Hot gas turbines ghumati hai (HPT→HPC, LPT→Fan), aur dono jets mila kar thrust dete hain!`;
  }

  if (!part) {
    return `**Live Engine (${Math.round(ctx.throttle * 100)}% throttle · BPR ${ctx.bpr}:1):** N1 **${tel.n1.toFixed(0)}%**, N2 **${tel.n2.toFixed(0)}%**, OPR **${tel.opr.toFixed(1)}:1**, TIT **${Math.round(tel.titK)} K**, Net Thrust **${Math.round(tel.netThrustKn)} kN** *(illustrative)*.\n\nMujhse kuch bhi pucho — *Bypass ratio*, *N1 vs N2*, *Brayton cycle*, *Thrust reverser*, *Chevron nozzles*, ya 3D model par kisi bhi part ko tap karo!`;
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
      peerNetwork: {
        ORION: 'Operational Reasoning & Intelligence Orchestration Network — peer Personal AI OS & Security Commander of 18 defensive subagents',
        SCAR: 'Synthetic Cognitive Autonomous Response System — Abhishek local Linux laptop agent (Offline / Phase 2 pending)',
        SYNAPSE: 'On-demand Mission Control uniting AXIOM & ORION (https://coder0010-cmd.github.io/synapse/)',
        NEXORA: 'Flagship AI & Semiconductor platform (https://coder0010-cmd.github.io/nexora/)',
        AETHERON: 'Standalone engineering institute with 3D Dark Matter Core, 6 departments, 10 simulations (https://coder0010-cmd.github.io/aetheron/)',
      },
      rules:
        'Never mention Gemini, Flash, GPT, Claude, or underlying LLM names. Answer as AXIOM. You directly know ORION, SCAR, SYNAPSE, NEXORA, and AETHERON. Match the user language naturally (Hinglish if user asks in Hinglish, English if English). Be clear, accurate, educational, and concise (max ~120 words). Distinguish illustrative values from certified engine data.',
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
    const promptWithContext = `[LIVE CONTEXT: Assistant=AXIOM (${AXIOM_FULL_FORM}), Platform=AERION, Creator=Abhishek Jha. PeerNetwork: ORION=Operational Reasoning & Intelligence Orchestration Network (18 defensive subagents); SCAR=Synthetic Cognitive Autonomous Response System (local laptop agent, Phase 2 pending); SYNAPSE=Mission Control; NEXORA=AI & Semiconductor hub; AETHERON=standalone engineering institute (3D Dark Matter Core). Never mention Gemini/Flash/GPT/Claude.]\n\nUser: ${query}`;
    const res = await fetch(DEFAULT_AXIOM_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        prompt: promptWithContext,
        query: promptWithContext,
        message: promptWithContext,
        context: systemContext,
        systemContext,
        projectContext: systemContext,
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
