import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { qualities: [75, 85] },
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
};

export default nextConfig;
