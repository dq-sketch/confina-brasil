import type { MetadataRoute } from "next";

// Permite instalar o sistema na tela inicial do tablet como se fosse um aplicativo.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Scot Expedições",
    short_name: "Scot Expedições",
    description: "Cadastro de propriedades e coleta de dados das expedições da Scot",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f5",
    theme_color: "#10110e",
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
