import { useEffect, useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { McpResourceDefinition, McpToolDefinition } from '../types.ts';

interface McpConsoleViewProps {
  onDataChanged: () => void;
}

const DEFAULT_TOOL_ARGS: Record<string, string> = {
  list_students: JSON.stringify({ department: 'Computer Science' }, null, 2),
  get_student_360: JSON.stringify({ studentId: 'stu-03' }, null, 2),
  get_attendance_report: JSON.stringify({ courseCode: 'CS301' }, null, 2),
  mark_attendance: JSON.stringify(
    { studentId: 'stu-03', courseCode: 'CS301', date: '2026-12-07', status: 'Present' },
    null,
    2
  ),
  get_marks_summary: JSON.stringify({ studentId: 'stu-01' }, null, 2),
  record_marks: JSON.stringify(
    {
      studentId: 'stu-03',
      courseCode: 'CS301',
      assessment: 'Lab Evaluation 2',
      internalScore: 24,
      examScore: 52,
    },
    null,
    2
  ),
  list_assignments: JSON.stringify({ status: 'Overdue' }, null, 2),
  create_assignment: JSON.stringify(
    {
      studentId: 'stu-03',
      courseCode: 'CS301',
      title: 'Recovery Quiz: Consensus Protocols',
      description: 'Review leader election safety proofs.',
      dueDate: '2026-12-16',
      maxScore: 100,
    },
    null,
    2
  ),
  grade_assignment: JSON.stringify(
    { assignmentId: 'asg-002', status: 'Graded', score: 92, feedback: 'Well calibrated.' },
    null,
    2
  ),
  identify_at_risk_students: JSON.stringify({ minAttendanceThreshold: 75 }, null, 2),
};

export function McpConsoleView({ onDataChanged }: McpConsoleViewProps) {
  const [tools, setTools] = useState<McpToolDefinition[]>([]);
  const [resources, setResources] = useState<McpResourceDefinition[]>([]);
  const [serverInfo, setServerInfo] = useState<{
    name: string;
    version: string;
    protocolVersion: string;
    transport: string;
    endpoint: string;
  } | null>(null);

  const [mode, setMode] = useState<'tool' | 'resource' | 'initialize'>('tool');
  const [selectedTool, setSelectedTool] = useState<string>('identify_at_risk_students');
  const [selectedResource, setSelectedResource] = useState<string>('student360://at-risk');
  const [argsText, setArgsText] = useState<string>(
    DEFAULT_TOOL_ARGS.identify_at_risk_students
  );
  const [running, setRunning] = useState(false);
  const [rpcError, setRpcError] = useState<string | null>(null);
  const [lastResponse, setLastResponse] = useState<{
    request: unknown;
    response: unknown;
    durationMs: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .getMcpManifest()
      .then((m) => {
        setServerInfo(m.serverInfo);
        setTools(m.tools);
        setResources(m.resources);
      })
      .catch(() => {});
  }, []);

  function handleSelectTool(name: string) {
    setMode('tool');
    setSelectedTool(name);
    setArgsText(DEFAULT_TOOL_ARGS[name] ?? '{}');
    setRpcError(null);
  }

  function handleSelectResource(uri: string) {
    setMode('resource');
    setSelectedResource(uri);
    setRpcError(null);
  }

  async function handleRunRpc() {
    setRpcError(null);
    let method = 'tools/call';
    let params: Record<string, unknown> = {};

    if (mode === 'initialize') {
      method = 'initialize';
      params = {
        protocolVersion: '2025-03-26',
        clientInfo: { name: 'student360-inspector', version: '1.0.0' },
      };
    } else if (mode === 'resource') {
      method = 'resources/read';
      params = { uri: selectedResource };
    } else {
      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = argsText.trim() ? (JSON.parse(argsText) as Record<string, unknown>) : {};
      } catch {
        setRpcError('Arguments must be valid JSON.');
        return;
      }
      method = 'tools/call';
      params = { name: selectedTool, arguments: parsedArgs };
    }

    setRunning(true);
    const start = performance.now();
    try {
      const response = await api.executeMcpRpc(method, params);
      const durationMs = Math.round(performance.now() - start);
      setLastResponse({
        request: { jsonrpc: '2.0', id: 1, method, params },
        response,
        durationMs,
      });
      if (
        mode === 'tool' &&
        ['mark_attendance', 'record_marks', 'create_assignment', 'grade_assignment'].includes(
          selectedTool
        )
      ) {
        onDataChanged();
      }
    } catch (err) {
      setRpcError(err instanceof Error ? err.message : 'MCP execution failed.');
    } finally {
      setRunning(false);
    }
  }

  const mcpClientConfig = JSON.stringify(
    {
      mcpServers: {
        'student360-mcp': {
          transport: 'http',
          url: `${window.location.origin}/mcp`,
          headers: {
            Authorization: 'Bearer <YOUR_JWT_TOKEN>',
          },
        },
      },
    },
    null,
    2
  );

  async function handleCopyConfig() {
    try {
      await navigator.clipboard.writeText(mcpClientConfig);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="space-y-6">
      {/* Server Overview Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Model Context Protocol Server
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {serverInfo
              ? `${serverInfo.name} · Protocol ${serverInfo.protocolVersion} · ${serverInfo.transport} at ${serverInfo.endpoint}`
              : 'Loading MCP server manifest...'}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600 font-mono tabular-nums">
          <span>{tools.length} tools</span>
          <span aria-hidden="true">·</span>
          <span>{resources.length} resources</span>
          <button
            type="button"
            onClick={() => {
              setMode('initialize');
              setRpcError(null);
            }}
            className="ml-2 px-3 py-1.5 font-sans text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Test Handshake
          </button>
        </div>
      </div>

      {/* Main Split: Tool & Resource Catalog + Live JSON-RPC Runner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold text-slate-900">
              MCP Tools ({tools.length})
            </div>
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {tools.map((tool) => {
                const active = mode === 'tool' && selectedTool === tool.name;
                return (
                  <button
                    key={tool.name}
                    type="button"
                    onClick={() => handleSelectTool(tool.name)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      active ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-mono font-semibold text-slate-900">
                      {tool.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                      {tool.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold text-slate-900">
              MCP Resources ({resources.length})
            </div>
            <div className="divide-y divide-slate-100">
              {resources.map((res) => {
                const active = mode === 'resource' && selectedResource === res.uri;
                return (
                  <button
                    key={res.uri}
                    type="button"
                    onClick={() => handleSelectResource(res.uri)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      active ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-mono font-semibold text-slate-900">{res.uri}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{res.description}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {mode === 'initialize'
                    ? 'JSON-RPC: initialize'
                    : mode === 'resource'
                      ? `resources/read · ${selectedResource}`
                      : `tools/call · ${selectedTool}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dispatches an authenticated JSON-RPC 2.0 request to <code className="font-mono">/mcp</code>
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunRpc}
                disabled={running}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{running ? 'Running...' : 'Execute JSON-RPC'}</span>
              </button>
            </div>

            {mode === 'tool' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tool Arguments (JSON)
                </label>
                <textarea
                  rows={5}
                  value={argsText}
                  onChange={(e) => setArgsText(e.target.value)}
                  className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            )}

            {rpcError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                {rpcError}
              </div>
            )}

            {lastResponse && (
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-slate-700">JSON-RPC Response</span>
                  <span className="font-mono tabular-nums">{lastResponse.durationMs} ms</span>
                </div>
                <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto max-h-80">
                  {JSON.stringify(lastResponse.response, null, 2)}
                </pre>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-slate-900">
                VS Code / External MCP Client Configuration
              </h3>
              <button
                type="button"
                onClick={handleCopyConfig}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
            <pre className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 overflow-x-auto">
              {mcpClientConfig}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
