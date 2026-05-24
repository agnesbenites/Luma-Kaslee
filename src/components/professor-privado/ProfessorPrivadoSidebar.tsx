"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, BookOpen, Sparkles,
  User, CreditCard, CalendarDays, LogOut, GraduationCap
} from "lucide-react";
import { signOut } from "next-auth/react";

const PETROL = "#1B4F72";
const PETROL_LIGHT = "#2E86AB";
const PETROL_DARK = "#0D2D42";
const PETROL_MUTED = "#1B4F7222";
const ACCENT = "#F0C040";

const menuItems = [
  { name: "Visão Geral", href: "/dashboard/luma-particular/visao-geral", icon: LayoutDashboard },
  { name: "Meus Alunos", href: "/dashboard/luma-particular/alunos", icon: Users },
  { name: "Agenda", href: "/dashboard/luma-particular/agenda", icon: CalendarDays },
  { name: "Materiais", href: "/dashboard/luma-particular/materiais", icon: BookOpen },
  { name: "Nova (IA)", href: "/dashboard/luma-particular/nova", icon: Sparkles },
  { name: "Meu Perfil", href: "/dashboard/luma-particular/perfil", icon: User },
  { name: "Assinatura", href: "/dashboard/luma-particular/assinatura", icon: CreditCard },
];

export function LumaParticularSidebar() {
  const pathname = usePathname();

  return (
    <aside style={{
      width: "256px",
      background: PETROL_DARK,
      color: "#C8DCE8",
      display: "flex",
      flexDirection: "column",
      height: "100vh",
      position: "sticky",
      top: 0,
      borderRight: `1px solid ${PETROL}44`,
      fontFamily: "'Georgia', 'Times New Roman', serif",
    }}>
      {/* Logo */}
      <div style={{ padding: "28px 24px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
          <div style={{
            width: "32px", height: "32px",
            background: PETROL,
            borderRadius: "8px",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <GraduationCap size={18} color={ACCENT} />
          </div>
          <span style={{
            fontSize: "1.25rem",
            fontWeight: 700,
            fontStyle: "italic",
            color: "#E8F4F8",
            letterSpacing: "-0.02em",
          }}>
            ✦ Luma
          </span>
        </div>
        <p style={{
          fontSize: "0.65rem",
          textTransform: "uppercase",
          letterSpacing: "0.14em",
          color: `${PETROL_LIGHT}99`,
          paddingLeft: "42px",
        }}>
          Professor Particular
        </p>
      </div>

      {/* Divider */}
      <div style={{ height: "1px", background: `${PETROL}55`, margin: "0 16px 12px" }} />

      {/* Nav */}
      <nav style={{ flex: 1, padding: "4px 12px", display: "flex", flexDirection: "column", gap: "2px" }}>
        {menuItems.map(({ name, href, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={name}
              href={href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "9px 12px",
                borderRadius: "10px",
                fontSize: "0.875rem",
                fontWeight: isActive ? 600 : 400,
                fontFamily: "'Georgia', serif",
                color: isActive ? "#fff" : "#A8C4D4",
                background: isActive ? PETROL : "transparent",
                textDecoration: "none",
                transition: "all 0.18s ease",
                border: isActive ? `1px solid ${PETROL_LIGHT}44` : "1px solid transparent",
              }}
              onMouseEnter={e => {
                if (!isActive) {
                  (e.currentTarget as HTMLAnchorElement).style.background = `${PETROL}55`;
                  (e.currentTarget as HTMLAnchorElement).style.color = "#E8F4F8";
                }
              }}
              onMouseLeave={e => {
                if (!isActive) {
                  (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                  (e.currentTarget as HTMLAnchorElement).style.color = "#A8C4D4";
                }
              }}
            >
              <Icon size={17} style={{ flexShrink: 0, color: isActive ? ACCENT : "inherit" }} />
              {name}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: "12px", borderTop: `1px solid ${PETROL}44` }}>
        <button
          onClick={() => signOut()}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "9px 12px",
            width: "100%",
            borderRadius: "10px",
            fontSize: "0.875rem",
            color: "#F87171",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontFamily: "'Georgia', serif",
            transition: "background 0.18s",
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(248,113,113,0.1)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "none"; }}
        >
          <LogOut size={17} />
          Sair da Plataforma
        </button>
      </div>
    </aside>
  );
}