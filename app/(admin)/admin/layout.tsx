import Link from "next/link";
import { logoutAction } from "@/lib/actions/auth";
import { requireSession } from "@/lib/authz";

const navigation = [
  { href: "/admin", label: "Painel" },
  { href: "/admin/agenda", label: "Agenda" },
  { href: "/admin/agendamentos", label: "Agendamentos" },
  { href: "/admin/clientes", label: "Clientes", ownerOnly: true },
  { href: "/admin/servicos", label: "Serviços", ownerOnly: true },
  { href: "/admin/barbeiros", label: "Barbeiros", ownerOnly: true },
  { href: "/admin/planos", label: "Planos", ownerOnly: true },
  { href: "/admin/config", label: "Configurações", ownerOnly: true },
];

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireSession();

  return (
    <div className="min-h-dvh bg-cream lg:flex">
      <aside className="bg-navy-gradient flex flex-col gap-8 px-6 py-8 text-gold-500 lg:w-64">
        <div>
          <p className="font-display text-2xl">Magnus</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-500/60">
            Painel
          </p>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Navegação do painel">
          {navigation
            .filter((item) => !("ownerOnly" in item) || user.role === "OWNER")
            .map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-gold-100/80 transition hover:bg-white/5 hover:text-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/admin/conta"
            className="rounded-lg px-3 py-2 text-sm font-medium text-gold-100/80 transition hover:bg-white/5 hover:text-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            Minha conta
          </Link>
        </nav>

        <div className="mt-auto space-y-3 text-xs text-gold-100/60">
          <p className="truncate">{user.name || user.email}</p>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg px-3 py-2 text-left text-sm font-medium text-gold-100/80 transition hover:bg-white/5 hover:text-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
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
