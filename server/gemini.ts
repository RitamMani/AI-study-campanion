import { GoogleGenAI, Type } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error(
        "GEMINI_API_KEY environment variable is not configured. Please add it in the Secrets panel in AI Studio settings."
      );
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// 1. Generate study flashcards
export async function generateFlashcards(topic: string, noteContent?: string) {
  const ai = getAI();
  const prompt = noteContent
    ? `Create 5 to 8 interactive, high-quality study flashcards based on this study note. Topic: "${topic}". Note content:\n${noteContent}`
    : `Create 5 to 8 interactive, high-quality study flashcards covering the key concepts of the study topic: "${topic}".`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: prompt,
    config: {
      systemInstruction: "You are an expert educator who creates engaging, highly effective active-recall flashcards. Ensure answers are clear, concise, and conceptually sound.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        required: ["title", "description", "cards"],
        properties: {
          title: {
            type: Type.STRING,
            description: "A short, fitting title for the deck.",
          },
          description: {
            type: Type.STRING,
            description: "A brief description of what these flashcards cover.",
          },
          cards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ["front", "back"],
              properties: {
                front: {
                  type: Type.STRING,
                  description: "The question or prompt on the front of the flashcard.",
                },
                back: {
                  type: Type.STRING,
                  description: "The clear and informative explanation or answer on the back.",
                },
              },
            },
          },
        },
      },
    },
  });

  if (!response.text) {
    throw new Error("No response received from Gemini.");
  }

  return JSON.parse(response.text.trim());
}

// 2. Summarize notes and generate key terms + action items
export async function summarizeNote(title: string, content: string) {
  const ai = getAI();
  const prompt = `Please summarize my study note.
Title: ${title}
Content:
${content}`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: prompt,
    config: {
      systemInstruction: "You are an advanced AI study assistant. Produce highly organized summaries with clear key terms, and actionable checklist items based on the provided material.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        required: ["summary", "keyTerms", "actionItems"],
        properties: {
          summary: {
            type: Type.STRING,
            description: "A concise, well-structured, 2-3 sentence overview of the note content.",
          },
          keyTerms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ["term", "definition"],
              properties: {
                term: { type: Type.STRING },
                definition: { type: Type.STRING },
              },
            },
            description: "Key terminology or vocabulary defined from the text.",
          },
          actionItems: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Clear next steps, exercises, or tasks the user should do to master this topic.",
          },
        },
      },
    },
  });

  if (!response.text) {
    throw new Error("No response received from Gemini.");
  }

  return JSON.parse(response.text.trim());
}

// 3. Proactively analyze task list and recommend prioritizations, risk levels, and custom schedule advice
export async function analyzeAndRecommend(tasks: any[], query?: string, timeInfo?: string) {
  const ai = getAI();
  
  const tasksContext = tasks.map(t => ({
    id: t.id,
    title: t.title,
    description: t.description || "",
    deadline: t.deadline,
    priority: t.priority,
    status: t.status,
    tags: t.tags || []
  }));

  const systemInstruction = 
    "You are an elite productivity coach and study master. " +
    "Analyze the user's current tasks and deadline risks proactively. " +
    "Provide customized prioritizations, alert them to urgent deadlines, " +
    "and give specific, highly tactical study / work schedule advice. " +
    "Ensure recommendations are direct, encouraging, and clear.";

  const prompt = `Current Local Time Context: ${timeInfo || new Date().toISOString()}
Tasks: ${JSON.stringify(tasksContext)}
User's Message/Topic of Focus (Optional): ${query || "Provide a proactive productivity and deadline audit."}

Evaluate the tasks. Highlight tasks with high risk of missing deadlines (e.g. deadlines close relative to current time).
Suggest optimal prioritizations, study recommendations, and step-by-step guidance.`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        required: ["priorityAdvice", "deadlineAlerts", "actionPlan", "studyTips"],
        properties: {
          priorityAdvice: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ["taskId", "suggestedPriority", "reason"],
              properties: {
                taskId: { type: Type.STRING, description: "The ID of the task." },
                suggestedPriority: { type: Type.STRING, description: "high, medium, or low" },
                reason: { type: Type.STRING, description: "Why this priority is recommended based on urgency and impact." },
              }
            },
            description: "Suggested prioritizations for the existing tasks."
          },
          deadlineAlerts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Bullet points warning about tasks nearing deadlines or at risk."
          },
          actionPlan: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "A chronological list of what the user should execute first to maximize productivity."
          },
          studyTips: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Proactive tips specifically tailored to academic, learning, or general focus techniques (e.g. Pomodoro intervals, active recall recommendations)."
          }
        }
      }
    }
  });

  if (!response.text) {
    throw new Error("No response received from Gemini.");
  }

  return JSON.parse(response.text.trim());
}
