import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  output: "export",
  outputFileTracingRoot: process.cwd(),
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    ...(process.env.NEXT_PUBLIC_IMAGE_TRANSFORM_URL
      ? {
          loader: "custom" as const,
          loaderFile: "./lib/cloudflare-image-loader.ts",
        }
      : { unoptimized: true }),
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.milk-yeller.com",
      },
    ],
  },
};

export default nextConfig;
