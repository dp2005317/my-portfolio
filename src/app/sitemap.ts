import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    {
      url: "https://www.digantapal.me/",
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: "https://www.digantapal.me/Diganta_Pal.pdf",
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: "https://www.digantapal.me/llms.txt",
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.digantapal.me/llms-full.txt",
      lastModified,
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];
}
