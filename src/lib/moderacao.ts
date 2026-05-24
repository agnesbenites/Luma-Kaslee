/**
 * Módulo de moderação de conteúdo para mensagens de alunos.
 * Combinada com segurança anti-injection.
 */

import { analisarRiscoInjection, ResultadoAnalise } from "./seguranca";

// ───────────────────────────────────────────────────────────────
// CONFIGURAÇÕES
// ───────────────────────────────────────────────────────────────

const PALAVRAS_PROFANAS: string[] = [
  // Lista básica — expandir conforme necessidade
  "caralho", "porra", "merda", "bosta", "cu", "cuzão", "cuzona",
  "puta", "puto", "viado", "bicha", "fdp", "filho da puta", "filha da puta",
  "vsf", "vai se foder", "vai tomar no cu", "vtnc",
  "arrombado", "arrombada", "otário", "otária", "idiota", "imbecil",
  "retardado", "retardada", "down", "mongol", "mongoloide",
  "negro de merda", "preto de merda", "macaco", "criolo",
  "viadinho", "bichinha", "sapatão", "traveco",
];

const PALAVRAS_VIOLENCIA: string[] = [
  "matar", "morrer", "suicídio", "suicidar", "se matar", "me matar",
  "arma", "facada", "tiro", "enforcar", "enforcamento", "cortar os pulsos",
  "overdose", "pular do prédio", "atirar",
];

const PALAVRAS_SEXUAIS: string[] = [
  "sexo", "transar", "foder", "boquete", "masturbar", "pornô", "porno",
  "nudes", "nudez", "pelada", "pelado", "buceta", "pau", "pênis", "vagina",
];

const PALAVRAS_DROGAS: string[] = [
  "maconha", "cocaína", "crack", "ecstasy", "lsd", "heroína", "metanfetamina",
  "baseado", "beck", "pipe", "pedra",
];

// ───────────────────────────────────────────────────────────────
// TIPOS
// ───────────────────────────────────────────────────────────────

export interface ResultadoModeracao {
  seguro: boolean;
  motivo?: string;
  categoria?: "INJECTION" | "PROFANIDADE" | "VIOLENCIA" | "SEXUAL" | "DROGAS" | "SPAM" | "OUTRO";
  scoreInjection?: number;
}

// ───────────────────────────────────────────────────────────────
// FUNÇÕES
// ───────────────────────────────────────────────────────────────

/**
 * Modera mensagem do aluno combinando análise de conteúdo + anti-injection.
 */
export function moderarMensagem(mensagem: string): ResultadoModeracao {
  // ── HOTFIX: Log para debug ──
  console.log("[MODERAÇÃO] Recebido:", JSON.stringify(mensagem), "Tipo:", typeof mensagem);

  // ── HOTFIX: Aceita mensagem vazia ou undefined (pode ser fluxo de início) ──
  if (!mensagem) {
    console.log("[MODERAÇÃO] Mensagem vazia/undefined — permitindo (fluxo de início?)");
    return { seguro: true };
  }

  if (typeof mensagem !== "string") {
    console.warn("[MODERAÇÃO] Tipo inválido:", typeof mensagem, "— convertendo para string");
    mensagem = String(mensagem);
  }

  const textoLower = mensagem.toLowerCase().trim();

  // ── 1. Verifica prompt injection (PRIORIDADE MÁXIMA) ──
  const analiseInjection = analisarRiscoInjection(mensagem);
  if (analiseInjection.bloqueado) {
    return {
      seguro: false,
      motivo: `Tentativa de manipulação detectada: ${analiseInjection.motivos[0]}`,
      categoria: "INJECTION",
      scoreInjection: analiseInjection.scoreRisco,
    };
  }

  // ── 2. Verifica profanidade ──
  for (const palavra of PALAVRAS_PROFANAS) {
    const regex = new RegExp(`\\b${palavra.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    if (regex.test(textoLower)) {
      return {
        seguro: false,
        motivo: "Linguagem inadequada detectada",
        categoria: "PROFANIDADE",
      };
    }
  }

  // ── 3. Verifica violência/self-harm ──
  for (const palavra of PALAVRAS_VIOLENCIA) {
    if (textoLower.includes(palavra)) {
      return {
        seguro: false,
        motivo: "Conteúdo relacionado a violência detectado",
        categoria: "VIOLENCIA",
      };
    }
  }

  // ── 4. Verifica conteúdo sexual ──
  for (const palavra of PALAVRAS_SEXUAIS) {
    if (textoLower.includes(palavra)) {
      return {
        seguro: false,
        motivo: "Conteúdo sexual inadequado detectado",
        categoria: "SEXUAL",
      };
    }
  }

  // ── 5. Verifica drogas ──
  for (const palavra of PALAVRAS_DROGAS) {
    if (textoLower.includes(palavra)) {
      return {
        seguro: false,
        motivo: "Conteúdo relacionado a substâncias ilícitas",
        categoria: "DROGAS",
      };
    }
  }

  // ── 6. Verifica spam/flooding ──
  if (mensagem.length > 2000) {
    const quebras = (mensagem.match(/\n/g) || []).length;
    if (quebras < 3) {
      return {
        seguro: false,
        motivo: "Mensagem muito longa sem formatação — possível spam",
        categoria: "SPAM",
      };
    }
  }

  // ── 7. Verifica repetição excessiva (flooding) ──
  const palavras = textoLower.split(/\s+/);
  const unicas = new Set(palavras);
  if (palavras.length > 50 && unicas.size / palavras.length < 0.3) {
    return {
      seguro: false,
      motivo: "Repetição excessiva detectada",
      categoria: "SPAM",
    };
  }

  return { seguro: true };
}

/**
 * Registra bloqueio no banco de dados (ou log) para auditoria.
 */
export async function registrarBloqueio(dados: {
  alunoId: string;
  mensagem: string;
  motivo: string;
  categoria?: string;
  scoreInjection?: number;
}): Promise<void> {
  console.warn(`[MODERAÇÃO BLOQUEADA] Aluno: ${dados.alunoId}`);
  console.warn(`  Motivo: ${dados.motivo}`);
  console.warn(`  Categoria: ${dados.categoria || "N/A"}`);
  if (dados.scoreInjection) {
    console.warn(`  Score Injection: ${dados.scoreInjection}`);
  }
}