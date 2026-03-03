/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Exclude native modules from webpack bundling
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Mark aerospike and its native dependencies as external
      config.externals = config.externals || [];
      config.externals.push('aerospike', 'bindings');
    }
    return config;
  },
};

export default nextConfig;
