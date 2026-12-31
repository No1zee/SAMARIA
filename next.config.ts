import type { NextConfig } from "next";
import NextBundleAnalyzer from "@next/bundle-analyzer";

const withBundleAnalyzer = NextBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ["localhost:4000", "192.168.100.7:4000", "192.168.100.7"],
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion", "gsap"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.samaria.tech",
        pathname: "**",
      },
      {
        protocol: "https",
        hostname: "samaria.tech",
        pathname: "**",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/assets/aistudio/content_3A_2F_2Fcom.whatsapp.provider_d5fc19ea.pdf",
        destination: "/assets/samaria-company-profile.pdf",
        permanent: true,
      },
    ];
  },
};

export default withBundleAnalyzer(nextConfig);
