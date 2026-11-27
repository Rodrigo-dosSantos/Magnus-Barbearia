import { Card } from "@/components/ui/card";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <Card className="bg-white/95">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-600">
        Magnus Barbearia
      </p>
      <h1 className="mt-3 font-display text-3xl text-navy-900">Área da equipe</h1>
      <p className="mt-2 text-sm text-navy-900/60">
        O acesso ao painel será habilitado na configuração de autenticação.
      </p>
    </Card>
  );
}
