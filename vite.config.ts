import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { lingoCompilerPlugin } from "@lingo.dev/compiler/vite";

// The translation compiler otherwise reports builds to its maker.
process.env.DO_NOT_TRACK = "1";

/**
 * The OpenAI key that translates new text at build time. CI passes it in; on a
 * developer's machine it comes from the API's .env beside this app.
 */
function translationKey(env: Record<string, string>) {
  if (env.OPENAI_API_KEY) return env.OPENAI_API_KEY;
  try {
    const apiEnv = readFileSync(new URL("../api/.env", import.meta.url), "utf8");
    return apiEnv.match(/^OPENAI_API_KEY=["']?([^"'\s]+)/m)?.[1];
  } catch {
    return undefined;
  }
}

/** How the AI should translate: the app's own words, not literal ones. */
const TRANSLATION_PROMPT = `Translate the user interface of Memento, a warm personal app where people save their life stories and talk to their Memento, from {SOURCE_LOCALE} to {TARGET_LOCALE}. Keep the brand name "Memento" as is and the phrase "your Memento" as "tu Memento". Use the informal "tú". Keep it short, natural and friendly, the way a native speaker would write an app, not a literal translation. Keep placeholders, tags and punctuation exactly as given.`;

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
  const openAiKey = translationKey(env);
  if (openAiKey) process.env.OPENAI_API_KEY = openAiKey;
  return {
    plugins: [
      // Translates the app's text at build time; it has to run before React's plugin.
      lingoCompilerPlugin({
        sourceRoot: "src",
        sourceLocale: "en",
        targetLocales: ["es"],
        models: { "*:*": "openai:gpt-5.4-mini" },
        prompt: TRANSLATION_PROMPT,
        localePersistence: { type: "cookie", config: { name: "memento-locale", maxAge: 31536000 } },
        // Without a key, builds use the committed translations and fail if any are missing.
        buildMode: openAiKey ? "translate" : "cache-only",
      }),
      react(),
      svgr(),
    ],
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
