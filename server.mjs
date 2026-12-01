import express from "express";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static("."));

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash"
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// SMART MODEL SWITCHER
async function generateAI(prompt, jsonMode = false) {
    for (const model of MODELS) {
        try {
            const config = jsonMode
                ? { responseMimeType: "application/json" }
                : {};

            const response = await ai.models.generateContent({
                model: model,
                contents: prompt,
                config: config
            });
            return response.text;
        } catch (error) {
            console.warn(`Model ${model} skipped (${error.status || "NETWORK"}):`, error.message);
            if (error.status === 503 || !error.status) {
                await wait(1500);
            }
            continue;
        }
    }
    throw new Error("Daily quota reached. Please create a new project API key in Google AI Studio.");
}

// CHAT API
app.post("/api/chat", async (req, res) => {
    try {
        const { message } = req.body;

        if (!message) {
            return res.status(400).json({ error: "Message is required" });
        }

        const reply = await generateAI(
            "You are Study Mate AI, a friendly educational assistant. Explain in simple English. " + message
        );

        res.json({ reply });

    } catch (error) {
        console.error("Chat Error:", error);
        res.status(500).json({ error: error.message || "Gemini chat failed" });
    }
});

// INTERACTIVE QUIZ API
app.post("/api/quiz", async (req, res) => {
    try {
        const { topic } = req.body;

        const prompt = `Create 5 multiple choice questions about "${topic}".
Return ONLY a valid JSON array with no markdown, no code blocks, and no extra text:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answer": 0
  }
]
Where "answer" is the 0-based index (0, 1, 2, or 3) of the correct option.`;

        let rawText = await generateAI(prompt, true);
        rawText = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();

        const questions = JSON.parse(rawText);
        res.json({ questions });

    } catch (error) {
        console.error("Quiz Error:", error);
        res.status(500).json({ error: error.message || "Quiz generation failed" });
    }
});

// NOTES API
app.post("/api/notes", async (req, res) => {
    try {
        const { topic } = req.body;

        const notes = await generateAI(
            `Create clear, detailed student study notes in simple English about ${topic}. Use headings and bullet points.`
        );

        res.json({ notes });

    } catch (error) {
        console.error("Notes Error:", error);
        res.status(500).json({ error: error.message || "Notes generation failed" });
    }
});

// SUMMARIZER API
app.post("/api/summarize", async (req, res) => {
    try {
        const { text } = req.body;

        const summary = await generateAI(
            `Summarize this study material in simple English. Keep important points:\n${text}`
        );

        res.json({ summary });

    } catch (error) {
        console.error("Summary Error:", error);
        res.status(500).json({ error: error.message || "Summarization failed" });
    }
});

// START SERVER
app.listen(PORT, () => {
    console.log(`Study Mate AI running at http://localhost:${PORT}`);
});