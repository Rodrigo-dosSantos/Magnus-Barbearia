import Image from "next/image";
import { SectionHeading } from "./section-heading";

const photos = [
  {
    src: "/images/corte.jpg",
    alt: "Barbeiro finalizando a barba de um cliente com tesoura",
  },
  {
    src: "/images/ferramentas.jpg",
    alt: "Barbeiro cortando o cabelo de um cliente com máquina",
  },
];

export function Gallery({ instagramUrl }: { instagramUrl: string }) {
  return (
    <section className="bg-ink-950 pb-16 sm:pb-20">
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Bastidores"
            title="O clima da casa"
            description="Imagens de ambientação. Os trabalhos reais e os cortes do dia estão no Instagram da Magnus."
          />
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center justify-center rounded-full border border-gold/60 px-6 text-sm font-semibold text-gold transition hover:bg-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Ver no Instagram
          </a>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {photos.map((photo) => (
            <figure
              key={photo.src}
              className="relative overflow-hidden rounded-2xl border border-gold/40"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={1400}
                height={933}
                sizes="(min-width: 640px) 50vw, 100vw"
                className="h-56 w-full object-cover"
              />
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
