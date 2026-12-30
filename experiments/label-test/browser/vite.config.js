import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

// small local server parts: photo files, the list of ids, and saving results
const bench = {
  name: "bench",
  configureServer(s) {
    s.middlewares.use((req, res, next) => {
      const [, kind, name = ""] = decodeURIComponent(req.url.split("?")[0]).split("/");
      if (!/^[\w.-]*$/.test(name)) return next();
      if (kind === "photos") { res.setHeader("content-type", "image/jpeg"); return fs.createReadStream(path.join(root, "data/photos", name)).pipe(res); }
      if (kind === "ids") return res.end(JSON.stringify(JSON.parse(fs.readFileSync(path.join(root, "data/split.json"), "utf8"))[name]));
      if (kind === "save" && req.method === "POST") {
        fs.mkdirSync(path.join(root, "out"), { recursive: true });
        return req.pipe(fs.createWriteStream(path.join(root, "out", name + ".json"))).on("finish", () => res.end("ok"));
      }
      if (kind === "flat" && req.method === "POST") {
        fs.mkdirSync(path.join(root, "out/flat"), { recursive: true });
        return req.pipe(fs.createWriteStream(path.join(root, "out/flat", name))).on("finish", () => res.end("ok"));
      }
      next();
    });
  },
};

export default {
  plugins: [bench],
  // old-style packages need converting, the reader itself must stay unbundled so its worker file is found
  optimizeDeps: { exclude: ["@paddleocr/paddleocr-js"], include: ["@paddleocr/paddleocr-js > clipper-lib", "@paddleocr/paddleocr-js > js-yaml", "@paddleocr/paddleocr-js > @techstark/opencv-js", "onnxruntime-web"] },
  worker: { format: "es" },
  // these two headers let the browser use several processor threads
  server: { hmr: false, port: 5199, strictPort: true, headers: { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" } },
};
