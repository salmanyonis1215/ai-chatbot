import conversationRoutes from "./routes/conversation.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import connectDB from "./config/db.js";
import chatRoutes from "./routes/chat.js";
dotenv.config();

const app = express();

connectDB();
app.use(cors({
  origin: "http://localhost:5177",
  credentials: true
}));

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/conversations", conversationRoutes);
app.get("/", (req, res) => {
  res.json({
    message: "AI Chatbot API is running successfully 🚀",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `Server running on http://localhost:${PORT}`
  );
});