import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

// Runs api/match.ts during `npm run dev`. On Vercel the file is deployed as a function.
function localApi(): Plugin {
  return {
    name: "local-api",
    configureServer(server) {
      server.middlewares.use("/api/match", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          return res.end();
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk);
        const { POST } = await server.ssrLoadModule("/api/match.ts");
        const response: Response = await POST(
          new Request("http://localhost/api/match", { method: "POST", body: Buffer.concat(chunks) }),
        );
        res.statusCode = response.status;
        res.setHeader("Content-Type", "application/json");
        res.end(await response.text());
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), "GEMINI_"));
  return { plugins: [react(), localApi()] };
});
