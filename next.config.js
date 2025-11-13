/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    esmExternals: true,
  },
  webpack: (config, { isServer }) => {
    // Avoid bundling native node backends from onnxruntime-node in the browser
    if (!isServer) {
      config.resolve = config.resolve || {};
      config.resolve.alias = config.resolve.alias || {};
      config.resolve.alias["onnxruntime-node"] = false;
      config.resolve.alias["fs"] = false;
      config.resolve.alias["path"] = false;
    }
    // Exclude onnxruntime-node native backend from bundling entirely
    const externals = config.externals || [];
    externals.push(function (_context, request, callback) {
      if (request && (request === 'onnxruntime-node' || request.startsWith('onnxruntime-node/'))) {
        return callback(null, 'commonjs ' + request);
      }
      callback();
    });
    config.externals = externals;
    return config;
  },
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
      ],
    },
  ],
};

module.exports = nextConfig;
