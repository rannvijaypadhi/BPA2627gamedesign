import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(express.json());

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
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
    } catch (error) {
        console.error(error);
        res.status(500).json({
            response: "AI request failed."
        });
    }
});

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});