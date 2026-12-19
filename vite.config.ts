import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { execSync } from "node:child_process";

/** The commit this build came from, for Settings' version details. */
function buildCommit(env: Record<string, string>) {
  const fromCi = env.VERCEL_GIT_COMMIT_SHA || env.VITE_APP_VERSION;
  if (fromCi) return fromCi.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "dev";
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), svgr()],
    define: {
      __APP_BUILD__: JSON.stringify({ commit: buildCommit(env), builtAt: new Date().toISOString() }),
    },
    server: {
      proxy: env.VITE_API_BASE_URL
        ? {
            "^/profile/": {
              target: env.VITE_API_BASE_URL,
              changeOrigin: true,
              rewrite: (url: string) =>
                url.replace(/^\/profile\//, "/public/profiles/"),
              configure: (proxy) =>
                proxy.on("proxyReq", (req) => {
                  req.removeHeader("cookie");
                  req.removeHeader("authorization");
                }),
            },
          }
        : undefined,
    },
    resolve: {
      // Voice effects and the app must share the same React runtime.
      dedupe: ["react", "react-dom"],
      alias: {
        "@": path.resolve(fileURLToPath(new URL(".", import.meta.url)), "src"),
      },
    },
  };
});
