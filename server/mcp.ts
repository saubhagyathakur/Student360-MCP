import type {
  AssignmentRecord,
  AttendanceRecord,
  AttendanceStatus,
  MarkRecord,
  McpResourceDefinition,
  McpToolDefinition,
  Student,
} from '../src/types.ts';
import {
  computeStudentSummary,
  getDashboardOverview,
  getDb,
  getStudent360Detail,
  saveDb,
} from './db.ts';

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'list_students',
    description:
      'List all enrolled students with optional department or status filters, returning computed attendance rate, GPA, and risk level.',
    inputSchema: {
      type: 'object',
      properties: {
        department: {
          type: 'string',
          description: 'Filter by academic department (e.g. Computer Science, Data Science).',
        },
        status: {
          type: 'string',
          description: 'Filter by academic standing.',
          enum: ['Active', 'Probation', 'Honors'],
        },
        search: {
          type: 'string',
          description: 'Search by student name, roll number, or email.',
        },
      },
    },
  },
  {
    name: 'get_student_360',
    description:
      'Retrieve a complete 360-degree profile for a student (by studentId or rollNumber), including attendance logs, course marks, grades, and assignments.',
    inputSchema: {
      type: 'object',
      properties: {
        studentId: {
          type: 'string',
          description: 'Student ID (e.g. stu-01) or Roll Number (e.g. S360-2401).',
        },
      },
      required: ['studentId'],
    },
  },
  {
    name: 'get_attendance_report',
    description:
      'Retrieve attendance records filtered by student, course code, or date, plus aggregated attendance rate.',
    inputSchema: {
      type: 'object',
      properties: {
        studentId: { type: 'string', description: 'Optional student ID.' },
        courseCode: { type: 'string', description: 'Optional course code (e.g. CS301).' },
        date: { type: 'string', description: 'Optional YYYY-MM-DD date.' },
      },
    },
  },
  {
    name: 'mark_attendance',
    description:
      'Record or update attendance for a student in a specific course on a given date.',
    inputSchema: {
      type: 'object',
      properties: {
        studentId: { type: 'string', description: 'Student ID (e.g. stu-03).' },
        courseCode: { type: 'string', description: 'Course code (e.g. CS301).' },
        date: { type: 'string', description: 'Date in YYYY-MM-DD format.' },
        status: {
          type: 'string',
          description: 'Attendance status.',
          enum: ['Present', 'Absent', 'Late', 'Excused'],
        },
        note: { type: 'string', description: 'Optional note for the attendance record.' },
      },
      required: ['studentId', 'courseCode', 'date', 'status'],
    },
  },
  {
    name: 'get_marks_summary',
    description:
      'Fetch marks, total percentage, and letter grades filtered by studentId or courseCode.',
    inputSchema: {
      type: 'object',
      properties: {
        studentId: { type: 'string', description: 'Optional student ID.' },
        courseCode: { type: 'string', description: 'Optional course code.' },
      },
    },
  },
  {
    name: 'record_marks',
    description:
      'Add or update internal and exam marks for a student in a course assessment.',
    inputSchema: {
      type: 'object',
      properties: {
        studentId: { type: 'string', description: 'Student ID.' },
        courseCode: { type: 'string', description: 'Course code.' },
        assessment: { type: 'string', description: 'Assessment name (e.g. Final Exam, Midterm Exam).' },
        internalScore: { type: 'number', description: 'Internal score obtained (0-30).' },
        examScore: { type: 'number', description: 'Exam score obtained (0-70).' },
      },
      required: ['studentId', 'courseCode', 'assessment', 'internalScore', 'examScore'],
    },
  },
  {
    name: 'list_assignments',
    description:
      'List assignments across students and courses, optionally filtered by studentId, courseCode, or status.',
    inputSchema: {
      type: 'object',
      properties: {
        studentId: { type: 'string', description: 'Optional student ID.' },
        courseCode: { type: 'string', description: 'Optional course code.' },
        status: {
          type: 'string',
          description: 'Filter by assignment status.',
          enum: ['Pending', 'Submitted', 'Graded', 'Overdue'],
        },
      },
    },
  },
  {
    name: 'create_assignment',
    description: 'Assign a new deliverable to a student for a specific course.',
    inputSchema: {
      type: 'object',
      properties: {
        studentId: { type: 'string', description: 'Target student ID.' },
        courseCode: { type: 'string', description: 'Course code.' },
        title: { type: 'string', description: 'Assignment title.' },
        description: { type: 'string', description: 'Short assignment instructions.' },
        dueDate: { type: 'string', description: 'Due date (YYYY-MM-DD).' },
        maxScore: { type: 'number', description: 'Maximum possible score (default 100).' },
      },
      required: ['studentId', 'courseCode', 'title', 'dueDate'],
    },
  },
  {
    name: 'grade_assignment',
    description: 'Update assignment status, numeric score, and instructor feedback.',
    inputSchema: {
      type: 'object',
      properties: {
        assignmentId: { type: 'string', description: 'Assignment ID (e.g. asg-002).' },
        status: {
          type: 'string',
          description: 'New assignment status.',
          enum: ['Pending', 'Submitted', 'Graded', 'Overdue'],
        },
        score: { type: 'number', description: 'Numeric score awarded.' },
        feedback: { type: 'string', description: 'Optional feedback note.' },
      },
      required: ['assignmentId', 'status'],
    },
  },
  {
    name: 'identify_at_risk_students',
    description:
      'Analyze the student cohort and return students flagged as At Risk or Watch based on attendance (<75%), marks (<60%), or overdue assignments.',
    inputSchema: {
      type: 'object',
      properties: {
        minAttendanceThreshold: {
          type: 'number',
          description: 'Attendance threshold percentage (default 75).',
        },
      },
    },
  },
];

