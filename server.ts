import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { analyzeAndRecommend, generateFlashcards, summarizeNote } from "./server/gemini";

// Load environment variables
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // 1. Proactive Productivity & Deadline Analysis
  app.post("/api/recommendations", async (req, res) => {
    try {
      const { tasks, query, timeInfo } = req.body;
      const result = await analyzeAndRecommend(tasks || [], query, timeInfo);
      res.json({ success: true, ...result });
    } catch (error: any) {
      console.error("Recommendations API error:", error);
      res.status(500).json({ success: false, error: error.message || "Failed to analyze tasks." });
    }
  });

  // 2. Flashcard Deck Generation
  app.post("/api/flashcards/generate", async (req, res) => {
    try {
      const { topic, noteContent } = req.body;
      if (!topic) {
        return res.status(400).json({ success: false, error: "Topic is required" });
      }
      const result = await generateFlashcards(topic, noteContent);
      res.json({ success: true, ...result });
    } catch (error: any) {
      console.error("Flashcards API error:", error);
      res.status(500).json({ success: false, error: error.message || "Failed to generate flashcards." });
    }
  });

  // 3. Notepad AI Summarization & Key terms
  app.post("/api/notepad/summarize", async (req, res) => {
    try {
      const { title, content } = req.body;
      if (!content) {
        return res.status(400).json({ success: false, error: "Content is required" });
      }
      const result = await summarizeNote(title || "Untitled Note", content);
      res.json({ success: true, ...result });
    } catch (error: any) {
      console.error("Summarization API error:", error);
      res.status(500).json({ success: false, error: error.message || "Failed to summarize note." });
    }
  });

  // Vite middleware for dev or Static Files for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve client-side React app for all other routes
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Productivity Companion running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
