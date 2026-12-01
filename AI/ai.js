import express from "express";
import serveIndex from "serve-index";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const rootDir = path.join(__dirname, "..");

app.use(
  "/",
  express.static(rootDir),
  serveIndex(rootDir, {
    icons: true,
    view: "details"
  })
);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});