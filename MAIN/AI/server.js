import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.get("/", (req, res) => {
    res.send(`
        <h1>BPA Project Explorer</h1>
        <ul>
            <li><a href="/AI">AI</a></li>
            <li><a href="/MAIN/index.html">MAIN</a></li>
            <li><a href="/GRAPH/graph.html">GRAPH</a></li>
            <li><a href="/DIALOUGE/dialouge.html">DIALOUGE</a></li>
        </ul>
    `);
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});