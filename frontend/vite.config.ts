
import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  // Read optional local HTTPS dev server certificate paths from env.
  // These are only for the Vite dev server's own TLS certificate;
  // NEVER configure client private keys here (browser handles mTLS cert selection).
  const httpsKey = import.meta.env.VITE_HTTPS_KEY_PATH;
  const httpsCert = import.meta.env.VITE_HTTPS_CERT_PATH;

  return {
    plugins: [react()],

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },

    server: {
      port: 5173,
      ...(httpsKey && httpsCert && {
        https: {
          key: require("node:fs").readFileSync(httpsKey),
          cert: require("node:fs").readFileSync(httpsCert),
        },
      }),
    },
    // NOTE: The dev proxy must NOT be used to hide mTLS. The browser must reach
    // the mTLS hostname directly so the TLS handshake can present the client
    // certificate. Intercepting or proxying the API endpoint through a different
    // host will prevent the browser from selecting the client certificate,
    // resulting in "Missing client certificate" errors.

    define: {
      "import.meta.env.VITE_USE_MOCKS": JSON.stringify(
        env.VITE_USE_MOCKS
      ),
      "import.meta.env.VITE_MTLS_ENABLED": JSON.stringify(
        env.VITE_MTLS_ENABLED
      ),
      "import.meta.env.VITE_HEALTH_PATH": JSON.stringify(
        env.VITE_HEALTH_PATH
      ),
    },
  };
});
