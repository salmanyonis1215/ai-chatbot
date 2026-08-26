import dotenv from "dotenv";
dotenv.config();

import express from "express";
import Groq from "groq-sdk";
import Conversation from "../models/Conversation.js";
import authMiddleware from "../middleware/authMiddleware.js";
import Message from "../models/Chat.js";

const router = express.Router();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { message, conversationId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        message: "Message is required",
      });
    }
    if (!conversationId) {
  return res.status(400).json({
    message: "conversationId is required",
  });
}

const conversation = await Conversation.findOne({
  _id: conversationId,
  userId: req.user.userId,
});

if (!conversation) {
  return res.status(404).json({
    message: "Conversation not found",
  });
}

  await Message.create({
  user: req.user.userId,
  conversation: conversationId,
  role: "user",
  content: message,
});

    // Send message to Groq
    const completion = await groq.chat.completions.create({
model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful, I am salman .",
        },
        {
          role: "user",
          content: message,
        },
      ],
    });

    const aiReply =
      completion.choices[0]?.message?.content ||
      "Sorry, I could not generate a response.";

    await Message.create({
  user: req.user.userId,
  conversation: conversationId,
  role: "assistant",
  content: aiReply,
});

    res.status(200).json({
      message: aiReply,
    });
  } catch (error) {
    console.error("Chat error:", error);

    res.status(500).json({
      message: "AI response failed",
      error: error.message,
    });
  }
});

export default router;