export const MCP_RESOURCES: McpResourceDefinition[] = [
  {
    uri: 'student360://roster',
    name: 'Student Cohort Roster',
    description: 'Complete list of enrolled students with computed attendance and GPA summaries.',
    mimeType: 'application/json',
  },
  {
    uri: 'student360://at-risk',
    name: 'At-Risk Academic Watchlist',
    description: 'Students needing advisor intervention due to low attendance, low grades, or overdue work.',
    mimeType: 'application/json',
  },
  {
    uri: 'student360://courses',
    name: 'Active Course Catalog',
    description: 'All active semester courses with credit weights and instructors.',
    mimeType: 'application/json',
  },
];

function resolveStudent(idOrRoll: string): Student | undefined {
  const db = getDb();
  const q = idOrRoll.trim().toLowerCase();
  return db.students.find(
    (s) =>
      s.id.toLowerCase() === q ||
      s.rollNumber.toLowerCase() === q ||
      s.name.toLowerCase() === q
  );
}

export function executeMcpTool(
  toolName: string,
  rawArgs: Record<string, unknown> = {},
  actorName = 'MCP Client'
): { ok: boolean; data?: unknown; error?: string } {
  const db = getDb();

  switch (toolName) {
    case 'list_students': {
      const department = typeof rawArgs.department === 'string' ? rawArgs.department.trim().toLowerCase() : '';
      const status = typeof rawArgs.status === 'string' ? rawArgs.status.trim() : '';
      const search = typeof rawArgs.search === 'string' ? rawArgs.search.trim().toLowerCase() : '';

      const filtered = db.students.filter((s) => {
        if (department && s.department.toLowerCase() !== department) return false;
        if (status && s.status !== status) return false;
        if (
          search &&
          !s.name.toLowerCase().includes(search) &&
          !s.rollNumber.toLowerCase().includes(search) &&
          !s.email.toLowerCase().includes(search)
        ) {
          return false;
        }
        return true;
      });

      return {
        ok: true,
        data: {
          count: filtered.length,
          students: filtered.map((s) => computeStudentSummary(s)),
        },
      };
    }

    case 'get_student_360': {
      const studentId = typeof rawArgs.studentId === 'string' ? rawArgs.studentId : '';
      const matched = resolveStudent(studentId);
      if (!matched) {
        return { ok: false, error: `Student "${studentId}" not found.` };
      }
      const detail = getStudent360Detail(matched.id);
      return { ok: true, data: detail };
    }

    case 'get_attendance_report': {
      const studentIdArg = typeof rawArgs.studentId === 'string' ? rawArgs.studentId : '';
      const courseCode = typeof rawArgs.courseCode === 'string' ? rawArgs.courseCode.trim().toUpperCase() : '';
      const date = typeof rawArgs.date === 'string' ? rawArgs.date.trim() : '';
      const resolved = studentIdArg ? resolveStudent(studentIdArg) : undefined;
      if (studentIdArg && !resolved) {
        return { ok: false, error: `Student "${studentIdArg}" not found.` };
      }

      const records = db.attendance.filter((a) => {
        if (resolved && a.studentId !== resolved.id) return false;
        if (courseCode && a.courseCode !== courseCode) return false;
        if (date && a.date !== date) return false;
        return true;
      });
      const attended = records.filter(
        (r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Excused'
      ).length;
      const rate = records.length > 0 ? Math.round((attended / records.length) * 100) : 100;

      return {
        ok: true,
        data: {
          totalRecords: records.length,
          attendedCount: attended,
          attendanceRate: rate,
          records,
        },
      };
    }

    case 'mark_attendance': {
      const studentIdArg = typeof rawArgs.studentId === 'string' ? rawArgs.studentId : '';
      const courseCode = typeof rawArgs.courseCode === 'string' ? rawArgs.courseCode.trim().toUpperCase() : '';
      const date = typeof rawArgs.date === 'string' ? rawArgs.date.trim() : '';
      const status = rawArgs.status as AttendanceStatus;
      const note = typeof rawArgs.note === 'string' ? rawArgs.note.trim() : undefined;

      const stu = resolveStudent(studentIdArg);
      if (!stu) return { ok: false, error: `Student "${studentIdArg}" not found.` };
      if (!['Present', 'Absent', 'Late', 'Excused'].includes(status)) {
        return { ok: false, error: `Invalid attendance status "${String(status)}".` };
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return { ok: false, error: 'Date must be in YYYY-MM-DD format.' };
      }

      const existing = db.attendance.find(
        (a) => a.studentId === stu.id && a.courseCode === courseCode && a.date === date
      );
      let record: AttendanceRecord;
      if (existing) {
        existing.status = status;
        existing.recordedBy = actorName;
        if (note !== undefined) existing.note = note;
        record = existing;
      } else {
        record = {
          id: `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          studentId: stu.id,
          courseCode,
          date,
          status,
          recordedBy: actorName,
          note,
        };
        db.attendance.push(record);
      }
      saveDb();
      return {
        ok: true,
        data: {
          record,
          updatedSummary: computeStudentSummary(stu),
        },
      };
    }

    case 'get_marks_summary': {
      const studentIdArg = typeof rawArgs.studentId === 'string' ? rawArgs.studentId : '';
      const courseCode = typeof rawArgs.courseCode === 'string' ? rawArgs.courseCode.trim().toUpperCase() : '';
      const resolved = studentIdArg ? resolveStudent(studentIdArg) : undefined;
      if (studentIdArg && !resolved) {
        return { ok: false, error: `Student "${studentIdArg}" not found.` };
      }

      const studentMap = new Map(db.students.map((s) => [s.id, s]));
      const items = db.marks
        .filter((m) => {
          if (resolved && m.studentId !== resolved.id) return false;
          if (courseCode && m.courseCode !== courseCode) return false;
          return true;
        })
        .map((m) => {
          const totalScore = m.internalScore + m.examScore;
          const totalMax = m.internalMax + m.examMax;
          const percentage = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;
          return {
            ...m,
            studentName: studentMap.get(m.studentId)?.name ?? 'Unknown',
            totalScore,
            totalMax,
            percentage,
          };
        });

      return { ok: true, data: { count: items.length, marks: items } };
    }

    case 'record_marks': {
      const studentIdArg = typeof rawArgs.studentId === 'string' ? rawArgs.studentId : '';
      const courseCode = typeof rawArgs.courseCode === 'string' ? rawArgs.courseCode.trim().toUpperCase() : '';
      const assessment = typeof rawArgs.assessment === 'string' ? rawArgs.assessment.trim() : '';
      const internalScore = Number(rawArgs.internalScore);
      const examScore = Number(rawArgs.examScore);

      const stu = resolveStudent(studentIdArg);
      if (!stu) return { ok: false, error: `Student "${studentIdArg}" not found.` };
      if (!assessment) return { ok: false, error: 'Assessment name is required.' };
      if (Number.isNaN(internalScore) || internalScore < 0 || internalScore > 30) {
        return { ok: false, error: 'internalScore must be between 0 and 30.' };
      }
      if (Number.isNaN(examScore) || examScore < 0 || examScore > 70) {
        return { ok: false, error: 'examScore must be between 0 and 70.' };
      }

      const existing = db.marks.find(
        (m) =>
          m.studentId === stu.id &&
          m.courseCode === courseCode &&
          m.assessment.toLowerCase() === assessment.toLowerCase()
      );
      let record: MarkRecord;
      if (existing) {
        existing.internalScore = internalScore;
        existing.examScore = examScore;
        existing.recordedAt = new Date().toISOString().slice(0, 10);
        record = existing;
      } else {
        record = {
          id: `mrk-${Date.now()}`,
          studentId: stu.id,
          courseCode,
          assessment,
          internalScore,
          internalMax: 30,
          examScore,
          examMax: 70,
          recordedAt: new Date().toISOString().slice(0, 10),
        };
        db.marks.push(record);
      }
      saveDb();
      return { ok: true, data: { record, updatedSummary: computeStudentSummary(stu) } };
    }

    case 'list_assignments': {
      const studentIdArg = typeof rawArgs.studentId === 'string' ? rawArgs.studentId : '';
      const courseCode = typeof rawArgs.courseCode === 'string' ? rawArgs.courseCode.trim().toUpperCase() : '';
      const status = typeof rawArgs.status === 'string' ? rawArgs.status.trim() : '';
      const resolved = studentIdArg ? resolveStudent(studentIdArg) : undefined;
      if (studentIdArg && !resolved) {
        return { ok: false, error: `Student "${studentIdArg}" not found.` };
      }

      const studentMap = new Map(db.students.map((s) => [s.id, s]));
      const items = db.assignments
        .filter((a) => {
          if (resolved && a.studentId !== resolved.id) return false;
          if (courseCode && a.courseCode !== courseCode) return false;
          if (status && a.status !== status) return false;
          return true;
        })
        .map((a) => ({
          ...a,
          studentName: studentMap.get(a.studentId)?.name ?? 'Unknown',
        }));

      return { ok: true, data: { count: items.length, assignments: items } };
    }

    case 'create_assignment': {
      const studentIdArg = typeof rawArgs.studentId === 'string' ? rawArgs.studentId : '';
      const courseCode = typeof rawArgs.courseCode === 'string' ? rawArgs.courseCode.trim().toUpperCase() : '';
      const title = typeof rawArgs.title === 'string' ? rawArgs.title.trim() : '';
      const description =
        typeof rawArgs.description === 'string' ? rawArgs.description.trim() : 'Course deliverable.';
      const dueDate = typeof rawArgs.dueDate === 'string' ? rawArgs.dueDate.trim() : '';
      const maxScore = rawArgs.maxScore !== undefined ? Number(rawArgs.maxScore) : 100;

      const stu = resolveStudent(studentIdArg);
      if (!stu) return { ok: false, error: `Student "${studentIdArg}" not found.` };
      if (!title) return { ok: false, error: 'Title is required.' };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
        return { ok: false, error: 'dueDate must be YYYY-MM-DD.' };
      }

      const created: AssignmentRecord = {
        id: `asg-${Date.now()}`,
        studentId: stu.id,
        courseCode,
        title,
        description,
        dueDate,
        status: 'Pending',
        maxScore: Number.isNaN(maxScore) || maxScore <= 0 ? 100 : maxScore,
      };
      db.assignments.unshift(created);
      saveDb();
      return { ok: true, data: created };
    }

    case 'grade_assignment': {
      const assignmentId = typeof rawArgs.assignmentId === 'string' ? rawArgs.assignmentId.trim() : '';
      const status = rawArgs.status as AssignmentRecord['status'];
      const score = rawArgs.score !== undefined ? Number(rawArgs.score) : undefined;
      const feedback = typeof rawArgs.feedback === 'string' ? rawArgs.feedback.trim() : undefined;

      const item = db.assignments.find((a) => a.id === assignmentId);
      if (!item) return { ok: false, error: `Assignment "${assignmentId}" not found.` };
      if (!['Pending', 'Submitted', 'Graded', 'Overdue'].includes(status)) {
        return { ok: false, error: `Invalid assignment status "${String(status)}".` };
      }
      item.status = status;
      if (score !== undefined && !Number.isNaN(score)) item.score = score;
      if (feedback !== undefined) item.feedback = feedback;
      if (status === 'Submitted' && !item.submittedAt) {
        item.submittedAt = new Date().toISOString().slice(0, 10);
      }
      saveDb();
      return { ok: true, data: item };
    }

    case 'identify_at_risk_students': {
      const threshold =
        rawArgs.minAttendanceThreshold !== undefined ? Number(rawArgs.minAttendanceThreshold) : 75;
      const summaries = db.students.map((s) => computeStudentSummary(s));
      const flagged = summaries.filter(
        (s) =>
          s.riskLevel !== 'Nominal' ||
          s.attendanceRate < (Number.isNaN(threshold) ? 75 : threshold)
      );
      return {
        ok: true,
        data: {
          threshold: Number.isNaN(threshold) ? 75 : threshold,
          flaggedCount: flagged.length,
          students: flagged,
        },
      };
    }

    default:
      return { ok: false, error: `Unknown MCP tool "${toolName}".` };
  }
}

export function readMcpResource(uri: string): { ok: boolean; contents?: unknown; error?: string } {
  const db = getDb();
  switch (uri) {
    case 'student360://roster':
      return {
        ok: true,
        contents: db.students.map((s) => computeStudentSummary(s)),
      };
    case 'student360://at-risk':
      return {
        ok: true,
        contents: getDashboardOverview().atRiskList,
      };
    case 'student360://courses':
      return {
        ok: true,
        contents: db.courses,
      };
    default:
      return { ok: false, error: `Resource URI "${uri}" not found.` };
  }
}

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export function handleMcpJsonRpc(
  body: JsonRpcRequest,
  actorName = 'MCP Client'
): Record<string, unknown> {
  const id = body.id ?? null;

  if (!body || body.jsonrpc !== '2.0' || typeof body.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32600, message: 'Invalid JSON-RPC 2.0 Request' },
    };
  }

  switch (body.method) {
    case 'initialize':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2025-03-26',
          serverInfo: {
            name: 'student360-mcp-server',
            version: '1.0.0',
          },
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
          },
        },
      };

    case 'ping':
      return { jsonrpc: '2.0', id, result: {} };

    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: MCP_TOOLS,
        },
      };

    case 'tools/call': {
      const params = body.params ?? {};
      const name = typeof params.name === 'string' ? params.name : '';
      const args =
        params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
          ? (params.arguments as Record<string, unknown>)
          : {};
      if (!name) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Missing required parameter: params.name' },
        };
      }
      const outcome = executeMcpTool(name, args, actorName);
      if (!outcome.ok) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: outcome.error ?? 'Tool execution failed.' }],
          },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: false,
          content: [{ type: 'text', text: JSON.stringify(outcome.data, null, 2) }],
          structuredContent: outcome.data,
        },
      };
    }

    case 'resources/list':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          resources: MCP_RESOURCES,
        },
      };

    case 'resources/read': {
      const params = body.params ?? {};
      const uri = typeof params.uri === 'string' ? params.uri : '';
      const outcome = readMcpResource(uri);
      if (!outcome.ok) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32002, message: outcome.error ?? 'Resource not found' },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(outcome.contents, null, 2),
            },
          ],
        },
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${body.method}` },
      };
  }
}
