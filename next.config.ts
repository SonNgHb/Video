import type { NextConfig } from 'next'

const isElectronBuild = process.env.ELECTRON_BUILD === 'true';

const nextConfig: NextConfig = {
    output: isElectronBuild ? 'export' : undefined,
    trailingSlash: true,
    images: {
        unoptimized: true,
    },
    assetPrefix: isElectronBuild ? './' : undefined,
}

export default nextConfig