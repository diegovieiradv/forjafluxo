import { Workflow } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function WorkflowsPage() {
  return (
    <>
      <PageHeader title="Workflows" description="Crie e organize seus fluxos de automação." />
      <Card className="flex items-center justify-center p-8 md:p-12">
        <EmptyState
          icon={<Workflow aria-hidden="true" className="h-6 w-6" />}
          title="Editor de workflows em construção"
          description="A biblioteca de workflows e o editor visual de nós serão implementados aqui em uma próxima fase. Esta página ainda não lista nenhum workflow, porque nenhum dado real existe até a conexão com o backend."
        />
      </Card>
    </>
  );
}
