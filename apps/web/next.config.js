import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
	turbopack: {
		root: resolve(__dirname, '..', '..'),
	},
	serverExternalPackages: ['@prisma/client', 'prisma', '@prisma/engines'],
};

export default nextConfig;
