export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-dvh bg-cream lg:flex">
      <aside className="bg-navy-gradient px-6 py-8 text-gold-500 lg:w-64">
        <p className="font-display text-2xl">Magnus</p>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-500/60">
          Painel
        </p>
      </aside>
      <main className="flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
