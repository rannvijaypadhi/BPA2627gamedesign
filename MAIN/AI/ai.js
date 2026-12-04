import OpenAI from "openai";
import { load } from "yamljs";
//yaml stuff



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

        return response.output_text || "No response.";
    } catch (error) {
        console.error(error);
        return "AI request failed.";
    }
}
//kinda 