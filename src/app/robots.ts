import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin/",
        "/reseller/",
        "/api/",
        "/cek-undangan/",
        "/checkin/",
        "/formulir/",
        "/sandbox-tema/",
        "/demo/",
      ],
    },
    sitemap: "https://bintarti.store/sitemap.xml",
  };
}
