import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Initialize Gemini Client safely
let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini AI client successfully initialized server-side.");
  } else {
    console.warn("GEMINI_API_KEY is not defined in environment variables. Running in simulation-fallback mode.");
  }
} catch (error) {
  console.error("Failed to initialize Gemini Client:", error);
}

// Memory repositories for user persistence
let scheduleItems = [
  { id: "s1", title: "UI Architecture Design", startTime: "09:00", endTime: "11:30", category: "work", completed: true },
  { id: "s2", title: "Recreational Break & Lunch", startTime: "11:30", endTime: "12:30", category: "break", completed: true },
  { id: "s3", title: "UI Implementation (ChronosSense)", startTime: "13:00", endTime: "15:30", category: "work", completed: true },
  { id: "s4", title: "Sync: Engineering Team", startTime: "15:30", endTime: "16:00", category: "sync", completed: true },
  { id: "s5", title: "Development & AI Training", startTime: "16:00", endTime: "17:30", category: "work", completed: false },
  { id: "s6", title: "Personal Reading & Review", startTime: "18:00", endTime: "20:00", category: "personal", completed: false },
];

let trackingEvents = [
  { id: "t1", app: "VS Code", title: "server.ts — chronossense", startTime: "09:00", endTime: "11:15", category: "coding" },
  { id: "t2", app: "Slack", title: "General Engineering Chat", startTime: "11:15", endTime: "11:30", category: "meeting" },
  { id: "t3", app: "Firefox", title: "YouTube — Synthwave Focus Music", startTime: "11:30", endTime: "12:15", category: "entertainment" },
  { id: "t4", app: "VS Code", title: "App.tsx — React Sectograph component", startTime: "13:00", endTime: "15:05", category: "coding" },
  { id: "t5", app: "Firefox", title: "Twitter / X — Tech Feed", startTime: "15:05", endTime: "15:30", category: "social" },
  { id: "t6", app: "Zoom", title: "Sprint Sync Review", startTime: "15:30", endTime: "16:00", category: "meeting" },
  { id: "t7", app: "VS Code", title: "Index.css — styling the dial", startTime: "16:00", endTime: "17:15", category: "coding" },
];

let somaticLogs = [
  { timestamp: "10:30:00", sentiment: "Focused", stressScore: 25, posture: "Excellent", blinkRate: 11, luminance: 410, presenceDetected: true },
  { timestamp: "11:20:00", sentiment: "Neutral", stressScore: 40, posture: "Good", blinkRate: 14, luminance: 390, presenceDetected: true },
  { timestamp: "12:00:00", sentiment: "Distracted", stressScore: 18, posture: "Slumped", blinkRate: 15, luminance: 430, presenceDetected: true },
  { timestamp: "14:15:00", sentiment: "Focused", stressScore: 35, posture: "Good", blinkRate: 12, luminance: 420, presenceDetected: true },
  { timestamp: "15:15:00", sentiment: "Stressed", stressScore: 65, posture: "Slumped", blinkRate: 8, luminance: 425, presenceDetected: true },
  { timestamp: "15:50:00", sentiment: "Neutral", stressScore: 45, posture: "Leaning", blinkRate: 13, luminance: 210, presenceDetected: true },
];

// API Endpoints
app.get("/api/schedule", (req, res) => {
  res.json(scheduleItems);
});

app.post("/api/schedule", (req, res) => {
  const { title, startTime, endTime, category } = req.body;
  if (!title || !startTime || !endTime || !category) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const newItem = {
    id: `s_${Date.now()}`,
    title,
    startTime,
    endTime,
    category,
    completed: false
  };
  scheduleItems.push(newItem);
  res.status(201).json(newItem);
});

app.delete("/api/schedule/:id", (req, res) => {
  const { id } = req.params;
  scheduleItems = scheduleItems.filter(item => item.id !== id);
  res.json({ success: true });
});

app.post("/api/schedule/toggle/:id", (req, res) => {
  const { id } = req.params;
  scheduleItems = scheduleItems.map(item => 
    item.id === id ? { ...item, completed: !item.completed } : item
  );
  res.json({ success: true });
});

app.get("/api/tracking", (req, res) => {
  res.json(trackingEvents);
});

