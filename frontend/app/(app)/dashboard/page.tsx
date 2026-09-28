import { LayoutDashboard } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Visão geral das suas automações." />
      <Card className="flex items-center justify-center p-8 md:p-12">
        <EmptyState
          icon={<LayoutDashboard aria-hidden="true" className="h-6 w-6" />}
          title="Dashboard em construção"
          description="Os cards de métricas, o resumo de workflows e o histórico recente de execuções serão exibidos aqui quando o backend estiver conectado. Por enquanto, esta área apenas reserva o espaço no shell."
        />
      </Card>
    </>
  );
}
