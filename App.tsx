import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mail, Calendar, CheckCircle, AlertCircle, Play, RefreshCw, Terminal, ChevronRight } from "lucide-react";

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

interface Task {
  id: string;
  name: string;
  difficulty: string;
  instructions: string;
}

export default function App() {
  const [state, setState] = useState<EnvState | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<string[]>([]);

  const fetchState = async () => {
    const res = await fetch("/state");
    const data = await res.json();
    setState(data);
  };

  const fetchTasks = async () => {
    const res = await fetch("/tasks");
    const data = await res.json();
    setTasks(data);
  };

  useEffect(() => {
    Promise.all([fetchState(), fetchTasks()]).then(() => setLoading(false));
  }, []);

  const handleReset = async (index: number) => {
    setLoading(true);
    const res = await fetch("/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_index: index }),
    });
    await fetchState();
    setLogs([`Environment reset to task: ${tasks[index]?.name}`]);
    setLoading(false);
  };

  const handleStep = async (action: any) => {
    const res = await fetch("/step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const result = await res.json();
    await fetchState();
    setLogs(prev => [...prev, `Action: ${action.type} | Reward: ${result.reward}`]);
  };

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-white font-mono animate-pulse">INITIALIZING OPENENV...</div>
      </div>
    );
  }

  const currentTask = tasks[state.current_task_index];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e0e0e0] font-sans p-6 grid grid-cols-12 gap-6">
      {/* Sidebar: Tasks */}
      <div className="col-span-3 border-r border-[#333] pr-6 space-y-6">
        <div className="flex items-center gap-2 mb-8">
          <Terminal className="w-5 h-5 text-orange-500" />
          <h1 className="text-xl font-bold tracking-tight uppercase">OpenEnv Dashboard</h1>
        </div>

        <div className="space-y-4">
          <h2 className="text-xs font-semibold text-[#666] uppercase tracking-widest">Available Tasks</h2>
          {tasks.map((task, i) => (
            <button
              key={task.id}
              onClick={() => handleReset(i)}
              className={`w-full text-left p-4 rounded-lg border transition-all ${
                state.current_task_index === i
                  ? "bg-orange-500/10 border-orange-500 text-orange-500"
                  : "bg-[#151515] border-[#222] hover:border-[#444]"
              }`}
            >
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold">{task.name}</span>
                <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded ${
                  task.difficulty === 'easy' ? 'bg-green-500/20 text-green-500' :
                  task.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-500' :
                  'bg-red-500/20 text-red-500'
                }`}>
                  {task.difficulty}
                </span>
              </div>
              <p className="text-xs text-[#888] line-clamp-2">{task.instructions}</p>
            </button>
          ))}
        </div>

        <div className="pt-8 border-t border-[#222]">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xs font-semibold text-[#666] uppercase tracking-widest">Current Score</h2>
            <span className="text-2xl font-mono text-orange-500">{(state.score).toFixed(2)}</span>
          </div>
          <div className="w-full bg-[#222] h-1 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-orange-500"
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(0, Math.min(1, state.score)) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Content: Observation */}
      <div className="col-span-6 space-y-6">
        <div className="bg-[#111] border border-[#222] rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-bold">Inbox ({state.tickets.length})</h2>
            </div>
            {state.done && (
              <div className="flex items-center gap-2 text-green-500 text-sm font-bold uppercase">
                <CheckCircle className="w-4 h-4" />
                Task Complete
              </div>
            )}
          </div>

          <div className="space-y-4">
            {state.tickets.map(ticket => (
              <div key={ticket.id} className="bg-[#181818] border border-[#222] rounded-lg p-4 hover:border-[#333] transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-orange-100">{ticket.subject}</h3>
                  <span className="text-[10px] text-[#555] font-mono">{new Date(ticket.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="text-sm text-[#aaa] mb-4">{ticket.body}</p>
                <div className="flex gap-2">
                  {state.current_task_index === 0 && (
                    <>
                      {['Technical', 'Billing', 'General'].map(cat => (
                        <button
                          key={cat}
                          onClick={() => handleStep({ type: 'categorize', ticket_id: ticket.id, category: cat })}
                          className="text-[10px] uppercase font-bold px-2 py-1 bg-[#222] hover:bg-orange-500 hover:text-white rounded transition-colors"
                        >
                          {cat}
                        </button>
                      ))}
                    </>
                  )}
                  {state.current_task_index === 1 && (
                    <>
                      {['low', 'medium', 'high'].map(prio => (
                        <button
                          key={prio}
                          onClick={() => handleStep({ type: 'prioritize', ticket_id: ticket.id, priority: prio })}
                          className="text-[10px] uppercase font-bold px-2 py-1 bg-[#222] hover:bg-orange-500 hover:text-white rounded transition-colors"
                        >
                          {prio}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {state.calendar.length > 0 && (
          <div className="bg-[#111] border border-[#222] rounded-xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <Calendar className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-bold">Calendar</h2>
            </div>
            <div className="space-y-3">
              {state.calendar.map(event => (
                <div key={event.id} className="flex items-center gap-4 p-3 bg-[#181818] border border-[#222] rounded-lg">
                  <div className="w-1 h-8 bg-orange-500 rounded-full" />
                  <div className="flex-1">
                    <div className="text-sm font-bold">{event.title}</div>
                    <div className="text-[10px] text-[#666] font-mono">
                      {new Date(event.start).toLocaleTimeString()} - {new Date(event.end).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
              {state.current_task_index === 2 && (
                <div className="mt-6 pt-6 border-t border-[#222]">
                  <h3 className="text-xs font-bold text-[#666] uppercase mb-4">Suggested Action</h3>
                  <button
                    onClick={() => handleStep({ 
                      type: 'schedule', 
                      ticket_id: 't5', 
                      meeting_details: { title: 'Budget Discussion', start: '2026-04-02T15:00:00Z', end: '2026-04-02T16:00:00Z' } 
                    })}
                    className="w-full py-3 bg-orange-500 text-black font-bold rounded-lg hover:bg-orange-400 transition-colors flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Schedule for 3 PM (Post-Conflict)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right Sidebar: Logs & History */}
      <div className="col-span-3 space-y-6">
        <div className="bg-[#111] border border-[#222] rounded-xl p-6 h-[400px] flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Terminal className="w-4 h-4 text-[#666]" />
            <h2 className="text-xs font-semibold text-[#666] uppercase tracking-widest">Action Logs</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 font-mono text-[10px]">
            {logs.map((log, i) => (
              <div key={i} className="flex gap-2 text-[#888]">
                <span className="text-orange-500/50">[{i}]</span>
                <span>{log}</span>
              </div>
            ))}
            {logs.length === 0 && <div className="text-[#333] italic">Waiting for agent actions...</div>}
          </div>
        </div>

        <div className="bg-[#111] border border-[#222] rounded-xl p-6">
          <h2 className="text-xs font-semibold text-[#666] uppercase tracking-widest mb-4">Environment Info</h2>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#666]">Version</span>
              <span className="font-mono">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#666]">Spec</span>
              <span className="font-mono text-orange-500">OpenEnv v1</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#666]">Status</span>
              <span className="text-green-500 font-bold">ONLINE</span>
            </div>
          </div>
        </div>

        <button 
          onClick={() => handleReset(state.current_task_index)}
          className="w-full py-3 border border-[#333] rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-[#222] transition-colors flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-3 h-3" />
          Reset Environment
        </button>
      </div>
    </div>
  );
}
