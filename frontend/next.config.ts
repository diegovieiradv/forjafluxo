import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Raiz do Turbopack.
   *
   * Sem ela, o Next avisa que o `package-lock.json` do monorepo está "fora do
   * repositório atual" — porque a raiz Git do monorepo fica dois níveis acima.
   * Apontar para este diretório resolve o warning e ancora o cache de build.
   */
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
