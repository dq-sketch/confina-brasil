import type { MetadataRoute } from "next";

// Permite instalar o sistema na tela inicial do tablet como se fosse um aplicativo.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Confina Brasil",
    short_name: "Confina Brasil",
    description: "Coleta de dados das visitas da expedição Confina Brasil",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#166534",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
