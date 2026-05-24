/**
 * Módulo de validação e sanitização de uploads de materiais didáticos.
 * Protege contra upload de arquivos maliciosos (PDF polyglot, DOCX com macros, etc.)
 */

import { readFileSync } from "fs";

// ───────────────────────────────────────────────────────────────
// CONFIGURAÇÕES
// ───────────────────────────────────────────────────────────────

const EXTENSOES_PERMITIDAS = new Set([".pdf", ".docx"]);

const MAGIC_NUMBERS: Record<string, Buffer> = {
  ".pdf": Buffer.from([0x25, 0x50, 0x44, 0x46]), // %PDF
  ".docx": Buffer.from([0x50, 0x4B, 0x03, 0x04]), // PK (ZIP)
};

const MIME_TYPES_ESPERADOS: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
  ],
};

const TAMANHO_MAXIMO = 10 * 1024 * 1024; // 10MB

// Padrões de arquivos suspeitos dentro de ZIP (DOCX)
const ARQUIVOS_SUSPICIOSOS_NO_ZIP = [
  ".exe", ".dll", ".bat", ".sh", ".js", ".vbs", ".ps1",
  ".cmd", ".com", ".scr", ".jar", ".app",
];

// ───────────────────────────────────────────────────────────────
// TIPOS
// ───────────────────────────────────────────────────────────────

export interface ResultadoUpload {
  valido: boolean;
  erro?: string;
  codigoErro?:
    | "EXTENSAO_INVALIDA"
    | "TAMANHO_EXCEDIDO"
    | "MAGIC_INVALIDO"
    | "MIME_INVALIDO"
    | "ESTRUTURA_INVALIDA"
    | "MACRO_DETECTADA"
    | "ARQUIVO_EMBUTIDO_SUSPICIOSO"
    | "PDF_JS_DETECTADO"
    | "ERRO_LEITURA";
  metadados?: {
    paginas?: number;
    titulo?: string;
    autor?: string;
  };
}

// ───────────────────────────────────────────────────────────────
// FUNÇÕES
// ───────────────────────────────────────────────────────────────

/**
 * Valida um arquivo recebido (Buffer) antes de processamento.
 */
export function validarArquivo(
  buffer: Buffer,
  nomeOriginal: string
): ResultadoUpload {
  // ── 1. Valida extensão ──
  const extensao = nomeOriginal.toLowerCase().slice(nomeOriginal.lastIndexOf("."));
  if (!EXTENSOES_PERMITIDAS.has(extensao)) {
    return {
      valido: false,
      erro: `Extensão "${extensao}" não permitida. Apenas PDF e DOCX são aceitos.`,
      codigoErro: "EXTENSAO_INVALIDA",
    };
  }

  // ── 2. Valida tamanho ──
  if (buffer.length > TAMANHO_MAXIMO) {
    return {
      valido: false,
      erro: `Arquivo muito grande (${(buffer.length / 1024 / 1024).toFixed(1)}MB). Máximo: 10MB.`,
      codigoErro: "TAMANHO_EXCEDIDO",
    };
  }

  if (buffer.length === 0) {
    return {
      valido: false,
      erro: "Arquivo vazio.",
      codigoErro: "ERRO_LEITURA",
    };
  }

  // ── 3. Valida magic number (assinatura de arquivo) ──
  const magicEsperado = MAGIC_NUMBERS[extensao];
  if (!buffer.slice(0, magicEsperado.length).equals(magicEsperado)) {
    return {
      valido: false,
      erro: `Assinatura de arquivo inválida. O arquivo não parece ser um ${extensao.toUpperCase()} válido.`,
      codigoErro: "MAGIC_INVALIDO",
    };
  }

  // ── 4. Validação específica por tipo ──
  if (extensao === ".pdf") {
    return validarPDF(buffer);
  }

  if (extensao === ".docx") {
    return validarDOCX(buffer);
  }

  return { valido: true };
}

/**
 * Valida estrutura interna de PDFs.
 */
