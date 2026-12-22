"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  Activity,
  KeyRound,
  LayoutDashboard,
  Settings,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShell } from "./shell-provider";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workflows", label: "Workflows", icon: Workflow },
  { href: "/executions", label: "Execuções", icon: Activity },
  { href: "/credentials", label: "Credenciais", icon: KeyRound },
  { href: "/settings", label: "Configurações", icon: Settings },
];

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Navegação lateral do App Shell.
 *
 * Comportamento responsivo:
 *   < md   drawer fixo (translate + backdrop), fechável por toggle/Escape/rota;
 *   md     coluna estreita de ícones (labels ficam `sr-only` para leitores de tela);
 *   >= lg  coluna larga com labels visíveis.
 */
export function Sidebar() {
  const pathname = usePathname();
  const { menuOpen, closeMenu } = useShell();

  // Fecha o drawer ao navegar para outra área.
  useEffect(() => {
    closeMenu();
  }, [pathname, closeMenu]);

  // Drawer aberto: trava o scroll do body e solta o travamento se a viewport
  // crescer até md+ (onde o menu é sempre visível e o drawer deixa de existir).
  useEffect(() => {
    if (!menuOpen) return;

    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) closeMenu();
    };
    desktopQuery.addEventListener("change", handleViewportChange);

    let previousOverflow = "";
    if (!desktopQuery.matches) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    return () => {
      desktopQuery.removeEventListener("change", handleViewportChange);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen, closeMenu]);

  // Escape fecha o drawer e devolve o foco ao botão de menu.
  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeMenu();
        document.getElementById("menu-toggle")?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen, closeMenu]);

  return (
    <>
      {/* Fundo escurecido do drawer (apenas < md). Decorativo: não recebe foco. */}
      <div
        aria-hidden="true"
        onClick={closeMenu}
        className={`fixed inset-0 z-30 bg-black/70 transition-opacity duration-200 md:hidden ${
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        id="app-sidebar"
        className={[
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface",
          "transition-[transform,visibility] duration-200 md:visible md:static md:z-auto md:w-16 md:translate-x-0",
          "lg:w-60",
          // `invisible` com o drawer fechado tira os links do fluxo de foco
          // sem esconder o menu no desktop (md:visible).
          menuOpen ? "visible translate-x-0" : "invisible -translate-x-full",
        ].join(" ")}
      >
        <div className="flex h-16 items-center justify-between gap-3 border-b border-border px-4 md:justify-center md:px-0 lg:justify-start">
          <Link
            href="/"
            aria-label="Forja Fluxo — ir para a página inicial"
            className="flex items-center gap-2.5"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent text-xs font-bold text-background"
            >
              F
            </span>
            <span className="text-sm font-semibold text-foreground md:sr-only lg:not-sr-only">
              Forja Fluxo
            </span>
          </Link>
          <Button
            variant="ghost"
            size="md"
            aria-label="Fechar menu"
            onClick={closeMenu}
            className="shrink-0 md:hidden"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </Button>
        </div>

        <nav aria-label="Menu principal" className="flex-1 overflow-y-auto p-3">
          <ul className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const isActive = isActivePath(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={closeMenu}
                    className={[
                      "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                      "md:justify-center md:px-0 lg:justify-start lg:px-3",
                      isActive
                        ? "bg-accent-dim text-foreground"
                        : "text-foreground-secondary hover:bg-surface-raised hover:text-foreground",
                    ].join(" ")}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                    {/* md: label só para leitores de tela (menu de ícones). */}
                    <span className="truncate md:sr-only lg:not-sr-only">{label}</span>
                    {/* Indicador ativo no modo ícone (md), oculto no lg+. */}
                    <span
                      aria-hidden="true"
                      className={`hidden h-1.5 w-1.5 shrink-0 rounded-full md:block lg:hidden ${
                        isActive ? "bg-accent" : "bg-transparent"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
}
