import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**', // Adjust to specific domains if needed (e.g., 'your-image-host.com')
      },
    ],
  },
};

export default nextConfig;