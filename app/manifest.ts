import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Magnus Barbearia",
    short_name: "Magnus",
    description:
      "Agende seu horário na Magnus Barbearia, em Caxias do Sul. Corte, barba e planos mensais.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#ae7c3b",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
