import {
  type Content,
  type FunctionDeclaration,
  GoogleGenAI,
  Type,
} from '@google/genai';
import type { AiToolTrace, AuthUser } from '../src/types.ts';
import { executeMcpTool, MCP_TOOLS } from './mcp.ts';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapSchemaType(t: string): Type {
  switch (t.toLowerCase()) {
    case 'number':
      return Type.NUMBER;
    case 'integer':
      return Type.INTEGER;
    case 'boolean':
      return Type.BOOLEAN;
    case 'array':
      return Type.ARRAY;
    case 'object':
      return Type.OBJECT;
    default:
      return Type.STRING;
  }
}

function buildFunctionDeclarations(role: AuthUser['role']): FunctionDeclaration[] {
  const allowedTools =
    role === 'faculty'
      ? MCP_TOOLS
      : MCP_TOOLS.filter((t) =>
          [
            'get_student_360',
            'get_attendance_report',
            'get_marks_summary',
            'list_assignments',
          ].includes(t.name)
        );

  return allowedTools.map((tool) => {
    const properties: Record<string, { type: Type; description: string; enum?: string[] }> = {};
    for (const [key, prop] of Object.entries(tool.inputSchema.properties)) {
      properties[key] = {
        type: mapSchemaType(prop.type),
        description: prop.description,
        ...(prop.enum ? { enum: prop.enum } : {}),
      };
    }
    return {
      name: tool.name,
      description: tool.description,
      parameters: {
        type: Type.OBJECT,
        properties,
        ...(tool.inputSchema.required ? { required: tool.inputSchema.required } : {}),
      },
    };
  });
}

export async function runAcademicAiChat(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  user: AuthUser;
}): Promise<{ reply: string; toolTraces: AiToolTrace[] }> {
  const ai = createGeminiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set GEMINI_API_KEY in Settings > Secrets.'
    );
  }

  const functionDeclarations = buildFunctionDeclarations(params.user.role);
  const roleContext =
    params.user.role === 'faculty'
      ? `You are the Student360 MCP Academic Advisor assisting faculty member ${params.user.name} (${params.user.department ?? 'Academic Affairs'}). You have access to Student360 MCP tools to inspect student 360 profiles, attendance, marks, assignments, identify at-risk students, and record academic updates when explicitly asked.`
      : `You are the Student360 MCP Academic Advisor assisting student ${params.user.name} (Student ID: ${params.user.studentId ?? 'unknown'}). Only inspect records belonging to this student (${params.user.studentId ?? ''}) and help them understand their attendance, marks, assignments, and study priorities.`;

  const systemInstruction = `${roleContext}
Always ground factual claims about students, attendance, marks, and assignments by calling the appropriate Student360 MCP tools before answering.
Keep answers concise, well-structured, and actionable with clear numbers and next steps. Do not fabricate scores or dates.`;

  const contents: Content[] = [
    ...params.history.slice(-8).map((h) => ({
      role: h.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: h.content }],
    })),
    {
      role: 'user' as const,
      parts: [{ text: params.message }],
    },
  ];

  const toolTraces: AiToolTrace[] = [];

  for (let round = 0; round < 5; round++) {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations }],
      },
    });

    const candidateContent = response.candidates?.[0]?.content;
    const calls = response.functionCalls;

    if (!calls || calls.length === 0) {
      return {
        reply: response.text?.trim() || 'No response generated.',
        toolTraces,
      };
    }

    if (candidateContent) {
      contents.push(candidateContent);
    }

    const responseParts = calls.map((call) => {
      const start = Date.now();
      const rawArgs = (call.args ?? {}) as Record<string, unknown>;
      // Enforce student scope when role is student
      if (params.user.role === 'student' && params.user.studentId) {
        rawArgs.studentId = params.user.studentId;
      }
      const outcome = executeMcpTool(call.name ?? '', rawArgs, params.user.name);
      const durationMs = Date.now() - start;

      toolTraces.push({
        toolName: call.name ?? 'unknown',
        args: rawArgs,
        result: outcome.ok ? outcome.data : { error: outcome.error },
        durationMs,
      });

      return {
        functionResponse: {
          id: call.id,
          name: call.name ?? '',
          response: outcome.ok ? { result: outcome.data } : { error: outcome.error },
        },
      };
    });

    contents.push({
      role: 'user',
      parts: responseParts,
    });
  }

  return {
    reply: 'Reached the tool execution step limit. Please refine your request.',
    toolTraces,
  };
}
