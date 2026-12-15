import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_CONTEST_IMPORT_QA === "true"
    ? { distDir: ".next/import-qa", experimental: { turbopackFileSystemCacheForDev: false } }
    : {}),
  async headers() {
    return [
      {source:"/oauth/:path*",headers:[
        {key:"Content-Security-Policy",value:"frame-ancestors 'none'"},
        {key:"X-Frame-Options",value:"DENY"},
        {key:"Referrer-Policy",value:"no-referrer"},
        {key:"Cache-Control",value:"no-store"},
      ]},
      {source:"/.well-known/:path*",headers:[
        {key:"Cache-Control",value:"public, max-age=3600"},
        {key:"Access-Control-Allow-Origin",value:"*"},
      ]},
      {source:"/mcp/:path*",headers:[
        {key:"X-Content-Type-Options",value:"nosniff"},
        {key:"Referrer-Policy",value:"no-referrer"},
      ]},
    ];
  },
  outputFileTracingIncludes:{"/mcp":["./TRIVIA_GENERATION_MANUAL.md","./TRIVIA_CREATIVE_GUIDELINES.md",
    "./TRIVIA_MULTIMEDIA_PROTOCOL.md","./TRIVIA_INTEGRATION_HANDOFF.md"]},
  serverExternalPackages: ["firebase-admin"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
