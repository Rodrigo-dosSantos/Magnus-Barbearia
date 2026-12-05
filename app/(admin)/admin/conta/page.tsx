import { requireSession } from "@/lib/authz";
import { PasswordForm } from "./password-form";

export const metadata = { title: "Minha conta" };

export default async function AccountPage() {
  const user = await requireSession();

  return (
    <div>
      <h1 className="font-display text-3xl text-parchment-100">Minha conta</h1>
      <p className="mt-2 text-parchment-400">
        {user.name || user.email}. Ao alterar a senha, você será desconectado e
        entrará novamente com a senha nova.
      </p>
      <PasswordForm />
    </div>
  );
}
