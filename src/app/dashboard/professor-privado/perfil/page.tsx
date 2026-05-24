"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Lock, User, BookOpen } from "lucide-react";

type Perfil = {
  id: string;
  nome: string;
  email: string;
  area: string | null;
  bio: string | null;
  plano: string;
  planoStatus: string;
};

const AREAS = [
  { value: "HUMANAS", label: "Humanas" },
  { value: "EXATAS", label: "Exatas" },
  { value: "LINGUAS", label: "Línguas / Idiomas" },
  { value: "TODAS", label: "Todas as áreas" },
];

export default function PerfilPrivadoPage() {
  const router = useRouter();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroAuth, setErroAuth] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({ nome: "", area: "", bio: "" });
  const [senhas, setSenhas] = useState({ senhaAtual: "", novaSenha: "", confirmar: "" });
  const [erro, setErro] = useState("");
  const [erroSenha, setErroSenha] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [sucessoSenha, setSucessoSenha] = useState("");

  useEffect(() => {
    fetch("/api/professor-privado/perfil")
      .then((r) => {
        if (r.status === 401) {
          setErroAuth("Sessão expirada. Redirecionando...");
          setTimeout(() => router.replace("/login"), 2000);
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        if (data.error) {
          setErroAuth(data.error);
          return;
        }
        setPerfil(data);
        setForm({ nome: data.nome || "", area: data.area || "", bio: data.bio || "" });
      })
      .finally(() => setCarregando(false));
  }, [router]);

  async function handleSalvar() {
    setSalvando(true);
    setErro("");
    try {
      const res = await fetch("/api/professor-privado/perfil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: form.nome, area: form.area, bio: form.bio }),
      });
      const data = await res.json();
      if (!res.ok) { setErro(data.error || "Erro ao salvar."); return; }
      setSucesso("Perfil atualizado com sucesso!");
      setTimeout(() => setSucesso(""), 4000);
    } finally {
      setSalvando(false);
    }
  }

  async function handleAlterarSenha() {
    setErroSenha("");
    if (!senhas.senhaAtual || !senhas.novaSenha) { setErroSenha("Preencha todos os campos."); return; }
    if (senhas.novaSenha !== senhas.confirmar) { setErroSenha("As senhas não coincidem."); return; }
    if (senhas.novaSenha.length < 6) { setErroSenha("A nova senha deve ter ao menos 6 caracteres."); return; }
    setSalvando(true);
    try {
      const res = await fetch("/api/professor-privado/perfil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senhaAtual: senhas.senhaAtual, novaSenha: senhas.novaSenha }),
      });
      const data = await res.json();
      if (!res.ok) { setErroSenha(data.error || "Erro ao alterar senha."); return; }
      setSucessoSenha("Senha alterada com sucesso!");
      setSenhas({ senhaAtual: "", novaSenha: "", confirmar: "" });
      setTimeout(() => setSucessoSenha(""), 4000);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return (
    <div className="flex justify-center py-16">
      <Loader2 size={28} className="animate-spin text-[#2D1B69]" />
    </div>
  );

  // ── MOSTRA ERRO DE AUTENTICAÇÃO EM VEZ DE TELA EM BRANCO ──
  if (erroAuth) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Loader2 size={28} className="animate-spin text-[#2D1B69] mb-4" />
        <p className="text-sm text-gray-500">{erroAuth}</p>
      </div>
    );
  }

  // ── MOSTRA MENSAGEM AMIGÁVEL SE PERFIL NÃO ENCONTRADO ──
  if (!perfil) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <User size={40} className="text-gray-300 mb-4" />
        <p className="text-lg font-semibold text-gray-600">Perfil não encontrado</p>
        <p className="text-sm text-gray-400 mt-2">Faça login novamente para acessar.</p>
        <button
          onClick={() => router.replace("/login")}
          className="mt-4 px-5 py-2 bg-[#2D1B69] text-white rounded-xl text-sm font-bold hover:opacity-90"
        >
          Ir para o login
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold text-[#2D1B69]">Meu Perfil</h2>
        <p className="text-sm text-gray-500">Gerencie suas informações pessoais e profissionais.</p>
      </div>

      {/* Badge plano */}
      <div className="flex items-center gap-3 bg-purple-50 border border-purple-100 rounded-2xl px-5 py-3">
        <BookOpen size={18} className="text-[#2D1B69]" />
        <div>
          <p className="text-xs font-bold text-[#2D1B69] uppercase tracking-wider">Plano {perfil.plano}</p>
          <p className="text-xs text-gray-400">{perfil.planoStatus}</p>
        </div>
        <a href="/dashboard/professor-privado/assinatura"
          className="ml-auto text-xs font-bold text-[#2D1B69] underline hover:opacity-70">
          Gerenciar →
        </a>
      </div>

      {/* Dados pessoais */}
      <div className="bg-white rounded-[2rem] border border-gray-100 p-6 space-y-5">
        <div className="flex items-center gap-2 mb-1">
          <User size={18} className="text-[#2D1B69]" />
          <h3 className="font-bold text-gray-800">Dados pessoais</h3>
        </div>

        <div>
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Nome completo</label>
          <input type="text" value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
            className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:ring-2 focus:ring-purple-200 outline-none" />
        </div>

        <div>
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">E-mail</label>
          <input type="email" value={perfil.email} disabled
            className="w-full px-4 py-2.5 bg-gray-100 rounded-xl text-sm border border-gray-100 text-gray-400 cursor-not-allowed" />
        </div>

        <div>
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Área de atuação</label>
          <select value={form.area} onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
            className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:ring-2 focus:ring-purple-200 outline-none">
            <option value="">Selecione...</option>
            {AREAS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Bio / Apresentação</label>
          <textarea value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            placeholder="Conte um pouco sobre sua experiência e metodologia..."
            rows={3}
            className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:ring-2 focus:ring-purple-200 outline-none resize-none" />
        </div>

        {erro && <p className="text-red-500 text-sm">{erro}</p>}
        {sucesso && <p className="text-green-600 text-sm">✓ {sucesso}</p>}

        <button onClick={handleSalvar} disabled={salvando}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#2D1B69] text-white rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-50">
          {salvando ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          Salvar alterações
        </button>
      </div>

      {/* Alterar senha */}
      <div className="bg-white rounded-[2rem] border border-gray-100 p-6 space-y-5">
        <div className="flex items-center gap-2 mb-1">
          <Lock size={18} className="text-[#2D1B69]" />
          <h3 className="font-bold text-gray-800">Alterar senha</h3>
        </div>

        {["senhaAtual", "novaSenha", "confirmar"].map((campo) => (
          <div key={campo}>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">
              {campo === "senhaAtual" ? "Senha atual" : campo === "novaSenha" ? "Nova senha" : "Confirmar nova senha"}
            </label>
            <input type="password" value={(senhas as any)[campo]}
              onChange={(e) => setSenhas((s) => ({ ...s, [campo]: e.target.value }))}
              className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-100 focus:ring-2 focus:ring-purple-200 outline-none" />
          </div>
        ))}

        {erroSenha && <p className="text-red-500 text-sm">{erroSenha}</p>}
        {sucessoSenha && <p className="text-green-600 text-sm">✓ {sucessoSenha}</p>}

        <button onClick={handleAlterarSenha} disabled={salvando}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#2D1B69] text-white rounded-xl font-bold text-sm hover:opacity-90 disabled:opacity-50">
          {salvando ? <Loader2 size={15} className="animate-spin" /> : <Lock size={15} />}
          Alterar senha
        </button>
      </div>
    </div>
  );
}