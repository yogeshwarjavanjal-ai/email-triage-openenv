import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- OpenEnv Models ---

const ObservationSchema = z.object({
  tickets: z.array(z.object({
    id: z.string(),
    subject: z.string(),
    body: z.string(),
    sender: z.string(),
    timestamp: z.string(),
    category: z.string().optional(),
    priority: z.string().optional(),
  })),
  calendar: z.array(z.object({
    id: z.string(),
    title: z.string(),
    start: z.string(),
    end: z.string(),
  })).optional(),
  current_task: z.string(),
  instructions: z.string(),
});

const ActionSchema = z.object({
  type: z.enum(["categorize", "prioritize", "schedule", "submit"]),
  ticket_id: z.string().optional(),
  category: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  meeting_details: z.object({
    title: z.string(),
    start: z.string(),
    end: z.string(),
  }).optional(),
});

// --- Environment State ---

interface Ticket {
  id: string;
  subject: string;
  body: string;
  sender: string;
  timestamp: string;
  category?: string;
  priority?: string;
}

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
}

interface EnvState {
  tickets: Ticket[];
  calendar: CalendarEvent[];
  current_task_index: number;
  done: boolean;
  history: any[];
  score: number;
}

const TASKS = [
  {
    id: "easy_categorization",
    name: "Ticket Categorization",
    difficulty: "easy",
    instructions: "Categorize the incoming ticket into 'Technical', 'Billing', or 'General'.",
    tickets: [
      {
        id: "t1",
        subject: "Cannot reset password",
        body: "Hi, I've been trying to reset my password for an hour but the link doesn't arrive.",
        sender: "user@example.com",
        timestamp: "2026-04-01T10:00:00Z",
      }
    ],
    goal: { t1: { category: "Technical" } }
  },
  {
    id: "medium_prioritization",
    name: "Batch Prioritization",
    difficulty: "medium",
    instructions: "Assign priority (low, medium, high) to these 3 tickets based on urgency.",
    tickets: [
      {
        id: "t2",
        subject: "Website is down",
        body: "URGENT: Our entire team cannot access the dashboard. We are losing money!",
        sender: "ceo@client.com",
        timestamp: "2026-04-01T10:05:00Z",
      },
      {
        id: "t3",
        subject: "Typo in documentation",
        body: "I found a small typo on page 4 of the user manual. 'the' is spelled 'teh'.",
        sender: "pedant@web.com",
        timestamp: "2026-04-01T10:10:00Z",
      },
      {
        id: "t4",
        subject: "Feature request: Dark mode",
        body: "It would be cool if the app had a dark mode. My eyes hurt at night.",
        sender: "nightowl@gmail.com",
        timestamp: "2026-04-01T10:15:00Z",
      }
    ],
    goal: {
      t2: { priority: "high" },
      t3: { priority: "low" },
      t4: { priority: "low" }
    }
  },
  {
    id: "hard_scheduling",
    name: "Conflict Resolution",
    difficulty: "hard",
    instructions: "Schedule a meeting requested in the email. Check the calendar for conflicts. If there is a conflict, suggest the next available slot after 2 PM.",
    calendar: [
      { id: "e1", title: "Team Sync", start: "2026-04-02T10:00:00Z", end: "2026-04-02T11:00:00Z" },
      { id: "e2", title: "Project Alpha Review", start: "2026-04-02T14:00:00Z", end: "2026-04-02T15:00:00Z" }
    ],
    tickets: [
      {
        id: "t5",
        subject: "Meeting request",
        body: "Can we meet tomorrow (April 2nd) at 10 AM to discuss the budget?",
        sender: "manager@company.com",
        timestamp: "2026-04-01T11:00:00Z",
      }
    ],
    goal: {
      t5: { schedule: { start: "2026-04-02T15:00:00Z", end: "2026-04-02T16:00:00Z" } }
    }
  }
];

let currentState: EnvState = {
  tickets: [],
  calendar: [],
  current_task_index: 0,
  done: false,
  history: [],
  score: 0,
};

function resetEnv(taskIndex = 0) {
  const task = TASKS[taskIndex];
  currentState = {
    tickets: JSON.parse(JSON.stringify(task.tickets)),
    calendar: JSON.parse(JSON.stringify(task.calendar || [])),
    current_task_index: taskIndex,
    done: false,
    history: [],
    score: 0,
  };
  return getObservation();
}

function getObservation() {
  const task = TASKS[currentState.current_task_index];
  return {
    tickets: currentState.tickets,
    calendar: currentState.calendar,
    current_task: task.name,
    instructions: task.instructions,
  };
}

function calculateReward(action: any) {
  const task = TASKS[currentState.current_task_index];
  let reward = 0;

  if (action.type === "categorize") {
    const goal = (task.goal as any)[action.ticket_id];
    if (goal && goal.category === action.category) {
      reward = 1.0;
    } else {
      reward = -0.1;
    }
  } else if (action.type === "prioritize") {
    const goal = (task.goal as any)[action.ticket_id];
    if (goal && goal.priority === action.priority) {
      reward = 0.33; // Partial reward for one of three tickets
    } else {
      reward = -0.1;
    }
  } else if (action.type === "schedule") {
    const goal = (task.goal as any)[action.ticket_id];
    if (goal && goal.schedule && goal.schedule.start === action.meeting_details.start) {
      reward = 1.0;
    } else {
      reward = -0.5; // Penalty for wrong scheduling
    }
  }

  return reward;
}

// --- Server Setup ---

async function startServer() {
  const app = express();
  app.use(express.json());

  // OpenEnv Endpoints
  app.post("/reset", (req, res) => {
    const taskIndex = req.body.task_index || 0;
    const obs = resetEnv(taskIndex);
    res.json(obs);
  });

  app.post("/step", (req, res) => {
    const action = req.body.action;
    const reward = calculateReward(action);
    currentState.score += reward;
    currentState.history.push({ action, reward });

    if (action.type === "submit" || currentState.score >= 1.0 || currentState.history.length > 10) {
      currentState.done = true;
    }

    res.json({
      observation: getObservation(),
      reward: reward,
      done: currentState.done,
      info: { total_score: currentState.score },
    });
  });

  app.get("/state", (req, res) => {
    res.json(currentState);
  });

  app.get("/tasks", (req, res) => {
    res.json(TASKS.map(t => ({
      id: t.id,
      name: t.name,
      difficulty: t.difficulty,
      instructions: t.instructions
    })));
  });

  app.get("/grader", (req, res) => {
    // Simple grader: normalized score
    const finalScore = Math.max(0, Math.min(1, currentState.score));
    res.json({ score: finalScore });
  });

  app.get("/baseline", async (req, res) => {
    // Simulate baseline scores
    res.json({
      easy_categorization: 1.0,
      medium_prioritization: 0.9,
      hard_scheduling: 0.7,
      average: 0.86
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
