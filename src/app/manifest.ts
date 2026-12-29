import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Diganta Pal — Creative Developer & Designer",
    short_name: "Diganta Pal",
    description:
      "Portfolio of Diganta Pal — Creative developer, designer, B.E. IT student at UIT Burdwan, and founder of HONEST.",
    start_url: "/",
    display: "standalone",
    background_color: "#F2EFEA",
    theme_color: "#F2EFEA",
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
