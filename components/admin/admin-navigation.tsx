"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog, DialogContentWrapper } from "@/components/ui/dialog";
import { Crown, Calendar, ListChecks, Users, Scissors, UserCog, Settings, LayoutDashboard, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
  ownerOnly?: boolean;
};

const navigation: NavItem[] = [
  { href: "/admin", label: "Painel", icon: <LayoutDashboard className="h-5 w-5" /> },
  { href: "/admin/agenda", label: "Agenda", icon: <Calendar className="h-5 w-5" /> },
  { href: "/admin/agendamentos", label: "Agendamentos", icon: <ListChecks className="h-5 w-5" /> },
  { href: "/admin/clientes", label: "Clientes", icon: <Users className="h-5 w-5" />, ownerOnly: true },
  { href: "/admin/servicos", label: "Serviços", icon: <Scissors className="h-5 w-5" />, ownerOnly: true },
  { href: "/admin/barbeiros", label: "Barbeiros", icon: <UserCog className="h-5 w-5" />, ownerOnly: true },
  { href: "/admin/planos", label: "Planos", icon: <Settings className="h-5 w-5" />, ownerOnly: true },
  { href: "/admin/config", label: "Configurações", icon: <Settings className="h-5 w-5" />, ownerOnly: true },
];

export function AdminNavigation({ userRole }: { userRole: "OWNER" | "BARBER" }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const filteredNav = navigation.filter((item) => !item.ownerOnly || userRole === "OWNER");

  return (
    <nav className="flex flex-col gap-1" aria-label="Navegação do painel">
      {filteredNav.map((item) => {
        const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"));
        
        if (item.href === "/admin/conta") return null;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
              isActive
                ? "bg-gold/10 text-gold"
                : "text-parchment-400 hover:bg-bronze-600/25 hover:text-gold",
            )}
            onClick={() => setMobileMenuOpen(false)}
          >
            <span className="flex-shrink-0" aria-hidden="true">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}

      <Link
        href="/admin/conta"
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
          pathname === "/admin/conta"
            ? "bg-gold/10 text-gold"
            : "text-parchment-400 hover:bg-bronze-600/25 hover:text-gold",
        )}
        onClick={() => setMobileMenuOpen(false)}
      >
        <span className="flex-shrink-0" aria-hidden="true"><LogOut className="h-5 w-5" /></span>
        Minha conta
      </Link>

      <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <div className="lg:hidden">
          <button
            type="button"
            className="flex items-center justify-center w-full rounded-lg px-3 py-2 text-sm font-medium text-parchment-400 transition hover:bg-bronze-600/25 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <Crown className="h-5 w-5" />
            Menu
          </button>
        </div>

        <DialogContentWrapper className="max-w-sm sm:max-w-md">
          <div className="space-y-1">
            {filteredNav.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"));
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
                    isActive
                      ? "bg-gold/10 text-gold"
                      : "text-parchment-400 hover:bg-bronze-600/25 hover:text-gold",
                  )}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span className="flex-shrink-0" aria-hidden="true">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/admin/conta"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
                pathname === "/admin/conta"
                  ? "bg-gold/10 text-gold"
                  : "text-parchment-400 hover:bg-bronze-600/25 hover:text-gold",
              )}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="flex-shrink-0" aria-hidden="true"><LogOut className="h-5 w-5" /></span>
              Minha conta
            </Link>
          </div>
        </DialogContentWrapper>
      </Dialog>
    </nav>
  );
}