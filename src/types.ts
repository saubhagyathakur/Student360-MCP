export type UserRole = 'faculty' | 'student';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  studentId?: string;
}

export interface Student {
  id: string;
  rollNumber: string;
  name: string;
  email: string;
  department: string;
  semester: number;
  cohort: string;
  advisor: string;
  phone: string;
  status: 'Active' | 'Probation' | 'Honors';
  enrolledCourseCodes: string[];
  createdAt: string;
}

export interface Course {
  code: string;
  title: string;
  department: string;
  credits: number;
  instructor: string;
  semester: number;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  courseCode: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  recordedBy: string;
  note?: string;
}

export interface MarkRecord {
  id: string;
  studentId: string;
  courseCode: string;
  assessment: string;
  internalScore: number;
  internalMax: number;
  examScore: number;
  examMax: number;
  recordedAt: string;
}

export type AssignmentStatus = 'Pending' | 'Submitted' | 'Graded' | 'Overdue';

export interface AssignmentRecord {
  id: string;
  studentId: string;
  courseCode: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  status: AssignmentStatus;
  score?: number;
  maxScore: number;
  submittedAt?: string;
  feedback?: string;
}

export interface StudentComputedSummary {
  student: Student;
  attendanceRate: number;
  totalClasses: number;
  attendedClasses: number;
  averagePercentage: number;
  gpa: number;
  pendingAssignments: number;
  overdueAssignments: number;
  riskLevel: 'Nominal' | 'Watch' | 'At Risk';
  riskReasons: string[];
}

export interface Student360Detail {
  summary: StudentComputedSummary;
  attendance: AttendanceRecord[];
  marks: Array<MarkRecord & { totalScore: number; totalMax: number; percentage: number; grade: string }>;
  assignments: AssignmentRecord[];
  courses: Course[];
}

export interface DashboardOverview {
  totals: {
    students: number;
    courses: number;
    averageAttendance: number;
    averageGpa: number;
    pendingAssignments: number;
    atRiskStudents: number;
  };
  departmentBreakdown: Array<{
    department: string;
    studentCount: number;
    avgAttendance: number;
    avgPercentage: number;
  }>;
  atRiskList: StudentComputedSummary[];
  recentAssignments: Array<AssignmentRecord & { studentName: string; rollNumber: string }>;
  attendanceTrend: Array<{
    date: string;
    presentRate: number;
    total: number;
  }>;
}

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required?: string[];
  };
}

export interface McpResourceDefinition {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

export interface AiToolTrace {
  toolName: string;
  args: Record<string, unknown>;
  result: unknown;
  durationMs: number;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  toolTraces?: AiToolTrace[];
}
