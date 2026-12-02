import type { NextConfig } from "next";

const imageHost = process.env.NEXT_PUBLIC_R2_IMAGE_HOST;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: imageHost
      ? [{ protocol: "https", hostname: imageHost, pathname: "/**" }]
      : [],
  },
};

export default nextConfig;
