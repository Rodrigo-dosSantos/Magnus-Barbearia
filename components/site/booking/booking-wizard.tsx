"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  checkPlanCoverageAction,
  createPublicBooking,
  getAvailabilityAction,
  type PlanCoverageInfo,
} from "@/lib/actions/booking";
import type { Slot } from "@/lib/scheduling/types";

export type ServiceOption = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  durationMin: number;
  kind: "INDIVIDUAL" | "COMBO";
};

export type BarberOption = {
  id: string;
  name: string;
  bio: string | null;
};

type Props = {
  services: ServiceOption[];
  barbers: BarberOption[];
  today: string;
  maxDate: string;
  timezone: string;
};

const steps = [
  "Serviço",
  "Barbeiro",
  "Data e hora",
  "Seus dados",
  "Resumo",
];

function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest === 0 ? `${hours}h` : `${hours}h${rest}`;
}

function formatDateLabel(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

export function BookingWizard({
  services,
  barbers,
  today,
  maxDate,
  timezone,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [barberId, setBarberId] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [coverage, setCoverage] = useState<PlanCoverageInfo | null>(null);
  const [checkingCoverage, setCheckingCoverage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const service = services.find((item) => item.id === serviceId) ?? null;
  const barber = barbers.find((item) => item.id === barberId) ?? null;

  useEffect(() => {
    if (!serviceId || !barberId || !date) {
      setSlots([]);
      setLoadingSlots(false);
      return;
    }

    let cancelled = false;
    setLoadingSlots(true);
    setError(null);

    getAvailabilityAction({ barberId, serviceId, date })
      .then((result) => {
        if (cancelled) {
          return;
        }

        setLoadingSlots(false);

        if (!result.ok) {
          setError(result.message);
          setSlots([]);
          return;
        }

        setSlots(result.data);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadingSlots(false);
          setError("Não foi possível carregar os horários.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [serviceId, barberId, date]);

  async function checkCoverage(): Promise<void> {
    if (!serviceId || phone.trim().length < 10) {
      setCoverage(null);
      return;
    }

    setCheckingCoverage(true);
    const result = await checkPlanCoverageAction({ phone, serviceId });
    setCheckingCoverage(false);

    if (result.ok) {
      setCoverage(result.data);
    }
  }

  async function submit(): Promise<void> {
    if (!service || !barber || !selectedSlot) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const result = await createPublicBooking({
        serviceId: service.id,
        barberId: barber.id,
        startsAt: selectedSlot.start,
        name,
        phone,
      });

      if (!result.ok) {
        setError(result.message);
        setSubmitting(false);
        return;
      }

      router.push(`/agendar/confirmacao/${result.data.token}`);
    } catch {
      setError("Não foi possível concluir a reserva. Tente novamente.");
      setSubmitting(false);
    }
  }

  function stepTitle(): string {
    return steps[step];
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap gap-2" aria-hidden="true">
          {steps.map((label, index) => (
            <span
              key={label}
              className={`h-1 w-10 rounded-full ${
                index <= step ? "bg-gold" : "bg-ink-900/10"
              }`}
            />
          ))}
        </div>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.25em] text-gold">
          Passo {step + 1} de {steps.length}
        </p>
        <h2 className="mt-1 font-display text-2xl text-parchment-100">
          {stepTitle()}
        </h2>
      </div>

      {error ? (
        <p
          role="alert"
          aria-live="assertive"
          className="rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
        >
          {error}
        </p>
      ) : null}

      {step === 0 ? (
        <div className="space-y-3">
          {services.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setServiceId(item.id);
                setCoverage(null);
                setSelectedSlot(null);
                setSlots([]);
                setError(null);
                setStep(1);
              }}
              className="flex w-full items-center justify-between gap-4 rounded-2xl border border-bronze-700/70 bg-ink-900 px-5 py-4 text-left transition hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <span>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-parchment-100">
                    {item.name}
                  </span>
                  <Badge tone={item.kind === "COMBO" ? "accent" : "neutral"}>
                    {item.kind === "COMBO" ? "Combo" : "Individual"}
                  </Badge>
                </span>
                <span className="mt-1 block text-sm text-parchment-400">
                  {formatDuration(item.durationMin)} ·{" "}
                  {formatPrice(item.priceCents)}
                </span>
              </span>
              <span className="text-gold" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-3">
          {barbers.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setBarberId(item.id);
                setSelectedSlot(null);
                setSlots([]);
                setError(null);
                setStep(2);
              }}
              className="flex w-full items-center justify-between gap-4 rounded-2xl border border-bronze-700/70 bg-ink-900 px-5 py-4 text-left transition hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <span>
                <span className="font-semibold text-parchment-100">{item.name}</span>
                {item.bio ? (
                  <span className="mt-1 block text-sm text-parchment-400">
                    {item.bio}
                  </span>
                ) : null}
              </span>
              <span className="text-gold" aria-hidden="true">
                →
              </span>
            </button>
          ))}
          <BackButton onClick={() => setStep(0)} />
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="booking-date" className="text-sm font-medium">
              Escolha o dia
            </label>
            <Input
              id="booking-date"
              type="date"
              min={today}
              max={maxDate}
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setSelectedSlot(null);
                setError(null);
              }}
            />
            <p className="text-xs text-parchment-400">
              Agenda aberta por até {maxDate.split("-").reverse().join("/")}.
            </p>
          </div>

          <div aria-live="polite">
            {loadingSlots ? (
              <p className="text-sm text-parchment-400">Carregando horários…</p>
            ) : null}

            {!loadingSlots && date && slots.length === 0 ? (
              <p className="text-sm text-parchment-400">
                Sem horários livres neste dia. Tente outra data.
              </p>
            ) : null}

            {slots.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((slot) => {
                  const label = new Date(slot.start).toLocaleTimeString(
                    "pt-BR",
                    {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: timezone,
                    },
                  );

                  return (
                    <button
                      key={slot.start}
                      type="button"
                      onClick={() => {
                        setSelectedSlot(slot);
                        setStep(3);
                      }}
                      className="h-12 rounded-xl border border-bronze-700/70 bg-ink-950 text-sm font-semibold text-parchment-100 transition hover:border-gold hover:bg-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {date ? (
            <p className="text-sm text-parchment-400">
              {formatDateLabel(date)}
            </p>
          ) : null}

          <BackButton onClick={() => setStep(1)} />
        </div>
      ) : null}

      {step === 3 ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();

            if (name.trim().length < 2) {
              setError("Informe seu nome completo.");
              return;
            }

            if (phone.trim().length < 10) {
              setError("Informe um WhatsApp válido com DDD.");
              return;
            }

            setError(null);
            setStep(4);
          }}
        >
          <div className="space-y-2">
            <label htmlFor="booking-name" className="text-sm font-medium">
              Seu nome
            </label>
            <Input
              id="booking-name"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="booking-phone" className="text-sm font-medium">
              WhatsApp
            </label>
            <Input
              id="booking-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(54) 99999-9999"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              onBlur={() => void checkCoverage()}
              required
            />
            <p className="text-xs text-parchment-400">
              Usamos o WhatsApp para o barbeiro confirmar seu horário.
            </p>

            {checkingCoverage ? (
              <p className="text-xs text-parchment-400">Verificando plano…</p>
            ) : null}

            {coverage?.isSubscriber ? (
              <div
                role="status"
                className={`rounded-xl px-4 py-3 text-sm ${
                  coverage.covered
                    ? "bg-gold/20 text-gold"
                    : "bg-gold/10 text-parchment-100"
                }`}
              >
                {coverage.serviceCovered
                  ? coverage.covered
                    ? `Incluso no plano ${coverage.planName} — ${coverage.remainingUses} de ${coverage.quotaTotal} usos disponíveis.`
                    : `Seu plano ${coverage.planName} não tem usos disponíveis. Fale com o barbeiro para renovar ou agendar avulso.`
                  : "Este serviço não está incluso no seu plano."}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Continuar</Button>
            <BackButton onClick={() => setStep(2)} />
          </div>
        </form>
      ) : null}

      {step === 4 && service && barber && selectedSlot ? (
        <div className="space-y-4">
          <dl className="divide-y divide-bronze-700/70 rounded-2xl border border-bronze-700/70 bg-ink-900">
            <Row label="Serviço" value={`${service.name} · ${formatPrice(service.priceCents)}`} />
            <Row label="Barbeiro" value={barber.name} />
            <Row
              label="Data"
              value={`${formatDateLabel(date)} às ${new Date(
                selectedSlot.start,
              ).toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: timezone,
              })}`}
            />
            <Row label="Cliente" value={name} />
            <Row label="WhatsApp" value={phone} />
            {coverage?.covered ? (
              <Row
                label="Plano"
                value={`${coverage.planName ?? "Mensal"} · incluso`}
              />
            ) : null}
          </dl>

          {coverage?.serviceCovered && !coverage.covered ? (
            <p className="rounded-xl bg-gold/10 px-4 py-3 text-sm text-parchment-100">
              Seu plano não tem usos disponíveis para este serviço. Fale com o
              barbeiro para renovar ou agendar avulso.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => void submit()}
              disabled={
                submitting ||
                Boolean(
                  coverage?.serviceCovered && !coverage.covered,
                )
              }
            >
              {submitting ? "Reservando…" : "Confirmar reserva"}
            </Button>
            <BackButton onClick={() => setStep(3)} />
          </div>

          <p className="text-xs text-parchment-400">
            A reserva fica aguardando a confirmação do barbeiro no WhatsApp.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" onClick={onClick}>
      Voltar
    </Button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3">
      <dt className="text-sm text-parchment-400">{label}</dt>
      <dd className="text-right text-sm font-medium text-parchment-100">{value}</dd>
    </div>
  );
}
