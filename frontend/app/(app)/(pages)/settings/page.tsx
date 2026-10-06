import { Settings } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Configurações" description="Ajustes do ambiente e da conta." />
      <Card className="flex items-center justify-center p-8 md:p-12">
        <EmptyState
          icon={<Settings aria-hidden="true" className="h-6 w-6" />}
          title="Configurações em construção"
          description="Preferências da conta, do ambiente e integrações serão configuradas aqui em uma próxima fase, após a definição de autenticação no backend."
        />
      </Card>
    </>
  );
}
