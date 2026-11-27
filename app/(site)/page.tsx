import type { Metadata } from "next";
import { Gallery } from "@/components/site/gallery";
import { Hero } from "@/components/site/hero";
import { HowItWorks } from "@/components/site/how-it-works";
import { LocationSection } from "@/components/site/location-section";
import { PlanSection } from "@/components/site/plan-section";
import { ServicesSection } from "@/components/site/services-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import {
  getPublicContent,
  type PublicContent,
} from "@/lib/queries/public-content";
import { serializeJsonLd } from "@/lib/json-ld";

export const dynamic = "force-dynamic";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://magnus-barbearia-rs.vercel.app";

export const metadata: Metadata = {
  title: "Magnus Barbearia — agendamento em Caxias do Sul",
  description:
    "Corte, barba e plano mensal na Cidade Nova. Escolha seu horário online e confirme com o barbeiro no WhatsApp.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Magnus Barbearia — agendamento em Caxias do Sul",
    description:
      "Corte, barba e plano mensal na Cidade Nova. Escolha seu horário online e confirme com o barbeiro no WhatsApp.",
    type: "website",
    locale: "pt_BR",
    url: "/",
    images: [
      {
        url: "/brand/logo.png",
        width: 1024,
        height: 1536,
        alt: "Logo da Magnus Barbearia",
      },
    ],
  },
};

const schemaDays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function buildLocalBusiness(content: PublicContent) {
  const { settings, hours } = content;

  return {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    name: "Magnus Barbearia",
    description:
      "Barbearia em Caxias do Sul com corte, barba e plano mensal.",
    image: `${siteUrl}/brand/logo.png`,
    url: siteUrl,
    telephone: settings.shopWhatsappE164,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.addressLine.split("—")[0]?.trim(),
      addressLocality: "Caxias do Sul",
      addressRegion: "RS",
      addressCountry: "BR",
    },
    sameAs: settings.instagramUrl ? [settings.instagramUrl] : undefined,
    openingHoursSpecification: hours.map((hour) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: schemaDays[hour.weekday],
      opens: hour.opensAt.slice(0, 5),
      closes: hour.closesAt.slice(0, 5),
    })),
  };
}

export default async function HomePage() {
  const content = await getPublicContent();
  const jsonLd = buildLocalBusiness(content);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SiteHeader />
      <main id="conteudo">
        <Hero
          addressLine={content.settings.addressLine}
          hours={content.hours}
        />
        <ServicesSection services={content.services} />
        <PlanSection plans={content.plans} settings={content.settings} />
        <HowItWorks />
        <Gallery instagramUrl={content.settings.instagramUrl} />
        <LocationSection
          addressLine={content.settings.addressLine}
          shopWhatsapp={content.settings.shopWhatsappE164}
          hours={content.hours}
        />
      </main>
      <SiteFooter settings={content.settings} />
    </>
  );
}
