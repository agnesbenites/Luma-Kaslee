"use client";

import { useState, useEffect, useRef } from "react";
import { Loader2, Upload, Trash2, FileText, AlertTriangle, X, Download } from "lucide-react";

type Material = {
  id: string;
  titulo: string;
  tipo: string;
  fileUrl: string | null;
  fileMime: string | null;
  fileTamanho: number | null;
  componente: string | null;
  criadoEm: string;
};

function formatBytes(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MateriaisPrivadoPage() {
  const [materiais, setMateriais] = useState<Material[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [form, setForm] = useState({ titulo: "", tipo: "ARQUIVO", componente: "" });
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [confirmarExclusao, setConfirmarExclusao] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function carregar() {
    setCarregando(true);
    fetch("/api/professor-privado/materiais")
      .then((r) => r.json())
      .then(setMateriais)
      .finally(() => setCarregando(false));
  }

  useEffect(() => { carregar(); }, []);

  async function handleEnviar() {
    if (!form.titulo || !arquivo) { setErro("Preencha o título e selecione um arquivo."); return; }
    setSalvando(true);
    setErro("");
    try {
      const fd = new FormData();
      fd.append("titulo", form.titulo);
      fd.append("tipo", form.tipo);
      fd.append("componente", form.componente);
      fd.append("arquivo", arquivo);

      const res = await fetch("/api/professor-privado/materiais/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) { setErro(data.error || "Erro ao enviar."); return; }

      setSucesso("Material enviado com sucesso!");
      setTimeout(() => setSucesso(""), 4000);
      setModalAberto(false);
      setForm({ titulo: "", tipo: "ARQUIVO", componente: "" });
      setArquivo(null);
      carregar();
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluir(id: string) {
    await fetch(`/api/professor-privado/materiais/${id}`, { method: "DELETE" });
    setMateriais((m) => m.filter((mat) => mat.id !== id));
    setConfirmarExclusao(null);
  }

  function iconeArquivo(mime: string | null) {
    if (!mime) return "📄";
    if (mime.includes("pdf")) return "📕";
    if (mime.includes("image")) return "🖼️";
    if (mime.includes("video")) return "🎬";
    if (mime.includes("audio")) return "🎵";
    if (mime.includes("word") || mime.includes("document")) return "📝";
    if (mime.includes("sheet") || mime.includes("excel")) return "📊";
    return "📄";
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-[#2D1B69]">Meus Materiais</h2>
          <p className="text-sm text-gray-500">{materiais.length} material{materiais.length !== 1 ? "is" : ""} enviados</p>
        </div>
        <button
          onClick={() => { setModalAberto(true); setErro(""); setArquivo(null); setForm({ titulo: "", tipo: "ARQUIVO", componente: "" }); }}
          className="flex items-center gap-2 px-4 py-2 bg-[#2D1B69] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          <Upload size={16} /> Enviar Material
        </button>
      </div>

      {sucesso && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-2xl">✓ {sucesso}</div>
      )}

      {carregando ? (
        <div className="flex justify-center py-16">
          <Loader2 size={28} className="animate-spin text-[#2D1B69]" />
        </div>
      ) : materiais.length === 0 ? (
        <div className="bg-white rounded-[2rem] border border-purple-100 p-16 text-center">
          <FileText size={40} className="mx-auto text-purple-200 mb-4" />
          <p className="font-bold text-gray-700">Nenhum material ainda</p>
          <p className="text-sm text-gray-400 mt-1">Clique em "Enviar Material" para adicionar.</p>
        </div>
      ) : (
        <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden">
          <div className="divide-y divide-gray-50">
            {materiais.map((mat) => (
              <div key={mat.id} className="flex items-center gap-4 px-6 py-4">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 flex items-center justify-center text-xl shrink-0">
                  {iconeArquivo(mat.fileMime)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-gray-800 truncate">{mat.titulo}</p>
                  <p className="text-xs text-gray-400">
                    {mat.componente && <span className="mr-2">{mat.componente}</span>}
                    {formatBytes(mat.fileTamanho)}
                    <span className="ml-2">{new Date(mat.criadoEm).toLocaleDateString("pt-BR")}</span>
                  </p>
                </div>
                {mat.fileUrl && (
                  <a href={mat.fileUrl} target="_blank" rel="noreferrer"
                    className="p-2 text-gray-300 hover:text-[#2D1B69] hover:bg-purple-50 rounded-xl transition-all">
                    <Download size={15} />
                  </a>
                )}
                <button onClick={() => setConfirmarExclusao(mat.id)}
                  className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmação exclusão */}
      {confirmarExclusao && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl p-8 space-y-4 text-center">
            <AlertTriangle size={32} className="mx-auto text-red-500" />
            <h3 className="font-bold text-gray-800">Excluir material?</h3>
            <p className="text-sm text-gray-500">Esta ação é permanente e não pode ser desfeita.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmarExclusao(null)}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-bold text-gray-500">Cancelar</button>
              <button onClick={() => handleExcluir(confirmarExclusao)}
                className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold">Excluir</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal upload */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl p-8 space-y-5">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-[#2D1B69]">Novo Material</h3>
              <button onClick={() => setModalAberto(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Título *</label>
              <input type="text" value={form.titulo} onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
                placeholder="Ex: Revisão de frações"
                className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:ring-2 focus:ring-purple-200 outline-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Disciplina / Área</label>
              <input type="text" value={form.componente} onChange={(e) => setForm((f) => ({ ...f, componente: e.target.value }))}
                placeholder="Ex: Matemática, Inglês, Reforço..."
                className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:ring-2 focus:ring-purple-200 outline-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Arquivo *</label>
              <input ref={fileRef} type="file" className="hidden" onChange={(e) => setArquivo(e.target.files?.[0] || null)} />
              <button onClick={() => fileRef.current?.click()}
                className="w-full py-3 border-2 border-dashed border-purple-200 rounded-xl text-sm text-gray-400 hover:border-[#2D1B69] hover:text-[#2D1B69] transition-all">
                {arquivo ? `✓ ${arquivo.name}` : "Clique para selecionar"}
              </button>
            </div>
            {erro && <p className="text-red-500 text-sm">{erro}</p>}
            <button onClick={handleEnviar} disabled={salvando}
              className="w-full py-3 bg-[#2D1B69] text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50">
              {salvando ? <><Loader2 size={16} className="animate-spin" /> Enviando...</> : "Enviar material"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
