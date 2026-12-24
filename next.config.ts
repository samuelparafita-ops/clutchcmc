import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  // La base de ejemplo solo se usa en local: no hace falta subirla.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  outputFileTracingExcludes: { "/*": ["node_modules/@electric-sql/**"] },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    },
  ],
};

export default config;
