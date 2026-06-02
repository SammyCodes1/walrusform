const fs = require('fs');
const path = require('path');

// 1. Add 'use client' to pages
const pages = [
  'src/app/admin/[formId]/page.tsx',
  'src/app/builder/page.tsx',
  'src/app/f/[formId]/page.tsx',
  'src/app/dashboard/page.tsx'
];

pages.forEach(p => {
  const fullPath = path.join(__dirname, '..', p);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    if (!content.startsWith("'use client'")) {
      // Remove any existing use client
      content = content.replace(/'use client';?\s*/g, '');
      content = "'use client'\n\n" + content.trimStart();
      fs.writeFileSync(fullPath, content);
      console.log(\`Added 'use client' to \${p}\`);
    }
  }
});

// 2. Add guard to src/lib/submissionIndex.ts
const subIndexPath = path.join(__dirname, '../src/lib/submissionIndex.ts');
if (fs.existsSync(subIndexPath)) {
  let subIndex = fs.readFileSync(subIndexPath, 'utf8');
  if (!subIndex.includes('This file is browser-only')) {
    subIndex = "// This file is browser-only. Never import in server components.\n" + subIndex;
    fs.writeFileSync(subIndexPath, subIndex);
    console.log('Added guard to submissionIndex.ts');
  }
}

// 3. Remove 'use server' and mysten/walrus imports from src/lib/walrus.ts
const walrusTsPath = path.join(__dirname, '../src/lib/walrus.ts');
if (fs.existsSync(walrusTsPath)) {
  let walrusTs = fs.readFileSync(walrusTsPath, 'utf8');
  walrusTs = walrusTs.replace(/'use server';?\n?/g, '');
  
  // Remove mysten/walrus import and getWalrusClient function
  walrusTs = walrusTs.replace(/import \{.*?\} from '@mysten\/walrus'\n?/g, '');
  walrusTs = walrusTs.replace(/import \{ SuiGrpcClient \} from '@mysten\/sui\/grpc'\n?/g, '');
  walrusTs = walrusTs.replace(/export function getWalrusClient\(\) \{[\s\S]*?\}\n/g, '');
  
  const header = `// src/lib/walrus.ts
// Browser-only HTTP client for Walrus storage
// Uses fetch() only — no SDK, no WASM

const PUBLISHER = 'https://publisher.walrus-testnet.walrus.space'
const AGGREGATOR = 'https://aggregator.walrus-testnet.walrus.space'
`;
  if (!walrusTs.includes('Browser-only HTTP client')) {
    walrusTs = header + '\n' + walrusTs;
  }
  
  fs.writeFileSync(walrusTsPath, walrusTs);
  console.log('Cleaned up walrus.ts');
}

// 4. Update next.config.mjs
const nextConfigPath = path.join(__dirname, '../next.config.mjs');
const nextConfigContent = `/** @type {import('next').NextConfig} */
const nextConfig = {
  optimizeFonts: false,
  serverExternalPackages: ['@mysten/walrus', '@mysten/sui'],
  
  transpilePackages: ['@mysten/dapp-kit'],
  
  webpack: (config, { isServer }) => {
    
    if (isServer) {
      // On server builds completely exclude walrus-related modules
      config.resolve.alias = {
        ...config.resolve.alias,
        '@mysten/walrus': false,
        // Also alias our own walrus lib to a stub on server
        '@/lib/walrus': false,
        '@/lib/submissionIndex': false,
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
      test: /\\.wasm$/,
      type: 'asset/resource',
    })
    
    return config
  },
  
  experimental: {
    esmExternals: 'loose',
  },
}

export default nextConfig
`;
fs.writeFileSync(nextConfigPath, nextConfigContent);
console.log('Updated next.config.mjs');

// 5. Create stubs
const walrusClientTs = `// This file ensures walrus is only imported client-side
export * from './walrus'`;
fs.writeFileSync(path.join(__dirname, '../src/lib/walrus.client.ts'), walrusClientTs);

const walrusServerTs = `// Safe server-side stub — returns nothing
export const uploadJSONToWalrus = async () => ''
export const fetchJSONFromWalrus = async () => ({})
export const uploadFileToWalrus = async () => ''
export const fetchFormSchema = async () => ({} as any)
export const fetchSubmission = async () => ({} as any)
export const getWalrusBlobURL = () => ''
export const uploadSubmission = async () => ''
export const uploadFormSchema = async () => ''
export const fetchBlobAsURL = async () => ''
export const uploadImageToWalrus = async () => ({ blobId: '', previewUrl: '' })
export const uploadPDFToWalrus = async () => ({ blobId: '', fileName: '', fileSize: 0 })`;
fs.writeFileSync(path.join(__dirname, '../src/lib/walrus.server.ts'), walrusServerTs);

// 6. Dynamic Imports replacements
function replaceTopLevelImports(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  // We need to carefully remove top-level imports and replace them inside async functions.
  // Actually, wait! The user instructed to replace ALL top-level walrus/submissionIndex imports with dynamic imports inside async functions.
  // But doing regex replacement for this logic might be too brittle. 
  // Let me replace the specific lines instead.
}
