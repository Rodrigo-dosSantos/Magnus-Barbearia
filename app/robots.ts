import type { MetadataRoute } from "next";

const base =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://magnus-barbearia-rs.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/agendar/confirmacao"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
