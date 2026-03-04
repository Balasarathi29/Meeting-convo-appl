/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Disabling strict mode for WebRTC development ease
  images: {
    domains: ["localhost"],
  },
};

module.exports = nextConfig;
