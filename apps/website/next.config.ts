import type { NextConfig } from "next";

const imageHost = process.env.NEXT_PUBLIC_R2_IMAGE_HOST;
const staticExport = process.env.NEXT_STATIC_EXPORT === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["*.trycloudflare.com"],
  ...(staticExport ? { output: "export" as const } : {
    async rewrites() {
      const backend = "http://127.0.0.1:8080";
      const cms = "http://127.0.0.1:3001";
      return {
        beforeFiles: [
          // Proxy the React CMS behind the same-origin website tunnel.
          { source: "/admin", destination: `${cms}/` },
          { source: "/admin/:path*", destination: `${cms}/:path*` },
          { source: "/static/:path*", destination: `${cms}/static/:path*` },
          { source: "/ta-logo.svg", destination: `${cms}/ta-logo.svg` },
          { source: "/manifest.json", destination: `${cms}/manifest.json` },
          // Keep API calls same-origin so remote admins never call their own localhost.
          { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
        ],
      };
    },
  }),
  images: {
    unoptimized: staticExport || !imageHost,
    remotePatterns: imageHost
      ? [{ protocol: "https", hostname: imageHost, pathname: "/**" }]
      : [],
  },
};

export default nextConfig;
