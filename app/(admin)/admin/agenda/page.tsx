import { requireUser } from "@/lib/authz";

export const metadata = { title: "Agenda" };

export default async function AgendaPage() {
  const user = await requireUser();

  return (
    <div>
      <h1 className="font-display text-3xl text-navy-900">Agenda</h1>
      <p className="mt-2 text-navy-900/60">
        {user.role === "BARBER"
          ? "Sua agenda aparecerá aqui."
          : "A agenda de todos os barbeiros aparecerá aqui."}
      </p>
    </div>
  );
}
