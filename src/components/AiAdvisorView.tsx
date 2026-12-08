import { useState, type FormEvent } from 'react';
import { ChevronDown, ChevronRight, Cpu, Send } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { AiChatMessage, AuthUser } from '../types.ts';

interface AiAdvisorViewProps {
  user: AuthUser;
  onDataChanged: () => void;
}

const FACULTY_PROMPTS = [
  'Identify all at-risk or watch students and recommend specific interventions.',
  'Give me a complete 360 summary for Aarav Sharma including attendance, marks, and pending tasks.',
  'List all overdue assignments across the cohort and summarize who needs follow-up.',
  'Record attendance for Liam O’Connor as Present in CS301 for 2026-12-07.',
];

const STUDENT_PROMPTS = [
  'Summarize my current attendance, GPA, and marks across all enrolled courses.',
  'Which assignments do I have pending or upcoming, and how should I prioritize them?',
  'Check my marks and suggest study areas where I can raise my percentage.',
];

export function AiAdvisorView({ user, onDataChanged }: AiAdvisorViewProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});

  const starterPrompts = user.role === 'faculty' ? FACULTY_PROMPTS : STUDENT_PROMPTS;

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: AiChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await api.sendAiChat(trimmed, historyPayload);

      const assistantMsg: AiChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        toolTraces: res.toolTraces,
      };
      setMessages([...nextMessages, assistantMsg]);

      const mutated = res.toolTraces.some((t) =>
        ['mark_attendance', 'record_marks', 'create_assignment', 'grade_assignment'].includes(
          t.toolName
        )
      );
      if (mutated) {
        onDataChanged();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Advisor request failed.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  function toggleTrace(msgId: string) {
    setExpandedTraces((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl flex flex-col h-[calc(100vh-11rem)] min-h-[520px] overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">AI Academic Advisor</h2>
          <p className="text-xs text-slate-500">
            Grounded directly in live Student360 MCP tools via server-side Gemini function calling.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-100 whitespace-nowrap"
          >
            Clear Conversation
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-8 space-y-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Ask anything about student progress, attendance, marks, or coursework
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Every factual query invokes Student360 MCP tools on the server and displays the
                executed tool trace alongside the response.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="text-left p-3.5 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-colors text-xs text-slate-700 leading-relaxed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="text-[11px] text-slate-400 mb-1 tabular-nums">
                {msg.role === 'user' ? user.name : 'Student360 AI'} · {msg.timestamp}
              </div>

              {msg.toolTraces && msg.toolTraces.length > 0 && (
                <div className="mb-2 w-full max-w-3xl border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleTrace(msg.id)}
                    className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-sky-700" />
                      <span>
                        Invoked {msg.toolTraces.length} MCP tool
                        {msg.toolTraces.length > 1 ? 's' : ''}:{' '}
                        <span className="font-mono">
                          {msg.toolTraces.map((t) => t.toolName).join(', ')}
                        </span>
                      </span>
                    </span>
                    {expandedTraces[msg.id] ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {expandedTraces[msg.id] && (
                    <div className="border-t border-slate-200 divide-y divide-slate-200 p-3 space-y-3">
                      {msg.toolTraces.map((trace, idx) => (
                        <div key={idx} className="pt-2 first:pt-0 text-xs font-mono">
                          <div className="flex items-center justify-between text-slate-800 font-semibold">
                            <span>{trace.toolName}</span>
                            <span className="text-slate-500 tabular-nums">{trace.durationMs} ms</span>
                          </div>
                          <pre className="mt-1 p-2 bg-white border border-slate-200 rounded text-[11px] text-slate-700 overflow-x-auto">
                            {JSON.stringify({ args: trace.args, result: trace.result }, null, 2)}
                          </pre>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div
                className={`max-w-3xl rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-900'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-block w-2 h-2 rounded-full bg-sky-600 animate-ping" />
            <span>Querying Student360 MCP tools and synthesizing response...</span>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-slate-200 bg-slate-50/70 flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            user.role === 'faculty'
              ? 'Ask about cohort performance, a student 360 profile, or instruct an MCP update...'
              : 'Ask about your attendance, marks, upcoming assignments, or study strategy...'
          }
          className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50 whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
