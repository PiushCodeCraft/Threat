import express from "express";
import cors from "cors";
import OpenAI from "openai";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20
});
app.use("/api/threats/analyze", limiter);
const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// ✅ Test route
app.get("/", (req, res) => {
    res.send("🚀 ThreatLens Backend running (Hybrid AI + Rules)");
});

// ✅ Threat detection API (HYBRID)
app.post("/api/threats/analyze", async (req, res) => {
    const { text = "", links = [] } = req.body;

    let risk = "low";
    let reason = "No obvious threat detected";

    const lowerText = text.toLowerCase();

    // 🚨 RULES (fast detection)
    if (lowerText.includes("urgent") && lowerText.includes("password")) {
        risk = "high";
        reason = "Phishing attempt: urgency + password request";
    }

    else if (
        lowerText.includes("verify account") ||
        lowerText.includes("login immediately") ||
        lowerText.includes("bank") ||
        lowerText.includes("otp")
    ) {
        risk = "high";
        reason = "Suspicious phishing language detected";
    }

    else if (
        links.some(link =>
            link.includes("bit.ly") ||
            link.includes("tinyurl") ||
            link.includes("goo.gl")
        )
    ) {
        risk = "high";
        reason = "Suspicious shortened link detected";
    }

    else if (
        lowerText.includes("free money") ||
        lowerText.includes("win prize") ||
        lowerText.includes("claim reward")
    ) {
        risk = "high";
        reason = "Scam or reward-based phishing detected";
    }

    // 🤖 AI FALLBACK (only if not clearly high risk)
    else {
        try {
            const content = text.slice(0, 4000);
            const prompt = `
You are a cybersecurity threat detection system.

Analyze the following webpage content and classify it.

Look for:
- phishing attempts
- suspicious links
- scams
- impersonation
- login/password requests

Return ONLY JSON:
{
  "risk": "low | medium | high",
  "reason": "short explanation"
}

Content:
${content}
`;

            const response = await client.chat.completions.create({
                model: "gpt-4o-mini",
                messages: [{ role: "user", content: prompt }],
                temperature: 0.2,
            });

            const textResponse = response.choices[0].message.content;

            try {
                const aiResult = JSON.parse(textResponse);
                risk = aiResult.risk || "medium";
                reason = aiResult.reason || "AI-based analysis";
            } catch {
                risk = "medium";
                reason = "AI response parsing failed";
            }

        } catch (err) {
            console.error("🔥 AI Error:", err.message);
            risk = "medium";
            reason = "AI analysis temporarily unavailable";

        }
    }
    res.json({ risk, reason });
});

// ✅ Start server
app.listen(5000, () => {
    console.log("🚀 Server running on http://localhost:5000");
});