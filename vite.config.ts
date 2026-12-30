// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { fileURLToPath } from "node:url";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./frontend", import.meta.url)),
        "@backend": fileURLToPath(new URL("./backend", import.meta.url)),
      },
    },
  },
  nitro: { preset: "node-server" },
  tanstackStart: {
    srcDirectory: "frontend",
    router: {
      routesDirectory: "routes",
      generatedRouteTree: "routeTree.gen.ts",
    },
    // Redirect TanStack Start's bundled entries to backend/ (SSR error wrapper + global middleware).
    server: { entry: "../backend/server" },
    start: { entry: "../backend/start" },
    importProtection: {
      behavior: "error",
      client: {
        files: [
          "**/server/**",
          "**/backend/api/**",
          "**/backend/db/**",
          "**/backend/integrations/**",
          "**/backend/lib/**",
        ],
        specifiers: ["server-only"],
      },
    },
  },
});
