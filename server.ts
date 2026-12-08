import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { runAcademicAiChat } from './server/ai.ts';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireFaculty,
  signJwt,
} from './server/auth.ts';
import {
  computeStudentSummary,
  getDashboardOverview,
  getDb,
  getStudent360Detail,
  hashPassword,
  percentageToGrade,
  saveDb,
  verifyPassword,
} from './server/db.ts';
import {
  handleMcpJsonRpc,
  type JsonRpcRequest,
  MCP_RESOURCES,
  MCP_TOOLS,
} from './server/mcp.ts';
import type {
  AssignmentRecord,
  AttendanceRecord,
  AttendanceStatus,
  AuthUser,
  MarkRecord,
  Student,
  UserRole,
} from './src/types.ts';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'student360-mcp', timestamp: new Date().toISOString() });
  });

  // ---------------------------------------------------------------------------
  // Authentication (JWT)
  // ---------------------------------------------------------------------------
  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const authUser: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      studentId: user.studentId,
    };
    const token = signJwt(authUser);
    res.json({ token, user: authUser });
  });

  app.post('/api/auth/demo', (req, res) => {
    const role = req.body?.role === 'student' ? 'student' : 'faculty';
    const db = getDb();
    const user = db.users.find((u) => u.role === role);
    if (!user) {
      res.status(404).json({ error: 'Demo account unavailable.' });
      return;
    }
    const authUser: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      studentId: user.studentId,
    };
    const token = signJwt(authUser);
    res.json({ token, user: authUser });
  });

  app.post('/api/auth/register', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role: UserRole = req.body?.role === 'faculty' ? 'faculty' : 'student';
    const department =
      typeof req.body?.department === 'string' && req.body.department.trim()
        ? req.body.department.trim()
        : 'Computer Science';

    if (!name || !email || password.length < 6) {
      res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
      return;
    }
    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with that email already exists.' });
      return;
    }

    let linkedStudentId: string | undefined;
    if (role === 'student') {
      const existingStu = db.students.find((s) => s.email.toLowerCase() === email);
      if (existingStu) {
        linkedStudentId = existingStu.id;
      } else {
        const nextNum = 2401 + db.students.length;
        const newStudent: Student = {
          id: `stu-${Date.now()}`,
          rollNumber: `S360-${nextNum}`,
          name,
          email,
          department,
          semester: 5,
          cohort: '2024–2028',
          advisor: 'Dr. Elena Vance',
          phone: '+1 (555) 214-8899',
          status: 'Active',
          enrolledCourseCodes: ['CS301', 'CS304', 'CS312'],
          createdAt: new Date().toISOString(),
        };
        db.students.push(newStudent);
        linkedStudentId = newStudent.id;
      }
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role,
      department,
      studentId: linkedStudentId,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb();

    const authUser: AuthUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      department: newUser.department,
      studentId: newUser.studentId,
    };
    const token = signJwt(authUser);
    res.status(201).json({ token, user: authUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // ---------------------------------------------------------------------------
  // Overview & Courses
  // ---------------------------------------------------------------------------
  app.get('/api/overview', requireAuth, (req: AuthenticatedRequest, res) => {
    const overview = getDashboardOverview();
    if (req.user?.role === 'student' && req.user.studentId) {
      const detail = getStudent360Detail(req.user.studentId);
      res.json({ ...overview, selfDetail: detail });
      return;
    }
    res.json(overview);
  });

  app.get('/api/courses', requireAuth, (_req, res) => {
    res.json({ courses: getDb().courses });
  });

  // ---------------------------------------------------------------------------
  // Students CRUD
  // ---------------------------------------------------------------------------
  app.get('/api/students', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const department =
      typeof req.query.department === 'string' ? req.query.department.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    let students = db.students;
    if (req.user?.role === 'student' && req.user.studentId) {
      students = students.filter((s) => s.id === req.user?.studentId);
    }

    const filtered = students.filter((s) => {
      if (department && department !== 'All' && s.department !== department) return false;
      if (status && status !== 'All' && s.status !== status) return false;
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

    res.json({
      students: filtered.map((s) => computeStudentSummary(s)),
    });
  });

  app.get('/api/students/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    if (req.user?.role === 'student' && req.user.studentId !== id) {
      res.status(403).json({ error: 'Students can only access their own 360 profile.' });
      return;
    }
    const detail = getStudent360Detail(id);
    if (!detail) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    res.json(detail);
  });

  app.post('/api/students', requireAuth, requireFaculty, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const department =
      typeof req.body?.department === 'string' && req.body.department.trim()
        ? req.body.department.trim()
        : 'Computer Science';
    const semester = Number(req.body?.semester) || 5;
    const advisor =
      typeof req.body?.advisor === 'string' && req.body.advisor.trim()
        ? req.body.advisor.trim()
        : 'Dr. Elena Vance';
    const phone =
      typeof req.body?.phone === 'string' && req.body.phone.trim()
        ? req.body.phone.trim()
        : '+1 (555) 214-8800';
    const status = ['Active', 'Probation', 'Honors'].includes(req.body?.status)
      ? req.body.status
      : 'Active';
    const enrolledCourseCodes = Array.isArray(req.body?.enrolledCourseCodes)
      ? req.body.enrolledCourseCodes.filter((c: unknown) => typeof c === 'string')
      : ['CS301', 'CS304', 'CS312'];

    if (!name || !email) {
      res.status(400).json({ error: 'Student name and email are required.' });
      return;
    }

    const db = getDb();
    if (db.students.some((s) => s.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'A student with this email already exists.' });
      return;
    }

    const rollNumber =
      typeof req.body?.rollNumber === 'string' && req.body.rollNumber.trim()
        ? req.body.rollNumber.trim()
        : `S360-${2401 + db.students.length}`;

    const student: Student = {
      id: `stu-${Date.now()}`,
      rollNumber,
      name,
      email,
      department,
      semester,
      cohort: '2024–2028',
      advisor,
      phone,
      status,
      enrolledCourseCodes: enrolledCourseCodes.length > 0 ? enrolledCourseCodes : ['CS301'],
      createdAt: new Date().toISOString(),
    };
    db.students.unshift(student);
    saveDb();
    res.status(201).json({ summary: computeStudentSummary(student) });
  });

  app.patch('/api/students/:id', requireAuth, requireFaculty, (req, res) => {
    const db = getDb();
    const stu = db.students.find((s) => s.id === req.params.id);
    if (!stu) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) stu.name = req.body.name.trim();
    if (typeof req.body?.department === 'string' && req.body.department.trim())
      stu.department = req.body.department.trim();
    if (typeof req.body?.advisor === 'string' && req.body.advisor.trim())
      stu.advisor = req.body.advisor.trim();
    if (typeof req.body?.phone === 'string' && req.body.phone.trim())
      stu.phone = req.body.phone.trim();
    if (['Active', 'Probation', 'Honors'].includes(req.body?.status)) stu.status = req.body.status;
    if (Array.isArray(req.body?.enrolledCourseCodes)) {
      stu.enrolledCourseCodes = req.body.enrolledCourseCodes.filter(
        (c: unknown) => typeof c === 'string'
      );
    }
    saveDb();
    res.json({ summary: computeStudentSummary(stu) });
  });

  app.delete('/api/students/:id', requireAuth, requireFaculty, (req, res) => {
    const db = getDb();
    const idx = db.students.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const [removed] = db.students.splice(idx, 1);
    db.attendance = db.attendance.filter((a) => a.studentId !== removed.id);
    db.marks = db.marks.filter((m) => m.studentId !== removed.id);
    db.assignments = db.assignments.filter((a) => a.studentId !== removed.id);
    saveDb();
    res.json({ deleted: removed.id });
  });

  // ---------------------------------------------------------------------------
  // Attendance
  // ---------------------------------------------------------------------------
  app.get('/api/attendance', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    const courseCode = typeof req.query.courseCode === 'string' ? req.query.courseCode.trim() : '';
    const studentId =
      req.user?.role === 'student' && req.user.studentId
        ? req.user.studentId
        : typeof req.query.studentId === 'string'
          ? req.query.studentId.trim()
          : '';

    const studentMap = new Map(db.students.map((s) => [s.id, s]));
    const records = db.attendance
      .filter((a) => {
        if (date && a.date !== date) return false;
        if (courseCode && courseCode !== 'All' && a.courseCode !== courseCode) return false;
        if (studentId && a.studentId !== studentId) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((a) => {
        const stu = studentMap.get(a.studentId);
        return {
          ...a,
          studentName: stu?.name ?? 'Unknown',
          rollNumber: stu?.rollNumber ?? '',
        };
      });

    res.json({ records });
  });

  app.post('/api/attendance', requireAuth, requireFaculty, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const entries: Array<{
      studentId: string;
      courseCode: string;
      date: string;
      status: AttendanceStatus;
      note?: string;
    }> = Array.isArray(req.body?.records) ? req.body.records : [req.body];

    const updated: AttendanceRecord[] = [];
    for (const entry of entries) {
      if (
        !entry ||
        typeof entry.studentId !== 'string' ||
        typeof entry.courseCode !== 'string' ||
        typeof entry.date !== 'string' ||
        !['Present', 'Absent', 'Late', 'Excused'].includes(entry.status)
      ) {
        continue;
      }
      const existing = db.attendance.find(
        (a) =>
          a.studentId === entry.studentId &&
          a.courseCode === entry.courseCode &&
          a.date === entry.date
      );
      if (existing) {
        existing.status = entry.status;
        existing.recordedBy = req.user?.name ?? 'Faculty';
        if (typeof entry.note === 'string') existing.note = entry.note;
        updated.push(existing);
      } else {
        const rec: AttendanceRecord = {
          id: `att-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          studentId: entry.studentId,
          courseCode: entry.courseCode,
          date: entry.date,
          status: entry.status,
          recordedBy: req.user?.name ?? 'Faculty',
          note: typeof entry.note === 'string' ? entry.note : undefined,
        };
        db.attendance.push(rec);
        updated.push(rec);
      }
    }

    if (updated.length === 0) {
      res.status(400).json({ error: 'No valid attendance records supplied.' });
      return;
    }
    saveDb();
    res.status(201).json({ records: updated });
  });

  // ---------------------------------------------------------------------------
  // Marks & Grades
  // ---------------------------------------------------------------------------
  app.get('/api/marks', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const courseCode = typeof req.query.courseCode === 'string' ? req.query.courseCode.trim() : '';
    const studentId =
      req.user?.role === 'student' && req.user.studentId
        ? req.user.studentId
        : typeof req.query.studentId === 'string'
          ? req.query.studentId.trim()
          : '';

    const studentMap = new Map(db.students.map((s) => [s.id, s]));
    const marks = db.marks
      .filter((m) => {
        if (courseCode && courseCode !== 'All' && m.courseCode !== courseCode) return false;
        if (studentId && m.studentId !== studentId) return false;
        return true;
      })
      .map((m) => {
        const stu = studentMap.get(m.studentId);
        const totalScore = m.internalScore + m.examScore;
        const totalMax = m.internalMax + m.examMax;
        const percentage = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;
        return {
          ...m,
          studentName: stu?.name ?? 'Unknown',
          rollNumber: stu?.rollNumber ?? '',
          totalScore,
          totalMax,
          percentage,
          grade: percentageToGrade(percentage),
        };
      });

    res.json({ marks });
  });

  app.post('/api/marks', requireAuth, requireFaculty, (req, res) => {
    const studentId = typeof req.body?.studentId === 'string' ? req.body.studentId : '';
    const courseCode = typeof req.body?.courseCode === 'string' ? req.body.courseCode : '';
    const assessment =
      typeof req.body?.assessment === 'string' && req.body.assessment.trim()
        ? req.body.assessment.trim()
        : 'Midterm Exam';
    const internalScore = Number(req.body?.internalScore);
    const examScore = Number(req.body?.examScore);
    const internalMax = Number(req.body?.internalMax) || 30;
    const examMax = Number(req.body?.examMax) || 70;

    const db = getDb();
    if (!db.students.some((s) => s.id === studentId)) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    if (
      Number.isNaN(internalScore) ||
      internalScore < 0 ||
      internalScore > internalMax ||
      Number.isNaN(examScore) ||
      examScore < 0 ||
      examScore > examMax
    ) {
      res.status(400).json({ error: 'Scores must be within valid maximum bounds.' });
      return;
    }

    const existing = db.marks.find(
      (m) =>
        m.studentId === studentId &&
        m.courseCode === courseCode &&
        m.assessment.toLowerCase() === assessment.toLowerCase()
    );
    let record: MarkRecord;
    if (existing) {
      existing.internalScore = internalScore;
      existing.examScore = examScore;
      existing.internalMax = internalMax;
      existing.examMax = examMax;
      existing.recordedAt = new Date().toISOString().slice(0, 10);
      record = existing;
    } else {
      record = {
        id: `mrk-${Date.now()}`,
        studentId,
        courseCode,
        assessment,
        internalScore,
        internalMax,
        examScore,
        examMax,
        recordedAt: new Date().toISOString().slice(0, 10),
      };
      db.marks.unshift(record);
    }
    saveDb();
    res.status(201).json({ record });
  });

  // ---------------------------------------------------------------------------
  // Assignments
  // ---------------------------------------------------------------------------
  app.get('/api/assignments', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const courseCode = typeof req.query.courseCode === 'string' ? req.query.courseCode.trim() : '';
    const studentId =
      req.user?.role === 'student' && req.user.studentId
        ? req.user.studentId
        : typeof req.query.studentId === 'string'
          ? req.query.studentId.trim()
          : '';

    const studentMap = new Map(db.students.map((s) => [s.id, s]));
    const assignments = db.assignments
      .filter((a) => {
        if (status && status !== 'All' && a.status !== status) return false;
        if (courseCode && courseCode !== 'All' && a.courseCode !== courseCode) return false;
        if (studentId && a.studentId !== studentId) return false;
        return true;
      })
      .map((a) => {
        const stu = studentMap.get(a.studentId);
        return {
          ...a,
          studentName: stu?.name ?? 'Unknown',
          rollNumber: stu?.rollNumber ?? '',
        };
      });

    res.json({ assignments });
  });

  app.post('/api/assignments', requireAuth, requireFaculty, (req, res) => {
    const studentId = typeof req.body?.studentId === 'string' ? req.body.studentId : '';
    const courseCode = typeof req.body?.courseCode === 'string' ? req.body.courseCode : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const dueDate = typeof req.body?.dueDate === 'string' ? req.body.dueDate.trim() : '';
    const maxScore = Number(req.body?.maxScore) || 100;

    const db = getDb();
    if (!db.students.some((s) => s.id === studentId)) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    if (!title || !dueDate) {
      res.status(400).json({ error: 'Title and due date are required.' });
      return;
    }

    const created: AssignmentRecord = {
      id: `asg-${Date.now()}`,
      studentId,
      courseCode,
      title,
      description: description || 'Course deliverable.',
      dueDate,
      status: 'Pending',
      maxScore,
    };
    db.assignments.unshift(created);
    saveDb();
    res.status(201).json({ assignment: created });
  });

  app.patch('/api/assignments/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const item = db.assignments.find((a) => a.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Assignment not found.' });
      return;
    }
    if (req.user?.role === 'student') {
      if (item.studentId !== req.user.studentId) {
        res.status(403).json({ error: 'Cannot update another student’s assignment.' });
        return;
      }
      if (req.body?.status === 'Submitted') {
        item.status = 'Submitted';
        item.submittedAt = new Date().toISOString().slice(0, 10);
        saveDb();
        res.json({ assignment: item });
        return;
      }
      res.status(403).json({ error: 'Students can only submit assignments.' });
      return;
    }

    if (['Pending', 'Submitted', 'Graded', 'Overdue'].includes(req.body?.status)) {
      item.status = req.body.status;
    }
    if (req.body?.score !== undefined && req.body?.score !== '') {
      const num = Number(req.body.score);
      if (!Number.isNaN(num) && num >= 0 && num <= item.maxScore) {
        item.score = num;
      }
    }
    if (typeof req.body?.feedback === 'string') {
      item.feedback = req.body.feedback.trim();
    }
    if (item.status === 'Submitted' && !item.submittedAt) {
      item.submittedAt = new Date().toISOString().slice(0, 10);
    }
    saveDb();
    res.json({ assignment: item });
  });

  // ---------------------------------------------------------------------------
  // Model Context Protocol (MCP) Server Endpoints
  // ---------------------------------------------------------------------------
  app.get('/mcp/manifest', (_req, res) => {
    res.json({
      serverInfo: {
        name: 'student360-mcp-server',
        version: '1.0.0',
        protocolVersion: '2025-03-26',
        transport: 'HTTP JSON-RPC 2.0',
        endpoint: '/mcp',
      },
      tools: MCP_TOOLS,
      resources: MCP_RESOURCES,
    });
  });

  app.post('/mcp', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as JsonRpcRequest;
    if (
      req.user?.role === 'student' &&
      body?.method === 'tools/call' &&
      ['mark_attendance', 'record_marks', 'create_assignment', 'grade_assignment'].includes(
        String(body.params?.name ?? '')
      )
    ) {
      res.status(403).json({
        jsonrpc: '2.0',
        id: body.id ?? null,
        error: {
          code: -32001,
          message: 'Faculty JWT authorization required to invoke mutating MCP tools.',
        },
      });
      return;
    }

    const response = handleMcpJsonRpc(body, req.user?.name ?? 'MCP Client');
    res.json(response);
  });

  // ---------------------------------------------------------------------------
  // Gemini AI Advisor (Function Calling over Student360 MCP Tools)
  // ---------------------------------------------------------------------------
  app.post('/api/ai/chat', requireAuth, async (req: AuthenticatedRequest, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    if (!message) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }
    try {
      const result = await runAcademicAiChat({
        message,
        history,
        user: req.user!,
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI Advisor request failed.';
      res.status(500).json({ error: msg });
    }
  });

  // ---------------------------------------------------------------------------
  // Vite Dev Middleware or Static Production Build
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Student360 MCP server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
