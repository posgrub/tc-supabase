/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Disable static optimization for all pages
  experimental: {
    serverActions: true,
    // Disable automatic static optimization
    runtime: 'nodejs',
    // Force dynamic rendering
    forceDynamic: true
  },
  // Configure page extensions
  pageExtensions: ['tsx', 'ts', 'jsx', 'js'],
  // Configure webpack
  webpack: (config) => {
    return config;
  }
};

module.exports = nextConfig; 