import { Activity } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function ExecutionsPage() {
  return (
    <>
      <PageHeader title="Execuções" description="Acompanhe o resultado de cada execução." />
      <Card className="flex items-center justify-center p-8 md:p-12">
        <EmptyState
          icon={<Activity aria-hidden="true" className="h-6 w-6" />}
          title="Histórico de execuções em construção"
          description="Lista de execuções, status, duração e logs serão exibidos aqui quando o backend expuser a API de execuções. Nenhum dado de exemplo é exibido nesta fase."
        />
      </Card>
    </>
  );
}
