import express from "express";
import Conversation from "../models/Conversation.js";
import Message from "../models/Chat.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// ========================================
// CREATE NEW CONVERSATION
// ========================================

router.post("/", authMiddleware, async (req, res) => {
  try {
    const conversation = await Conversation.create({
      userId: req.user.userId,
      title: req.body.title || "New Chat",
      messages: [],
    });

    res.status(201).json({
      message: "Conversation created successfully",
      conversation,
    });
  } catch (error) {
    console.error("Create conversation error:", error);

    res.status(500).json({
      message: "Failed to create conversation",
    });
  }
});

// ========================================
// GET USER CONVERSATIONS
// ========================================

router.get("/", authMiddleware, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      userId: req.user.userId,
    }).sort({
      updatedAt: -1,
    });

    res.json({
      conversations,
    });
  } catch (error) {
    console.error("Get conversations error:", error);

    res.status(500).json({
      message: "Failed to get conversations",
    });
  }
});

// ========================================
// GET ONE CONVERSATION
// ========================================

// ========================================
// GET ONE CONVERSATION WITH MESSAGES
// ========================================

router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found",
      });
    }

    const messages = await Message.find({
      user: req.user.userId,
      conversation: req.params.id,
    }).sort({
      createdAt: 1,
    });

    res.json({
      conversation,
      messages,
    });
  } catch (error) {
    console.error("Get conversation error:", error);

    res.status(500).json({
      message: "Failed to get conversation",
    });
  }
});

// ========================================
// DELETE CONVERSATION
// ========================================

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const conversation = await Conversation.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found",
      });
    }

    res.json({
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    console.error("Delete conversation error:", error);

    res.status(500).json({
      message: "Failed to delete conversation",
    });
  }
});

export default router;