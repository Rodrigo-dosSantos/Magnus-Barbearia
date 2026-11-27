import { redirect } from "next/navigation";
import { requireUser } from "@/lib/authz";

export const metadata = { title: "Painel" };

export default async function AdminHomePage() {
  const user = await requireUser();

  if (user.role === "BARBER") {
    redirect("/admin/agenda");
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-navy-900">Painel</h1>
      <p className="mt-2 text-navy-900/60">
        Bem-vindo, {user.name || user.email}. A agenda operacional será
        construída na próxima fase.
      </p>
    </div>
  );
}
