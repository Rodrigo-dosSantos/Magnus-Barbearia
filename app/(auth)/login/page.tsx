import { Card } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <Card className="bg-white/95">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-600">
        Magnus Barbearia
      </p>
      <h1 className="mt-3 font-display text-3xl text-navy-900">Área da equipe</h1>
      <p className="mt-2 text-sm text-navy-900/60">
        Entre com o e-mail e a senha cadastrados pelo dono.
      </p>
      <LoginForm />
    </Card>
  );
}
