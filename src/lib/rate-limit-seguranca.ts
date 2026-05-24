/**
 * Rate limiting aprimorado com scoring de suspeita de segurança.
 * Usuários com comportamento suspeito recebem limites mais restritivos.
 */

// ───────────────────────────────────────────────────────────────
// CONFIGURAÇÕES
// ───────────────────────────────────────────────────────────────

interface RegistroUsuario {
  scoreSuspeita: number;
  ultimaAtividade: number;
  bloqueiosRecentes: number;
  ultimoReset: number;
}

const SCORE_LIMITE_BLOQUEIO = 10.0;
const SCORE_LIMITE_DESAFIO = 5.0;
const SCORE_LIMITE_ATENCAO = 2.0;
const DECAY_POR_HORA = 0.5; // Score reduz 0.5 por hora
const MAX_BLOQUEIOS_ANTES_BAN = 5;

// Armazenamento em memória (em produção, use Redis)
const registros = new Map<string, RegistroUsuario>();

// ───────────────────────────────────────────────────────────────
// FUNÇÕES
// ───────────────────────────────────────────────────────────────

function getRegistro(userId: string): RegistroUsuario {
  const agora = Date.now();
  const existente = registros.get(userId);

  if (!existente) {
    return {
      scoreSuspeita: 0,
      ultimaAtividade: agora,
      bloqueiosRecentes: 0,
      ultimoReset: agora,
    };
  }

  // Aplica decay do score
  const horasDesdeReset = (agora - existente.ultimoReset) / (1000 * 60 * 60);
  const scoreDecayed = Math.max(0, existente.scoreSuspeita - (horasDesdeReset * DECAY_POR_HORA));

  return {
    ...existente,
    scoreSuspeita: scoreDecayed,
    ultimoReset: agora,
  };
}

function salvarRegistro(userId: string, registro: RegistroUsuario): void {
  registros.set(userId, registro);
}

/**
 * Verifica se usuário deve ser desafiado, bloqueado ou permitido
 * baseado no histórico de suspeita.
 */
export function verificarSuspeita(userId: string, scoreAtual: number): {
  acao: "PERMITIR" | "DESAFIO" | "BLOQUEAR_TEMP" | "BLOQUEAR_PERM";
  scoreTotal: number;
  mensagem?: string;
  tempoBloqueio?: number; // minutos
} {
  const registro = getRegistro(userId);
  const agora = Date.now();

  // Adiciona score atual
  registro.scoreSuspeita += scoreAtual;
  registro.ultimaAtividade = agora;

  // Incrementa contador de bloqueios se score for alto
  if (scoreAtual >= 3.0) {
    registro.bloqueiosRecentes += 1;
  }

  salvarRegistro(userId, registro);

  const scoreTotal = registro.scoreSuspeita;

  // ── Determina ação ──
  if (registro.bloqueiosRecentes >= MAX_BLOQUEIOS_ANTES_BAN) {
    return {
      acao: "BLOQUEAR_PERM",
      scoreTotal,
      mensagem: "Conta temporariamente suspensa por padrão de comportamento suspeito. Entre em contato com o suporte.",
    };
  }

  if (scoreTotal >= SCORE_LIMITE_BLOQUEIO) {
    const tempoBloqueio = Math.min(60, Math.round(scoreTotal * 2)); // até 60 min
    return {
      acao: "BLOQUEAR_TEMP",
      scoreTotal,
      mensagem: `Atividade suspeita detectada. Aguarde ${tempoBloqueio} minutos antes de continuar.`,
      tempoBloqueio,
    };
  }

  if (scoreTotal >= SCORE_LIMITE_DESAFIO) {
    return {
      acao: "DESAFIO",
      scoreTotal,
      mensagem: "Verificação de segurança necessária. Responda: qual é 2 + 3?",
    };
  }

  if (scoreTotal >= SCORE_LIMITE_ATENCAO) {
    return {
      acao: "PERMITIR",
      scoreTotal,
      mensagem: undefined, // Silencioso — só loga
    };
  }

  return {
    acao: "PERMITIR",
    scoreTotal,
  };
}

/**
 * Registra uma tentativa de injection bloqueada para tracking.
 */
export function registrarTentativaInjection(userId: string, score: number, motivo: string): void {
  const registro = getRegistro(userId);
  registro.scoreSuspeita += score;
  registro.bloqueiosRecentes += 1;
  registro.ultimaAtividade = Date.now();
  salvarRegistro(userId, registro);

  console.error(`[SEGURANÇA] Tentativa injection — User: ${userId}, Score: ${score}, Motivo: ${motivo}`);
}

/**
 * Limpa score de suspeita (após verificação bem-sucedida, por exemplo).
 */
export function limparSuspeita(userId: string): void {
  const registro = getRegistro(userId);
  registro.scoreSuspeita = Math.max(0, registro.scoreSuspeita - 3.0);
  salvarRegistro(userId, registro);
}

/**
 * Retorna estatísticas de segurança (para dashboard admin).
 */
export function getEstatisticasSeguranca(): {
  totalMonitorados: number;
  usuariosBloqueados: number;
  usuariosEmDesafio: number;
  scoreMedio: number;
} {
  let total = 0;
  let bloqueados = 0;
  let emDesafio = 0;
  let scoreSum = 0;

  for (const [_, reg] of registros) {
    total++;
    scoreSum += reg.scoreSuspeita;
    if (reg.scoreSuspeita >= SCORE_LIMITE_BLOQUEIO) bloqueados++;
    else if (reg.scoreSuspeita >= SCORE_LIMITE_DESAFIO) emDesafio++;
  }

  return {
    totalMonitorados: total,
    usuariosBloqueados: bloqueados,
    usuariosEmDesafio: emDesafio,
    scoreMedio: total > 0 ? scoreSum / total : 0,
  };
}