function validarPDF(buffer: Buffer): ResultadoUpload {
  const conteudo = buffer.toString("utf-8", 0, Math.min(buffer.length, 50000));

  // ── Verifica se é PDF válido (tem objeto raiz) ──
  if (!conteudo.includes("/Type /Catalog") && !conteudo.includes("/Root")) {
    return {
      valido: false,
      erro: "Estrutura PDF inválida — catalogo não encontrado.",
      codigoErro: "ESTRUTURA_INVALIDA",
    };
  }

  // ── Detecta JavaScript embutido (PERIGO!) ──
  const padroesJS = [
    /\/JavaScript\s*/gi,
    /\/JS\s*/gi,
    /app\.alert\s*\(/gi,
    /document\.URL/gi,
    /this\.submitForm/gi,
    /launchURL/gi,
    /util\.printf/gi,
  ];

  for (const padrao of padroesJS) {
    if (padrao.test(conteudo)) {
      return {
        valido: false,
        erro: "PDF contém JavaScript embutido — não permitido por segurança.",
        codigoErro: "PDF_JS_DETECTADO",
      };
    }
  }

  // ── Detecta formulários com ações (podem ter JS) ──
  if (/\/AA\s*<</gi.test(conteudo) || /\/OpenAction\s*<</gi.test(conteudo)) {
    // /AA = Additional Actions, /OpenAction = ação ao abrir
    // Não bloqueia automaticamente, mas marca como suspeito
    // Em produção, pode querer bloquear ou sanitizar
    console.warn("[UPLOAD] PDF com ações adicionais detectado — revisar manualmente");
  }

  // ── Detecta arquivos embutidos ──
  if (/\/EmbeddedFiles\s*/gi.test(conteudo) || /\/Names\s*<</gi.test(conteudo)) {
    console.warn("[UPLOAD] PDF com arquivos embutidos detectado");
  }

  // ── Conta páginas (sanity check) ──
  const matchesPaginas = conteudo.match(/\/Type\s*\/Page\b/g);
  const paginas = matchesPaginas ? matchesPaginas.length : 0;

  if (paginas === 0 && buffer.length > 1000) {
    return {
      valido: false,
      erro: "PDF não contém páginas válidas.",
      codigoErro: "ESTRUTURA_INVALIDA",
    };
  }

  return {
    valido: true,
    metadados: { paginas },
  };
}

/**
 * Valida estrutura interna de DOCX (ZIP com XMLs).
 */
function validarDOCX(buffer: Buffer): ResultadoUpload {
  // DOCX é um ZIP — vamos inspecionar o conteúdo
  // Nota: Em produção, use uma lib como adm-zip ou JSZip
  // Aqui fazemos análise básica via string para não depender de libs externas

  const conteudo = buffer.toString("utf-8", 0, Math.min(buffer.length, 100000));

  // ── Verifica estrutura mínima de DOCX ──
  const partesObrigatorias = [
    "[Content_Types].xml",
    "word/document.xml",
  ];

  for (const parte of partesObrigatorias) {
    if (!conteudo.includes(parte)) {
      return {
        valido: false,
        erro: `Estrutura DOCX inválida — "${parte}" não encontrado.`,
        codigoErro: "ESTRUTURA_INVALIDA",
      };
    }
  }

  // ── Detecta macros (VBA) — DOCX puro NÃO deve ter ──
  const indicadoresMacro = [
    "word/vbaProject.bin",
    "word/vbaData.xml",
    "word/macros.xml",
    "_rels/vbaProject.bin.rels",
  ];

  for (const indicador of indicadoresMacro) {
    if (conteudo.includes(indicador)) {
      return {
        valido: false,
        erro: "Documento contém macros (VBA) — não permitido. Use DOCX sem macros.",
        codigoErro: "MACRO_DETECTADA",
      };
    }
  }

  // ── Detecta arquivos suspeitos embutidos no ZIP ──
  for (const extSuspeita of ARQUIVOS_SUSPICIOSOS_NO_ZIP) {
    // Procura por nomes de arquivo com extensão suspeita dentro do ZIP
    const regex = new RegExp(`[^\\s]{1,100}\${extSuspeita}[^\\w]`, "gi");
    if (regex.test(conteudo)) {
      return {
        valido: false,
        erro: `Arquivo suspeito detectado dentro do documento: ${extSuspeita}`,
        codigoErro: "ARQUIVO_EMBUTIDO_SUSPICIOSO",
      };
    }
  }

  // ── Detecta links externos (possível exfiltração) ──
  if (conteudo.includes('TargetMode="External"')) {
    console.warn("[UPLOAD] DOCX com links externos detectado — revisar");
  }

  return { valido: true };
}

/**
 * Gera nome de arquivo seguro (UUID) para armazenamento.
 * NUNCA use o nome original do usuário.
 */
export function gerarNomeSeguro(extensao: string): string {
  const crypto = require("crypto");
  const uuid = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex");
  return `${uuid}${extensao}`;
}

/**
 * Extrai texto de PDF usando heurística básica.
 * Em produção, substituir por pdf-parse ou similar.
 */
export function extrairTextoPDF(buffer: Buffer): string {
  // Heurística simples: extrai strings legíveis entre parênteses
  // (formato de texto em PDF)
  const conteudo = buffer.toString("utf-8");

  // Padrão comum em PDFs: (texto) Tj ou [(texto)] TJ
  const textos: string[] = [];
  const regex = /\(([^()]{1,500})\)\s*(Tj|TJ)/g;
  let match;

  while ((match = regex.exec(conteudo)) !== null) {
    // Decoda escapes comuns de PDF
    let texto = match[1]
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\(/g, "(")
      .replace(/\\)/g, ")")
      .replace(/\\\\/g, "\\");

    if (texto.trim().length > 2) {
      textos.push(texto);
    }
  }

  return textos.join("\n").substring(0, 3000);
}

/**
 * Extrai texto de DOCX via strings do ZIP.
 * Em produção, substituir por docx-parser ou similar.
 */
export function extrairTextoDOCX(buffer: Buffer): string {
  const conteudo = buffer.toString("utf-8");

  // Procura por tags <w:t> (texto no Word)
  const textos: string[] = [];
  const regex = /<w:t[^>]*>([^<]{1,500})<\/w:t>/g;
  let match;

  while ((match = regex.exec(conteudo)) !== null) {
    if (match[1].trim().length > 0) {
      textos.push(match[1]);
    }
  }

  return textos.join(" ").substring(0, 3000);
}