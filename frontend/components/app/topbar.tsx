import { UserMenu } from "./user-menu";
import { MenuToggle } from "./menu-toggle";

/**
 * Barra superior do App Shell.
 * No mobile carrega o botão do menu + marca (a sidebar está recolhida);
 * no desktop a marca fica na sidebar e o espaço é reservado pelo próprio header.
 * À direita fica o usuário autenticado + sair.
 */
export function Topbar() {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface px-4 md:px-6">
      <MenuToggle />
      <span className="text-sm font-semibold text-foreground md:hidden">Forja Fluxo</span>
      <UserMenu />
    </header>
  );
}
