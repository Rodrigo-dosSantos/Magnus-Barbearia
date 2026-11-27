import { HoursForm } from "@/components/admin/hours-form";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireOwner } from "@/lib/authz";
import {
  getBusinessHours,
  getSettings,
  hasBookableServices,
} from "@/lib/settings";

export const metadata = { title: "Configurações" };

export default async function ConfigPage() {
  await requireOwner();

  const [settings, hours, bookable] = await Promise.all([
    getSettings(),
    getBusinessHours(),
    hasBookableServices(),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl text-navy-900">Configurações</h1>
        <p className="mt-2 text-navy-900/60">
          Defina o funcionamento da barbearia, as regras da agenda e os dados
          que aparecem no site.
        </p>
      </header>

      {!bookable ? (
        <div
          role="status"
          className="rounded-2xl border border-gold-500/40 bg-gold-100 px-5 py-4 text-sm text-navy-900"
        >
          Ainda não há serviço ativo. O agendamento público fica desativado até
          o primeiro serviço ser cadastrado.
        </div>
      ) : null}

      <section className="rounded-2xl border border-navy-900/10 bg-white p-6">
        <h2 className="font-display text-xl text-navy-900">Funcionamento</h2>
        <p className="mt-1 text-sm text-navy-900/60">
          Cada janela é um período de atendimento. Use duas janelas no mesmo dia
          para representar a pausa de almoço.
        </p>
        <div className="mt-5">
          <HoursForm hours={hours} />
        </div>
      </section>

      <section className="rounded-2xl border border-navy-900/10 bg-white p-6">
        <h2 className="font-display text-xl text-navy-900">Regras e contato</h2>
        <div className="mt-5">
          <SettingsForm settings={settings} />
        </div>
      </section>
    </div>
  );
}
