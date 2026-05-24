import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

const PETROL = "#1B4F72";
const PETROL_LIGHT = "#2E86AB";
const ACCENT = "#F0C040";

export default async function LumaParticularHome() {
  const session = await auth();
  if (!session || (session.user as any).role !== "PROFESSOR_PRIVADO") redirect("/login");

  const professorId = (session.user as any).id;
  const professor = await prisma.professorPrivado.findUnique({
    where: { id: professorId },
    include: { _count: { select: { alunos: true, materiais: true } } },
  });

  if (!professor) redirect("/login");

  const limites: Record<string, number> = { STARTER: 35, PRO: 80, ILIMITADO: 999999 };
  const limite = limites[professor.plano] ?? 35;
  const totalAlunos = professor._count.alunos;
  const pct = Math.min((totalAlunos / (limite === 999999 ? totalAlunos + 1 : limite)) * 100, 100);

  const areaLabel: Record<string, string> = {
    HUMANAS: "Humanas",
    EXATAS: "Exatas",
    LINGUAS: "Idiomas & Línguas",
    TODAS: "Todas as áreas",
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", fontFamily: "'Georgia', serif" }}>

      {/* Saudação */}
      <div style={{ marginBottom: "32px" }}>
        <h2 style={{ fontSize: "1.75rem", fontWeight: 700, color: PETROL, letterSpacing: "-0.02em", marginBottom: "4px" }}>
          Olá, {professor.nome.split(" ")[0]}! 👋
        </h2>
        <p style={{ color: "#5D8AA8", fontSize: "0.9rem", fontStyle: "italic" }}>
          Bem-vindo ao seu painel · {areaLabel[professor.area ?? "TODAS"] ?? "Todas as áreas"}
        </p>
      </div>

      {/* Alerta trial */}
      {professor.planoStatus === "TRIAL" && professor.trialExpiraEm && (
        <div style={{
          background: "#FFF8E1",
          border: "1px solid #F0C040",
          borderRadius: "14px",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "24px",
          gap: "12px",
          flexWrap: "wrap",
        }}>
          <div>
            <p style={{ fontWeight: 700, color: "#7C5E00", fontSize: "0.875rem", marginBottom: "2px" }}>
              Trial gratuito — expira em {new Date(professor.trialExpiraEm).toLocaleDateString("pt-BR")}
            </p>
            <p style={{ fontSize: "0.8rem", color: "#A07800" }}>Escolha um plano para continuar após o período gratuito.</p>
          </div>
          <Link href="/planos" style={{
            padding: "8px 18px",
            background: ACCENT,
            color: PETROL,
            borderRadius: "999px",
            fontSize: "0.8rem",
            fontWeight: 700,
            textDecoration: "none",
            whiteSpace: "nowrap",
          }}>
            Ver planos →
          </Link>
        </div>
      )}

      {/* Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", marginBottom: "28px" }}>
        {[
          { label: "Alunos ativos", valor: totalAlunos, sub: `de ${limite === 999999 ? "∞" : limite}`, cor: PETROL },
          { label: "Materiais", valor: professor._count.materiais, sub: "enviados", cor: PETROL_LIGHT },
          { label: "Plano", valor: professor.plano, sub: professor.planoStatus, cor: "#0D2D42" },
          { label: "Área", valor: areaLabel[professor.area ?? "TODAS"] ?? "Todas", sub: "de atuação", cor: "#2C6E8A" },
        ].map(({ label, valor, sub, cor }) => (
          <div key={label} style={{
            background: "#fff",
            borderRadius: "16px",
            padding: "20px",
            border: "1px solid #D4E6F1",
            boxShadow: "0 2px 8px rgba(27,79,114,0.05)",
          }}>
            <p style={{ fontSize: "0.72rem", color: "#8AAEC4", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "8px" }}>{label}</p>
            <p style={{ fontSize: "1.6rem", fontWeight: 700, color: cor, letterSpacing: "-0.02em" }}>{valor}</p>
            <p style={{ fontSize: "0.72rem", color: "#AACADB", marginTop: "4px" }}>{sub}</p>
          </div>
        ))}
      </div>

      {/* Barra de uso */}
      {limite !== 999999 && (
        <div style={{
          background: "#fff",
          borderRadius: "16px",
          padding: "24px",
          border: "1px solid #D4E6F1",
          marginBottom: "28px",
          boxShadow: "0 2px 8px rgba(27,79,114,0.05)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontWeight: 600, color: PETROL, fontSize: "0.9rem" }}>Uso do plano</span>
            <span style={{ fontSize: "0.8rem", color: "#8AAEC4" }}>{totalAlunos}/{limite} alunos</span>
          </div>
          <div style={{ height: "8px", background: "#EEF4F8", borderRadius: "4px", overflow: "hidden" }}>
            <div style={{
              width: `${pct}%`,
              height: "100%",
              background: totalAlunos >= limite ? "#F87171" : `linear-gradient(to right, ${PETROL}, ${PETROL_LIGHT})`,
              borderRadius: "4px",
              transition: "width 0.6s ease",
            }} />
          </div>
          {totalAlunos >= limite && (
            <p style={{ fontSize: "0.78rem", color: "#F87171", marginTop: "10px" }}>
              Limite atingido.{" "}
              <Link href="/planos" style={{ fontWeight: 700, color: "#F87171" }}>Faça upgrade</Link>
              {" "}para adicionar mais alunos.
            </p>
          )}
        </div>
      )}

      {/* Ações rápidas */}
      <div style={{
        background: "#fff",
        borderRadius: "16px",
        padding: "24px",
        border: "1px solid #D4E6F1",
        boxShadow: "0 2px 8px rgba(27,79,114,0.05)",
      }}>
        <p style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#8AAEC4", marginBottom: "16px" }}>
          Ações rápidas
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "12px" }}>
          {[
            { label: "Novo aluno", href: "/dashboard/luma-particular/alunos", emoji: "👤" },
            { label: "Agendar sessão", href: "/dashboard/luma-particular/agenda", emoji: "📅" },
            { label: "Enviar material", href: "/dashboard/luma-particular/materiais", emoji: "📎" },
            { label: "Abrir a Nova IA", href: "/dashboard/luma-particular/nova", emoji: "✦" },
          ].map(({ label, href, emoji }) => (
            <Link key={label} href={href} style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 16px",
              background: "#EEF4F8",
              borderRadius: "12px",
              textDecoration: "none",
              color: PETROL,
              fontSize: "0.85rem",
              fontWeight: 600,
              transition: "background 0.18s",
              border: "1px solid #D4E6F1",
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = "#D4E6F1"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = "#EEF4F8"; }}
            >
              <span style={{ fontSize: "1.1rem" }}>{emoji}</span>
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}