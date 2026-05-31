import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const port = Number(process.env.PORT ?? 4000);

if (process.env.AI_PROVIDER === "gemini" && !process.env.GEMINI_API_KEY) {
  console.error("FATAL: AI_PROVIDER=gemini but GEMINI_API_KEY is not set.");
  process.exit(1);
}

const app = createApp();

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
