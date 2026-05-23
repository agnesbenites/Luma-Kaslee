"use client";

import { useState, useRef, useEffect } from "react";
import { Loader2, Send, Sparkles, RotateCcw } from "lucide-react";

type Mensagem = { papel: "usuario" | "assistente"; texto: string };

const SUGESTOES = [
  "Crie um plano de aula de 50 min sobre frações para o 6º ano",
  "Gere 5 exercícios de inglês nível básico sobre Present Simple",
  "Explique fotossíntese de forma simples para um aluno de 12 anos",
  "Crie uma atividade lúdica de revisão de tabuada",
  "Sugira uma sequência didática de 4 aulas sobre Revolução Industrial",
];

export default function NovaIAPage() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [input, setInput] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const fimRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensagens, carregando]);

  async function enviar(texto?: string) {
    const pergunta = texto || input.trim();
    if (!pergunta || carregando) return;
    setInput("");
    setErro("");

    const novasMensagens: Mensagem[] = [
      ...mensagens,
      { papel: "usuario", texto: pergunta },
    ];
    setMensagens(novasMensagens);
    setCarregando(true);

    try {
      const res = await fetch("/api/nova/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mensagens: novasMensagens.map((m) => ({
            role: m.papel === "usuario" ? "user" : "assistant",
            content: m.texto,
          })),
          contexto: "professor_privado",
        }),
      });

      if (!res.ok) { setErro("Erro ao comunicar com a IA. Tente novamente."); return; }

      const data = await res.json();
      setMensagens((prev) => [...prev, { papel: "assistente", texto: data.resposta || data.content || "" }]);
    } catch {
      setErro("Erro de conexão. Verifique sua internet.");
    } finally {
      setCarregando(false);
    }
  }

  function reiniciar() {
    setMensagens([]);
    setInput("");
    setErro("");
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      {/* Header */}
      <div className="flex justify-between items-end mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#2D1B69] flex items-center gap-2">
            <Sparkles size={22} className="text-[#F5C542]" /> Nova — IA para Professores
          </h2>
          <p className="text-sm text-gray-500">Crie planos de aula, exercícios e materiais com IA.</p>
        </div>
        {mensagens.length > 0 && (
          <button onClick={reiniciar}
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-[#2D1B69] hover:bg-purple-50 rounded-xl transition-all">
            <RotateCcw size={14} /> Nova conversa
          </button>
        )}
      </div>

      {/* Área de chat */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {mensagens.length === 0 ? (
          <div className="space-y-4 py-4">
            <div className="bg-gradient-to-br from-[#2D1B69] to-[#4A3880] rounded-[2rem] p-8 text-center text-white">
              <Sparkles size={36} className="mx-auto mb-3 text-[#F5C542]" />
              <p className="font-bold text-lg">Como posso te ajudar hoje?</p>
              <p className="text-sm text-purple-200 mt-1">Crie materiais, planos de aula e exercícios personalizados.</p>
            </div>

            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider px-1">Sugestões</p>
            <div className="grid gap-2">
              {SUGESTOES.map((s) => (
                <button key={s} onClick={() => enviar(s)}
                  className="text-left px-4 py-3 bg-white border border-gray-100 rounded-2xl text-sm text-gray-600 hover:border-[#2D1B69] hover:text-[#2D1B69] transition-all">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          mensagens.map((msg, i) => (
            <div key={i} className={`flex ${msg.papel === "usuario" ? "justify-end" : "justify-start"}`}>
              {msg.papel === "assistente" && (
                <div className="w-7 h-7 rounded-full bg-[#2D1B69] flex items-center justify-center shrink-0 mr-2 mt-1">
                  <Sparkles size={13} className="text-[#F5C542]" />
                </div>
              )}
              <div className={`max-w-[80%] px-5 py-3 rounded-[1.5rem] text-sm leading-relaxed whitespace-pre-wrap ${
                msg.papel === "usuario"
                  ? "bg-[#2D1B69] text-white rounded-br-md"
                  : "bg-white border border-gray-100 text-gray-700 rounded-bl-md"
              }`}>
                {msg.texto}
              </div>
            </div>
          ))
        )}

        {carregando && (
          <div className="flex justify-start">
            <div className="w-7 h-7 rounded-full bg-[#2D1B69] flex items-center justify-center shrink-0 mr-2 mt-1">
              <Sparkles size={13} className="text-[#F5C542]" />
            </div>
            <div className="bg-white border border-gray-100 rounded-[1.5rem] rounded-bl-md px-5 py-3">
              <Loader2 size={16} className="animate-spin text-[#2D1B69]" />
            </div>
          </div>
        )}

        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-2xl">
            {erro}
          </div>
        )}

        <div ref={fimRef} />
      </div>

      {/* Input */}
      <div className="pt-4 border-t border-gray-100 mt-4">
        <div className="flex gap-3 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(); } }}
            placeholder="Descreva o que precisa... (Enter para enviar)"
            rows={2}
            className="flex-1 px-4 py-3 bg-gray-50 rounded-2xl text-sm border border-gray-100 focus:ring-2 focus:ring-purple-200 outline-none resize-none"
          />
          <button onClick={() => enviar()} disabled={!input.trim() || carregando}
            className="p-3.5 bg-[#2D1B69] text-white rounded-2xl hover:opacity-90 disabled:opacity-40 transition-all shrink-0">
            <Send size={18} />
          </button>
        </div>
        <p className="text-xs text-gray-300 mt-2 text-center">Shift+Enter para nova linha · Enter para enviar</p>
      </div>
    </div>
  );
}
