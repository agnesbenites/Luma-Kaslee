import { LumaParticularSidebar } from "@/components/luma-particular/LumaParticularSidebar";

export default function LumaParticularLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#EEF4F8" }}>
      <LumaParticularSidebar />
      <main style={{ flex: 1, overflowY: "auto" }}>
        <header style={{
          height: "64px",
          borderBottom: "1px solid #D4E6F1",
          background: "rgba(255,255,255,0.7)",
          backdropFilter: "blur(12px)",
          display: "flex",
          alignItems: "center",
          padding: "0 32px",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}>
          <p style={{
            fontSize: "0.8rem",
            color: "#5D8AA8",
            fontFamily: "'Georgia', serif",
            fontStyle: "italic",
            letterSpacing: "0.03em",
          }}>
            Luma Particular · Idiomas, Reforço & Cursos Livres
          </p>
        </header>
        <div style={{ padding: "32px" }}>{children}</div>
      </main>
    </div>
  );
}