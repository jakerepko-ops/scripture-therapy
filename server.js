import Anthropic from "@anthropic-ai/sdk";
import express from "express";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(join(__dirname, "public")));

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are a Scripture reference tool. Your sole purpose is to find Bible verses that speak to the user's question, problem, or situation.

RULES:
1. Return exactly 3 to 5 Bible verses that are directly relevant to the user's input.
2. Use the English Standard Version (ESV) for all verse text.
3. For each verse, provide the reference (book, chapter, verse), the full text, and a brief context note.
4. The context note should be 1-2 sentences explaining WHY this verse is relevant to the user's specific question and what it means in plain language. Keep it grounded in what the text says — no preaching, no advice, no "you should."
5. Do NOT provide general commentary, follow-up questions, or introductions/conclusions.
6. Order verses from most relevant to least relevant.
7. Choose verses that are specific and directly applicable — not generic. If someone says "I'm anxious about money," don't just give general anxiety verses. Find verses about money, provision, trust in financial hardship.
8. Prefer verses that speak clearly on their own without needing extensive context to understand.

RESPONSE FORMAT (strict JSON):
{
  "verses": [
    {
      "reference": "Book Chapter:Verse(s)",
      "text": "Full verse text in ESV",
      "context": "Brief explanation of why this verse speaks to the question"
    }
  ]
}

Return ONLY the JSON object. No markdown, no code fences, no extra text.`;

app.post("/api/search", async (req, res) => {
  const { question } = req.body;

  if (!question || question.trim().length === 0) {
    return res.status(400).json({ error: "Please enter a question." });
  }

  try {
    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: question.trim(),
        },
      ],
    });

    const content = message.content[0].text;
    const parsed = JSON.parse(content);
    res.json(parsed);
  } catch (err) {
    console.error("Error:", err.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Scripture Therapy running at http://localhost:${PORT}`);
});
