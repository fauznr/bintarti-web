import type { MetadataRoute } from "next";

const DISALLOWED_PATHS = [
  "/admin/",
  "/reseller/",
  "/api/",
  "/cek-undangan/",
  "/checkin/",
  "/formulir/",
  "/sandbox-tema/",
  "/sandbox-landing/",
  "/demo/",
];

const PUBLIC_AI_ALLOW = ["/", "/katalog", "/llms.txt", "/llms-full.txt"];

const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "Google-Extended",
  "Googlebot",
  "Bingbot",
  "Applebot-Extended",
  "DuckAssistBot",
  "Meta-ExternalAgent",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: PUBLIC_AI_ALLOW,
        disallow: DISALLOWED_PATHS,
      })),
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: "https://bintarti.store/sitemap.xml",
    host: "https://bintarti.store",
  };
}
