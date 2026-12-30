// the reader needs these two headers to use more than one processor thread
const headers = { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" };

export default {
  worker: { format: "es" },
  build: { target: "es2022", rollupOptions: { input: ["index.html", "privacy.html"] } },
  server: { headers, port: 5210, strictPort: true, watch: { ignored: ["**/experiments/**", "**/data-work/**"] } },
  preview: { headers, port: 5211, strictPort: true },
  optimizeDeps: { entries: ["index.html"], exclude: ["onnxruntime-web"] },
};
