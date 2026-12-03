/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  output: "standalone",
  experimental: { instrumentationHook: true, serverComponentsExternalPackages: ["better-sqlite3"] },
};
