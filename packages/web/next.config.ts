import type { NextConfig } from "next";
import { withGluestackUI } from "@gluestack/ui-next-adapter";
import path from "path";

// Use STATIC_EXPORT=1 to enable static export (for Firebase Hosting deployment)
// In dev mode, we need server-side API routes for auth callback proxy
const useStaticExport = process.env.STATIC_EXPORT === '1';

// Monorepo root node_modules for proper resolution
const rootNodeModules = path.resolve(__dirname, '../../node_modules');

const nextConfig: NextConfig = {
  transpilePackages: ['@meteotrack/shared', '@meteotrack/ctx-precision-ag', '@meteotrack/ctx-precision-ag-smart'],
  ...(useStaticExport ? { output: 'export' as const } : {}),
  webpack: (config) => {
    // Add root node_modules for monorepo resolution
    config.resolve.modules = [
      path.resolve(__dirname, 'node_modules'),
      rootNodeModules,
      ...(config.resolve.modules || []),
    ];
    // Explicit alias for firebase subpackages (hoisted to root in monorepo)
    const firebasePkg = path.resolve(rootNodeModules, 'firebase');
    config.resolve.alias = {
      ...config.resolve.alias,
      'firebase/app': path.resolve(firebasePkg, 'app'),
      'firebase/auth': path.resolve(firebasePkg, 'auth'),
      'firebase/firestore': path.resolve(firebasePkg, 'firestore'),
      'firebase/functions': path.resolve(firebasePkg, 'functions'),
      'firebase/storage': path.resolve(firebasePkg, 'storage'),
    };
    // Ensure nested dependencies also resolve from root
    config.resolveLoader = config.resolveLoader || {};
    config.resolveLoader.modules = [
      rootNodeModules,
      ...(config.resolveLoader.modules || []),
    ];
    return config;
  },
};

export default withGluestackUI(nextConfig);
