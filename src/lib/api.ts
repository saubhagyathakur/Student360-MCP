import type {
  AssignmentRecord,
  AttendanceRecord,
  AttendanceStatus,
  AuthUser,
  Course,
  DashboardOverview,
  McpResourceDefinition,
  McpToolDefinition,
  Student360Detail,
  StudentComputedSummary,
} from '../types.ts';

export class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    if (!headers.has('Content-Type') && options.body) {
      headers.set('Content-Type', 'application/json');
    }
    if (this.token) {
      headers.set('Authorization', `Bearer ${this.token}`);
    }

    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`
      );
    }
    return data as T;
  }

  login(email: string, password: string) {
    return this.request<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  demoLogin(role: 'faculty' | 'student') {
    return this.request<{ token: string; user: AuthUser }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
  }

  register(payload: {
    name: string;
    email: string;
    password: string;
    role: 'faculty' | 'student';
    department: string;
  }) {
    return this.request<{ token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getOverview() {
    return this.request<DashboardOverview & { selfDetail?: Student360Detail }>('/api/overview');
  }

  getCourses() {
    return this.request<{ courses: Course[] }>('/api/courses');
  }

  getStudents(params?: { search?: string; department?: string; status?: string }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.department && params.department !== 'All') qs.set('department', params.department);
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<{ students: StudentComputedSummary[] }>(`/api/students${suffix}`);
  }

  getStudentDetail(id: string) {
    return this.request<Student360Detail>(`/api/students/${encodeURIComponent(id)}`);
  }

  createStudent(payload: {
    name: string;
    email: string;
    department: string;
    semester: number;
    advisor: string;
    phone: string;
    status: 'Active' | 'Probation' | 'Honors';
    enrolledCourseCodes: string[];
  }) {
    return this.request<{ summary: StudentComputedSummary }>('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateStudent(
    id: string,
    payload: Partial<{
      name: string;
      department: string;
      advisor: string;
      phone: string;
      status: 'Active' | 'Probation' | 'Honors';
      enrolledCourseCodes: string[];
    }>
  ) {
    return this.request<{ summary: StudentComputedSummary }>(
      `/api/students/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  }

  deleteStudent(id: string) {
    return this.request<{ deleted: string }>(`/api/students/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  getAttendance(params?: { date?: string; courseCode?: string; studentId?: string }) {
    const qs = new URLSearchParams();
    if (params?.date) qs.set('date', params.date);
    if (params?.courseCode && params.courseCode !== 'All') qs.set('courseCode', params.courseCode);
    if (params?.studentId) qs.set('studentId', params.studentId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<{
      records: Array<AttendanceRecord & { studentName: string; rollNumber: string }>;
    }>(`/api/attendance${suffix}`);
  }

  saveAttendanceBatch(
    records: Array<{
      studentId: string;
      courseCode: string;
      date: string;
      status: AttendanceStatus;
      note?: string;
    }>
  ) {
    return this.request<{ records: AttendanceRecord[] }>('/api/attendance', {
      method: 'POST',
      body: JSON.stringify({ records }),
    });
  }

  getMarks(params?: { courseCode?: string; studentId?: string }) {
    const qs = new URLSearchParams();
    if (params?.courseCode && params.courseCode !== 'All') qs.set('courseCode', params.courseCode);
    if (params?.studentId) qs.set('studentId', params.studentId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<{
      marks: Array<{
        id: string;
        studentId: string;
        studentName: string;
        rollNumber: string;
        courseCode: string;
        assessment: string;
        internalScore: number;
        internalMax: number;
        examScore: number;
        examMax: number;
        totalScore: number;
        totalMax: number;
        percentage: number;
        grade: string;
        recordedAt: string;
      }>;
    }>(`/api/marks${suffix}`);
  }

  recordMarks(payload: {
    studentId: string;
    courseCode: string;
    assessment: string;
    internalScore: number;
    examScore: number;
  }) {
    return this.request<{ record: unknown }>('/api/marks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getAssignments(params?: { status?: string; courseCode?: string; studentId?: string }) {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    if (params?.courseCode && params.courseCode !== 'All') qs.set('courseCode', params.courseCode);
    if (params?.studentId) qs.set('studentId', params.studentId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<{
      assignments: Array<AssignmentRecord & { studentName: string; rollNumber: string }>;
    }>(`/api/assignments${suffix}`);
  }

  createAssignment(payload: {
    studentId: string;
    courseCode: string;
    title: string;
    description: string;
    dueDate: string;
    maxScore: number;
  }) {
    return this.request<{ assignment: AssignmentRecord }>('/api/assignments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateAssignment(
    id: string,
    payload: {
      status?: AssignmentRecord['status'];
      score?: number;
      feedback?: string;
    }
  ) {
    return this.request<{ assignment: AssignmentRecord }>(
      `/api/assignments/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  }

  getMcpManifest() {
    return this.request<{
      serverInfo: {
        name: string;
        version: string;
        protocolVersion: string;
        transport: string;
        endpoint: string;
      };
      tools: McpToolDefinition[];
      resources: McpResourceDefinition[];
    }>('/mcp/manifest');
  }

  executeMcpRpc(method: string, params?: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/mcp', {
      method: 'POST',
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method,
        params: params ?? {},
      }),
    });
  }

  sendAiChat(
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }>
  ) {
    return this.request<{
      reply: string;
      toolTraces: Array<{
        toolName: string;
        args: Record<string, unknown>;
        result: unknown;
        durationMs: number;
      }>;
    }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    });
  }
}

export const api = new ApiClient();