app.post("/api/tracking", (req, res) => {
  const { app: appName, title, startTime, endTime, category } = req.body;
  if (!appName || !title || !startTime || !endTime || !category) {
    res.status(400).json({ error: "Missing tracking attributes" });
    return;
  }
  const newEvent = {
    id: `t_${Date.now()}`,
    app: appName,
    title,
    startTime,
    endTime,
    category
  };
  trackingEvents.push(newEvent);
  res.status(201).json(newEvent);
});

app.delete("/api/tracking/:id", (req, res) => {
  const { id } = req.params;
  trackingEvents = trackingEvents.filter(ev => ev.id !== id);
  res.json({ success: true });
});

app.get("/api/somatic", (req, res) => {
  res.json(somaticLogs);
});

app.post("/api/somatic", (req, res) => {
  const { sentiment, stressScore, posture, blinkRate, luminance } = req.body;
  const now = new Date();
  const timestamp = now.toTimeString().split(' ')[0];
  const newLog = {
    timestamp,
    sentiment: sentiment || "Neutral",
    stressScore: typeof stressScore === 'number' ? stressScore : 30,
    posture: posture || "Good",
    blinkRate: typeof blinkRate === 'number' ? blinkRate : 12,
    luminance: typeof luminance === 'number' ? luminance : 300,
    presenceDetected: true,
  };
  somaticLogs.push(newLog);
  // Cap history at 20 logs to save memory
  if (somaticLogs.length > 20) {
    somaticLogs.shift();
  }
  res.status(201).json(newLog);
});

