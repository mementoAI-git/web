/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

/** Set at build time by vite.config.ts; absent in tests. */
declare const __APP_BUILD__: { commit: string; builtAt: string } | undefined;
