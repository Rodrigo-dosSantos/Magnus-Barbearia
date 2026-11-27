import { SectionHeading } from "./section-heading";

const steps = [
  {
    title: "Escolha o horário",
    text: "Serviço, barbeiro, dia e hora no site — sem criar conta.",
  },
  {
    title: "Envie no WhatsApp",
    text: "A reserva abre a conversa do barbeiro com a mensagem já preenchida.",
  },
  {
    title: "Confirme a conversa",
    text: "O barbeiro confirma no WhatsApp e no painel. Seu horário fica garantido.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="como-funciona"
      className="mx-auto max-w-6xl px-5 py-16 sm:py-20"
    >
      <SectionHeading
        eyebrow="Passo a passo"
        title="Como funciona"
        description="Três passos entre você e a cadeira."
      />

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <article
            key={step.title}
            className="rounded-2xl border border-gold-500/25 bg-sand/60 p-6"
          >
            <span aria-hidden="true" className="font-display text-4xl text-gold-700">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-3 font-display text-xl text-navy-900">
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-900/70">
              {step.text}
            </p>
          </article>
        ))}
      </div>

      <p className="mt-6 max-w-2xl text-sm leading-relaxed text-navy-900/70">
        A reserva fica pendente por até 24 horas esperando a confirmação do
        barbeiro. Depois disso, o horário volta a ficar livre. Para desmarcar,
        fale com o barbeiro no WhatsApp.
      </p>
    </section>
  );
}
