import { logoutAction } from "@/lib/actions/auth";
import { requireSession } from "@/lib/authz";
import { AdminNavigation } from "@/components/admin/admin-navigation";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireSession();

  return (
    <div className="min-h-dvh bg-ink-950 lg:flex">
      <aside className="bg-ink-gradient flex flex-col gap-8 px-6 py-8 text-gold lg:w-64 lg:border-r lg:border-gold/40">
        <div>
          <p className="font-display text-2xl">Magnus</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
            Painel
          </p>
        </div>

        <AdminNavigation userRole={user.role} />

        <div className="mt-auto space-y-3 text-xs text-parchment-400">
          <p className="truncate">{user.name || user.email}</p>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg px-3 py-2 text-left text-sm font-medium text-parchment-400 transition hover:bg-bronze-600/25 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Sair
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
