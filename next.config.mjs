/** @type {import('next').NextConfig} */
const nextConfig = {
  optimizeFonts: true,
  
  experimental: {
    serverComponentsExternalPackages: ['@mysten/walrus', '@mysten/sui'],
    esmExternals: 'loose',
    serverActions: {
      bodySizeLimit: '50mb',
    },
  },
  
  transpilePackages: ['@mysten/dapp-kit'],
  
  webpack: (config, { isServer }) => {
    
    if (isServer) {
      // Only exclude the native @mysten/walrus SDK (WASM) on server
      // Our own @/lib/walrus is pure fetch now and must NOT be aliased
      config.resolve.alias = {
        ...config.resolve.alias,
        '@mysten/walrus': false,
      }
    }
    
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
      layers: true,
    }
    
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
      crypto: false,
      path: false,
      os: false,
      stream: false,
      buffer: false,
    }
    
    // Prevent webpack from trying to process .wasm files as JS
    config.module.rules.push({
      test: /\.wasm$/,
      type: 'asset/resource',
    })
    
    return config
  },
}

export default nextConfig
