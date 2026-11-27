import { BarberForm } from "@/components/admin/catalog/barber-form";
import { ResetPasswordForm } from "@/components/admin/catalog/reset-password-form";
import { Badge } from "@/components/ui/badge";
import { toggleBarberFormAction } from "./actions";
import { requireOwner } from "@/lib/authz";
import { getAllBarbers } from "@/lib/queries/catalog";
import { formatPhoneBR } from "@/lib/phone";

export const metadata = { title: "Barbeiros" };
export const dynamic = "force-dynamic";

export default async function BarbersPage() {
  await requireOwner();
  const list = await getAllBarbers();

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-600">
          Equipe
        </p>
        <h1 className="mt-1 font-display text-3xl text-navy-900">Barbeiros</h1>
        <p className="mt-2 text-navy-900/60">
          Cada barbeiro tem login próprio, WhatsApp próprio e vê apenas a
          própria agenda.
        </p>
      </header>

      <details className="rounded-2xl border border-navy-900/10 bg-white p-4">
        <summary className="cursor-pointer font-semibold text-navy-900">
          Cadastrar barbeiro
        </summary>
        <div className="mt-4">
          <BarberForm />
        </div>
      </details>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-navy-900/15 px-4 py-6 text-sm text-navy-900/50">
          Nenhum barbeiro cadastrado.
        </p>
      ) : (
        <ul className="space-y-3">
          {list.map((barber) => (
            <li
              key={barber.id}
              className="rounded-2xl border border-navy-900/10 bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-navy-900">
                      {barber.name}
                    </h2>
                    <Badge tone={barber.active ? "green" : "neutral"}>
                      {barber.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-navy-900/60">
                    {formatPhoneBR(barber.whatsappE164)} ·{" "}
                    {barber.email ?? "sem login"}
                  </p>
                  {barber.bio ? (
                    <p className="mt-1 text-xs text-navy-900/45">
                      {barber.bio}
                    </p>
                  ) : null}
                </div>

                <form action={toggleBarberFormAction}>
                  <input type="hidden" name="id" value={barber.id} />
                  <input
                    type="hidden"
                    name="active"
                    value={String(!barber.active)}
                  />
                  <button
                    type="submit"
                    className={`rounded-full px-4 py-2 text-xs font-semibold ${
                      barber.active
                        ? "bg-danger/10 text-danger"
                        : "bg-green-500/15 text-green-600"
                    }`}
                  >
                    {barber.active ? "Desativar" : "Ativar"}
                  </button>
                </form>
              </div>

              <div className="mt-3 flex flex-wrap gap-4">
                <details className="flex-1">
                  <summary className="cursor-pointer text-sm font-semibold text-gold-600">
                    Editar
                  </summary>
                  <div className="mt-3">
                    <BarberForm barber={barber} />
                  </div>
                </details>

                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-gold-600">
                    Senha
                  </summary>
                  <div className="mt-3">
                    <ResetPasswordForm
                      barberId={barber.id}
                      email={barber.email}
                    />
                  </div>
                </details>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
