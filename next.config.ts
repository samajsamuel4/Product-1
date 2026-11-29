import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite', 'pdfkit', 'pdf-parse'],
}

export default nextConfig
