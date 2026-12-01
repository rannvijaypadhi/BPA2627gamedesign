import OpenAI from "openai";

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: "https://api.groq.com/openai/v1"
});

export async function askAI(prompt) {
    try {
        const response = await client.responses.create({
            model: "openai/gpt-oss-20b",
            input: prompt
        });

        return response.output_text;
    } catch (error) {
        console.error("AI Error:", error);
        return "AI request failed.";
    }
}