
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

app.get("/", (req, res) => {
    res.send("Varun Chatbot Backend is Running!");
});

app.post("/api/chat", async (req, res) => {
    try {
        const { messages } = req.body;

        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                error: "Please provide a message."
            });
        }

        const groqMessages = messages
            .filter(message =>
                ["user", "model"].includes(message.role) &&
                typeof message.text === "string"
            )
            .map(message => ({
                role: message.role === "model" ? "assistant" : "user",
                content: message.text
            }));

        const completion = await groq.chat.completions.create({
            messages: groqMessages,
            model: "openai/gpt-oss-120b"
        });

        const reply = completion.choices[0].message.content;

        res.json({ reply });

    } catch (error) {
        console.error("Groq API Error:", error);
        res.status(500).json({
            error: "Unable to generate a response. Please try again."
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Varun Chatbot server running on port ${PORT}`);
});