// Gemini-powered focus, sentiment and environment analysis
app.post("/api/analyze-somatic", async (req, res) => {
  const { image, moodText, telemetry } = req.body;

  // Set default telemetry options
  const blinkRate = telemetry?.blinkRate || 12;
  const posture = telemetry?.posture || "Good";
  const luminance = telemetry?.luminance || 350;
  const isAbsentSimulated = posture === "Absent";

  if (!ai) {
    // Simulation / Fallback generator if no API key is provided
    const textDesc = moodText ? `Mood check-in text: "${moodText}". ` : "";
    const mockStress = isAbsentSimulated ? 0 : (moodText && moodText.toLowerCase().includes("stress") ? 75 : Math.floor(Math.random() * 30) + 15);
    const mockSentiment = isAbsentSimulated ? "Neutral" : (moodText && moodText.toLowerCase().includes("stress") ? "Stressed" : (Math.random() > 0.5 ? "Focused" : "Neutral"));

    const feedbackText = isAbsentSimulated 
      ? `[SYNC FALLBACK] • Somatic Scanner: No presence detected. The camera viewport appears to show an empty chair. Hypnotic alignment holds space for your focus to return.`
      : `[HYPNO-SOMATIC SYNC]
• Visually detected ${posture.toLowerCase()} posturing under ambient lighting of ${luminance} lux.
• Stress appraisal has settled at ${mockStress}% (Sentiment: ${mockSentiment}).
• Suggestive Realignment: Your subconscious naturally responds to this biometrics scan. As you release tension in your shoulders, your focus securely anchors to the day's itinerary. Maintain perfect workspace posture, synchronize your breath, and let the code cascade effortlessly. Focus-sync credits have been awarded!`;

    const result = {
      sentiment: mockSentiment,
      stressScore: mockStress,
      posture: posture,
      blinkRate: isAbsentSimulated ? 0 : blinkRate,
      luminance,
      analysisText: feedbackText,
      presenceDetected: !isAbsentSimulated
    };

    // Save to somatic memory log
    somaticLogs.push({
      timestamp: new Date().toTimeString().split(' ')[0],
      sentiment: result.sentiment as any,
      stressScore: result.stressScore,
      posture: result.posture as any,
      blinkRate: result.blinkRate,
      luminance: result.luminance,
      presenceDetected: result.presenceDetected
    });
    if (somaticLogs.length > 20) {
      somaticLogs.shift();
    }

    res.json(result);
    return;
  }

  try {
    const parts: any[] = [];
    
    // Add text instructions & context
    let promptText = `
You are ChronosSense AI, a highly scientific visual, somatic, and behavioral entrainment analyst.
Your task is to analyze eye cues, posture, workspace lighting, presence (whether the user is seated in front of the camera or is absent/empty chair), and sentiment to judge a user's biological stress, cognitive state, blink counts, presence, or environment quality.

We have the following client telemetry:
- Reported text description: ${moodText || "None"}
- Known blink rate estimation: ${blinkRate || "Unknown"}
- Known physical posturing: ${posture || "Unknown"} (If "Absent", the user is explicitly simulated as absent)
- Workspace lighting: ${luminance ? `${luminance} lux` : "Unknown"}

If a webcam picture is provided as a base64 encoded string, pay strict attention to whether a human user is actually seated in front of the camera. If there is only an empty chair, or no human is visible, set "presenceDetected" to false and "posture" to "Absent".
Otherwise, evaluate head angle (for posture), squinting/fatigue (for stress score), eye shape (for blink indicator or concentration), contrast of lighting on facial features (for luminance).

In addition, your biofeedback output ("analysisText") must act as a psychological motivational catalyst. Integrate subtle mentalism, hypnotic suggestibility, and positive neuro-incentives. For example: Use smooth, authoritative, yet deeply supportive language with post-hypnotic anchors ("Notice how naturally your hands seek the keyboard as you read this"), gentle pattern interrupts to break loops, and validate their earned focus credits ("Each breath synchronizes with your daily blueprint").

You must analyze all inputs and ALWAYS return a valid JSON object matching the following TypeScript schema structure:
{
  "sentiment": "Focused" | "Distracted" | "Stressed" | "Fatigued" | "Neutral",
  "stressScore": number (0 to 100),
  "posture": "Excellent" | "Good" | "Slumped" | "Leaning" | "Absent",
  "blinkRate": number,
  "luminance": number,
  "analysisText": string (A professional, concise, reassuring 2-3 sentence analysis of findings with a clear biofeedback focus recommendation),
  "presenceDetected": boolean (set to false if the user is not present or if posture is "Absent", otherwise true)
}
Do not return any markdown wraps or other descriptions besides this pure JSON format.
`;
    parts.push({ text: promptText });

    // Handle base64 image if attached
    if (image) {
      const match = image.match(/^data:(image\/\w+);base64,(.+)$/);
      if (match) {
        const mimeType = match[1];
        const base64Data = match[2];
        parts.push({
          inlineData: {
            mimeType,
            data: base64Data
          }
        });
      }
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentiment: {
              type: Type.STRING,
              description: "Estimated focus sentiment classification",
              enum: ["Focused", "Distracted", "Stressed", "Fatigued", "Neutral"]
            },
            stressScore: {
              type: Type.INTEGER,
              description: "Overall biological stress score out of 100"
            },
            posture: {
              type: Type.STRING,
              description: "Workspace physical posture category",
              enum: ["Excellent", "Good", "Slumped", "Leaning", "Absent"]
            },
            blinkRate: {
              type: Type.INTEGER,
              description: "Estimated blink count per minute"
            },
            luminance: {
              type: Type.INTEGER,
              description: "Evaluated light level in lux"
            },
            analysisText: {
              type: Type.STRING,
              description: "A short, actionable 2-3 sentence visual synthesis of their focus efficiency"
            },
            presenceDetected: {
              type: Type.BOOLEAN,
              description: "Whether a human user is physically detected in the viewport. True if present, false if absent or empty chair."
            }
          },
          required: ["sentiment", "stressScore", "posture", "blinkRate", "luminance", "analysisText", "presenceDetected"]
        }
      }
    });

    const outputText = response.text || "";
    const parsedData = JSON.parse(outputText.trim());
    
    // Save to somatic memory log
    somaticLogs.push({
      timestamp: new Date().toTimeString().split(' ')[0],
      sentiment: parsedData.sentiment || "Neutral",
      stressScore: typeof parsedData.stressScore === 'number' ? parsedData.stressScore : 30,
      posture: parsedData.posture || "Good",
      blinkRate: typeof parsedData.blinkRate === 'number' ? parsedData.blinkRate : 12,
      luminance: typeof parsedData.luminance === 'number' ? parsedData.luminance : 350,
      presenceDetected: parsedData.presenceDetected !== undefined ? parsedData.presenceDetected : true
    });
    if (somaticLogs.length > 20) {
      somaticLogs.shift();
    }

    res.json(parsedData);
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    res.status(500).json({ error: "Failed to perform computer vision sentiment analysis" });
  }
});


// Dev vs Production Setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
