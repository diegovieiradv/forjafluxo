export interface PageHeaderProps {
  title: string;
  description: string;
}

/** Cabeçalho padrão das páginas dentro do shell. */
export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
      <p className="text-sm text-foreground-secondary">{description}</p>
    </header>
  );
}
