import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Meu Financeiro",
    short_name: "Financeiro",
    description: "Controle financeiro pessoal",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0c1018",
    theme_color: "#0c1018",
    icons: [
      {
        src: "/pwa-icon/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}