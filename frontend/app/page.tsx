export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 font-sans dark:bg-black">
      <main className="flex w-full max-w-2xl flex-col items-center gap-6 text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-black dark:text-zinc-50">
          FlowForge
        </h1>
        <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Plataforma de automação visual de workflows. Esta é a fase inicial de
          fundação: a interface, o backend e os demais componentes serão
          construídos nas próximas etapas.
        </p>
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          Estágio atual: Fundação (Prompt 1)
        </p>
      </main>
    </div>
  );
}
