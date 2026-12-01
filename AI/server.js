import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";
import cors from "cors";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("."));

const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1"
});

app.post("/chat", async (req, res) => {
    try {
        const response = await client.responses.create({
            model: "openai/gpt-oss-20b",
            input: req.body.prompt
        });

        res.json({
            response: response.output_text
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            response: "Server error"
        });
    }
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});