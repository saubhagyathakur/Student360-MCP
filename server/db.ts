import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AssignmentRecord,
  AttendanceRecord,
  Course,
  DashboardOverview,
  MarkRecord,
  Student,
  Student360Detail,
  StudentComputedSummary,
  UserRole,
} from '../src/types.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  department?: string;
  studentId?: string;
  createdAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  students: Student[];
  courses: Course[];
  attendance: AttendanceRecord[];
  marks: MarkRecord[];
  assignments: AssignmentRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'student360.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function buildSeedData(): DatabaseSchema {
  const courses: Course[] = [
    {
      code: 'CS301',
      title: 'Distributed Systems',
      department: 'Computer Science',
      credits: 4,
      instructor: 'Dr. Elena Vance',
      semester: 5,
    },
    {
      code: 'CS304',
      title: 'Database Internals',
      department: 'Computer Science',
      credits: 4,
      instructor: 'Prof. Arjun Mehta',
      semester: 5,
    },
    {
      code: 'DS210',
      title: 'Statistical Machine Learning',
      department: 'Data Science',
      credits: 4,
      instructor: 'Dr. Priya Nair',
      semester: 5,
    },
    {
      code: 'EC220',
      title: 'Embedded Signal Processing',
      department: 'Electronics',
      credits: 3,
      instructor: 'Prof. Marcus Reed',
      semester: 5,
    },
    {
      code: 'BA305',
      title: 'Operations & Decision Modeling',
      department: 'Business Analytics',
      credits: 3,
      instructor: 'Dr. Claire Moreau',
      semester: 5,
    },
    {
      code: 'CS312',
      title: 'Applied AI & Context Protocols',
      department: 'Computer Science',
      credits: 4,
      instructor: 'Dr. Elena Vance',
      semester: 5,
    },
  ];

  const students: Student[] = [
    {
      id: 'stu-01',
      rollNumber: 'S360-2401',
      name: 'Aarav Sharma',
      email: 'aarav.sharma@student360.edu',
      department: 'Computer Science',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Dr. Elena Vance',
      phone: '+1 (555) 214-8801',
      status: 'Honors',
      enrolledCourseCodes: ['CS301', 'CS304', 'CS312'],
      createdAt: '2026-08-18T09:00:00Z',
    },
    {
      id: 'stu-02',
      rollNumber: 'S360-2402',
      name: 'Maya Lin',
      email: 'maya.lin@student360.edu',
      department: 'Data Science',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Dr. Priya Nair',
      phone: '+1 (555) 214-8802',
      status: 'Honors',
      enrolledCourseCodes: ['DS210', 'CS304', 'CS312'],
      createdAt: '2026-08-18T09:05:00Z',
    },
    {
      id: 'stu-03',
      rollNumber: 'S360-2403',
      name: 'Liam O’Connor',
      email: 'liam.oconnor@student360.edu',
      department: 'Computer Science',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Prof. Arjun Mehta',
      phone: '+1 (555) 214-8803',
      status: 'Probation',
      enrolledCourseCodes: ['CS301', 'CS304', 'CS312'],
      createdAt: '2026-08-18T09:10:00Z',
    },
    {
      id: 'stu-04',
      rollNumber: 'S360-2404',
      name: 'Zara Al-Mansoor',
      email: 'zara.almansoor@student360.edu',
      department: 'Electronics',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Prof. Marcus Reed',
      phone: '+1 (555) 214-8804',
      status: 'Active',
      enrolledCourseCodes: ['EC220', 'CS301', 'CS312'],
      createdAt: '2026-08-18T09:15:00Z',
    },
    {
      id: 'stu-05',
      rollNumber: 'S360-2405',
      name: 'Noah Takahashi',
      email: 'noah.takahashi@student360.edu',
      department: 'Data Science',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Dr. Priya Nair',
      phone: '+1 (555) 214-8805',
      status: 'Active',
      enrolledCourseCodes: ['DS210', 'BA305', 'CS312'],
      createdAt: '2026-08-18T09:20:00Z',
    },
    {
      id: 'stu-06',
      rollNumber: 'S360-2406',
      name: 'Sofia Alvarez',
      email: 'sofia.alvarez@student360.edu',
      department: 'Business Analytics',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Dr. Claire Moreau',
      phone: '+1 (555) 214-8806',
      status: 'Active',
      enrolledCourseCodes: ['BA305', 'DS210', 'CS304'],
      createdAt: '2026-08-18T09:25:00Z',
    },
    {
      id: 'stu-07',
      rollNumber: 'S360-2407',
      name: 'Ethan Brooks',
      email: 'ethan.brooks@student360.edu',
      department: 'Electronics',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Prof. Marcus Reed',
      phone: '+1 (555) 214-8807',
      status: 'Probation',
      enrolledCourseCodes: ['EC220', 'CS301', 'CS304'],
      createdAt: '2026-08-18T09:30:00Z',
    },
    {
      id: 'stu-08',
      rollNumber: 'S360-2408',
      name: 'Ananya Iyer',
      email: 'ananya.iyer@student360.edu',
      department: 'Computer Science',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Dr. Elena Vance',
      phone: '+1 (555) 214-8808',
      status: 'Honors',
      enrolledCourseCodes: ['CS301', 'CS304', 'CS312'],
      createdAt: '2026-08-18T09:35:00Z',
    },
    {
      id: 'stu-09',
      rollNumber: 'S360-2409',
      name: 'Daniel Kim',
      email: 'daniel.kim@student360.edu',
      department: 'Business Analytics',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Dr. Claire Moreau',
      phone: '+1 (555) 214-8809',
      status: 'Active',
      enrolledCourseCodes: ['BA305', 'DS210', 'CS312'],
      createdAt: '2026-08-18T09:40:00Z',
    },
    {
      id: 'stu-10',
      rollNumber: 'S360-2410',
      name: 'Chloe Bennett',
      email: 'chloe.bennett@student360.edu',
      department: 'Data Science',
      semester: 5,
      cohort: '2024–2028',
      advisor: 'Dr. Priya Nair',
      phone: '+1 (555) 214-8810',
      status: 'Active',
      enrolledCourseCodes: ['DS210', 'CS304', 'CS312'],
      createdAt: '2026-08-18T09:45:00Z',
    },
  ];

  const dates = [
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-07',
  ];

  const attendance: AttendanceRecord[] = [];
  let attCounter = 1;
  for (const stu of students) {
    for (let dIdx = 0; dIdx < dates.length; dIdx++) {
      const date = dates[dIdx];
      const courseCode = stu.enrolledCourseCodes[dIdx % stu.enrolledCourseCodes.length];
      let status: AttendanceRecord['status'] = 'Present';
      if (stu.id === 'stu-03') {
        status = dIdx % 2 === 0 ? 'Absent' : dIdx === 5 ? 'Late' : 'Present';
      } else if (stu.id === 'stu-07') {
        status = dIdx < 3 ? 'Absent' : dIdx === 4 ? 'Late' : 'Present';
      } else if (stu.id === 'stu-05' && dIdx === 2) {
        status = 'Late';
      } else if (stu.id === 'stu-06' && dIdx === 1) {
        status = 'Absent';
      } else if (stu.id === 'stu-09' && dIdx === 3) {
        status = 'Excused';
      }
      attendance.push({
        id: `att-${String(attCounter++).padStart(3, '0')}`,
        studentId: stu.id,
        courseCode,
        date,
        status,
        recordedBy: 'Dr. Elena Vance',
      });
    }
  }

  const marks: MarkRecord[] = [
    { id: 'mrk-001', studentId: 'stu-01', courseCode: 'CS301', assessment: 'Midterm Exam', internalScore: 28, internalMax: 30, examScore: 65, examMax: 70, recordedAt: '2026-11-18' },
    { id: 'mrk-002', studentId: 'stu-01', courseCode: 'CS304', assessment: 'Midterm Exam', internalScore: 27, internalMax: 30, examScore: 62, examMax: 70, recordedAt: '2026-11-20' },
    { id: 'mrk-003', studentId: 'stu-01', courseCode: 'CS312', assessment: 'Protocol Lab 1', internalScore: 29, internalMax: 30, examScore: 66, examMax: 70, recordedAt: '2026-11-25' },
    { id: 'mrk-004', studentId: 'stu-02', courseCode: 'DS210', assessment: 'Midterm Exam', internalScore: 29, internalMax: 30, examScore: 64, examMax: 70, recordedAt: '2026-11-19' },
    { id: 'mrk-005', studentId: 'stu-02', courseCode: 'CS304', assessment: 'Midterm Exam', internalScore: 26, internalMax: 30, examScore: 60, examMax: 70, recordedAt: '2026-11-20' },
    { id: 'mrk-006', studentId: 'stu-03', courseCode: 'CS301', assessment: 'Midterm Exam', internalScore: 16, internalMax: 30, examScore: 34, examMax: 70, recordedAt: '2026-11-18' },
    { id: 'mrk-007', studentId: 'stu-03', courseCode: 'CS304', assessment: 'Midterm Exam', internalScore: 17, internalMax: 30, examScore: 36, examMax: 70, recordedAt: '2026-11-20' },
    { id: 'mrk-008', studentId: 'stu-04', courseCode: 'EC220', assessment: 'Midterm Exam', internalScore: 25, internalMax: 30, examScore: 56, examMax: 70, recordedAt: '2026-11-21' },
    { id: 'mrk-009', studentId: 'stu-04', courseCode: 'CS301', assessment: 'Midterm Exam', internalScore: 24, internalMax: 30, examScore: 54, examMax: 70, recordedAt: '2026-11-18' },
    { id: 'mrk-010', studentId: 'stu-05', courseCode: 'DS210', assessment: 'Midterm Exam', internalScore: 23, internalMax: 30, examScore: 51, examMax: 70, recordedAt: '2026-11-19' },
    { id: 'mrk-011', studentId: 'stu-05', courseCode: 'BA305', assessment: 'Midterm Exam', internalScore: 24, internalMax: 30, examScore: 55, examMax: 70, recordedAt: '2026-11-22' },
    { id: 'mrk-012', studentId: 'stu-06', courseCode: 'BA305', assessment: 'Midterm Exam', internalScore: 26, internalMax: 30, examScore: 58, examMax: 70, recordedAt: '2026-11-22' },
    { id: 'mrk-013', studentId: 'stu-06', courseCode: 'DS210', assessment: 'Midterm Exam', internalScore: 22, internalMax: 30, examScore: 49, examMax: 70, recordedAt: '2026-11-19' },
    { id: 'mrk-014', studentId: 'stu-07', courseCode: 'EC220', assessment: 'Midterm Exam', internalScore: 15, internalMax: 30, examScore: 39, examMax: 70, recordedAt: '2026-11-21' },
    { id: 'mrk-015', studentId: 'stu-07', courseCode: 'CS301', assessment: 'Midterm Exam', internalScore: 18, internalMax: 30, examScore: 40, examMax: 70, recordedAt: '2026-11-18' },
    { id: 'mrk-016', studentId: 'stu-08', courseCode: 'CS301', assessment: 'Midterm Exam', internalScore: 29, internalMax: 30, examScore: 67, examMax: 70, recordedAt: '2026-11-18' },
    { id: 'mrk-017', studentId: 'stu-08', courseCode: 'CS312', assessment: 'Protocol Lab 1', internalScore: 28, internalMax: 30, examScore: 65, examMax: 70, recordedAt: '2026-11-25' },
    { id: 'mrk-018', studentId: 'stu-09', courseCode: 'BA305', assessment: 'Midterm Exam', internalScore: 25, internalMax: 30, examScore: 57, examMax: 70, recordedAt: '2026-11-22' },
    { id: 'mrk-019', studentId: 'stu-10', courseCode: 'DS210', assessment: 'Midterm Exam', internalScore: 27, internalMax: 30, examScore: 59, examMax: 70, recordedAt: '2026-11-19' },
    { id: 'mrk-020', studentId: 'stu-10', courseCode: 'CS312', assessment: 'Protocol Lab 1', internalScore: 26, internalMax: 30, examScore: 58, examMax: 70, recordedAt: '2026-11-25' },
  ];

  const assignments: AssignmentRecord[] = [
    {
      id: 'asg-001',
      studentId: 'stu-01',
      courseCode: 'CS301',
      title: 'Raft Consensus State Machine',
      description: 'Implement leader election and log replication with unit tests.',
      dueDate: '2026-12-10',
      status: 'Graded',
      score: 96,
      maxScore: 100,
      submittedAt: '2026-12-06',
      feedback: 'Clean snapshot handling and deterministic network partitions.',
    },
    {
      id: 'asg-002',
      studentId: 'stu-02',
      courseCode: 'DS210',
      title: 'Bayesian Ridge Calibration',
      description: 'Compare posterior predictive intervals across synthetic datasets.',
      dueDate: '2026-12-09',
      status: 'Submitted',
      maxScore: 100,
      submittedAt: '2026-12-07',
    },
    {
      id: 'asg-003',
      studentId: 'stu-03',
      courseCode: 'CS301',
      title: 'Raft Consensus State Machine',
      description: 'Implement leader election and log replication with unit tests.',
      dueDate: '2026-12-04',
      status: 'Overdue',
      maxScore: 100,
    },
    {
      id: 'asg-004',
      studentId: 'stu-03',
      courseCode: 'CS304',
      title: 'B+ Tree Page Compaction',
      description: 'Add split and merge operators for variable-length keys.',
      dueDate: '2026-12-12',
      status: 'Pending',
      maxScore: 100,
    },
    {
      id: 'asg-005',
      studentId: 'stu-04',
      courseCode: 'EC220',
      title: 'FIR Filter Fixed-Point Quantization',
      description: 'Analyze SNR degradation across Q15 and Q31 registers.',
      dueDate: '2026-12-11',
      status: 'Submitted',
      maxScore: 100,
      submittedAt: '2026-12-07',
    },
    {
      id: 'asg-006',
      studentId: 'stu-05',
      courseCode: 'CS312',
      title: 'MCP Tool Schema Specification',
      description: 'Author JSON-RPC 2.0 tool schemas for academic workflows.',
      dueDate: '2026-12-14',
      status: 'Pending',
      maxScore: 100,
    },
    {
      id: 'asg-007',
      studentId: 'stu-06',
      courseCode: 'BA305',
      title: 'Linear Supply Optimization',
      description: 'Formulate simplex dual constraints for multi-hub logistics.',
      dueDate: '2026-12-08',
      status: 'Graded',
      score: 88,
      maxScore: 100,
      submittedAt: '2026-12-05',
      feedback: 'Strong sensitivity table interpretation.',
    },
    {
      id: 'asg-008',
      studentId: 'stu-07',
      courseCode: 'EC220',
      title: 'FIR Filter Fixed-Point Quantization',
      description: 'Analyze SNR degradation across Q15 and Q31 registers.',
      dueDate: '2026-12-03',
      status: 'Overdue',
      maxScore: 100,
    },
    {
      id: 'asg-009',
      studentId: 'stu-08',
      courseCode: 'CS312',
      title: 'MCP Tool Schema Specification',
      description: 'Author JSON-RPC 2.0 tool schemas for academic workflows.',
      dueDate: '2026-12-10',
      status: 'Graded',
      score: 98,
      maxScore: 100,
      submittedAt: '2026-12-06',
      feedback: 'Exemplary schema validation and resource URI design.',
    },
    {
      id: 'asg-010',
      studentId: 'stu-09',
      courseCode: 'BA305',
      title: 'Linear Supply Optimization',
      description: 'Formulate simplex dual constraints for multi-hub logistics.',
      dueDate: '2026-12-11',
      status: 'Pending',
      maxScore: 100,
    },
    {
      id: 'asg-011',
      studentId: 'stu-10',
      courseCode: 'CS304',
      title: 'B+ Tree Page Compaction',
      description: 'Add split and merge operators for variable-length keys.',
      dueDate: '2026-12-09',
      status: 'Submitted',
      maxScore: 100,
      submittedAt: '2026-12-07',
    },
    {
      id: 'asg-012',
      studentId: 'stu-01',
      courseCode: 'CS312',
      title: 'MCP Tool Schema Specification',
      description: 'Author JSON-RPC 2.0 tool schemas for academic workflows.',
      dueDate: '2026-12-14',
      status: 'Pending',
      maxScore: 100,
    },
  ];

  const users: StoredUser[] = [
    {
      id: 'usr-faculty-1',
      name: 'Dr. Elena Vance',
      email: 'advisor@student360.edu',
      passwordHash: hashPassword('Faculty@360'),
      role: 'faculty',
      department: 'Computer Science',
      createdAt: '2026-08-01T08:00:00Z',
    },
    {
      id: 'usr-student-1',
      name: 'Aarav Sharma',
      email: 'aarav.sharma@student360.edu',
      passwordHash: hashPassword('Student@360'),
      role: 'student',
      department: 'Computer Science',
      studentId: 'stu-01',
      createdAt: '2026-08-18T09:00:00Z',
    },
  ];

  return {
    users,
    students,
    courses,
    attendance,
    marks,
    assignments,
  };
}

let memoryDb: DatabaseSchema | null = null;

function ensureLoaded(): DatabaseSchema {
  if (memoryDb) return memoryDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.users)) {
        memoryDb = parsed;
        return memoryDb;
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  memoryDb = buildSeedData();
  saveDb();
  return memoryDb;
}

export function saveDb(): void {
  if (!memoryDb) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(memoryDb, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function getDb(): DatabaseSchema {
  return ensureLoaded();
}

export function percentageToGrade(pct: number): string {
  if (pct >= 93) return 'A+';
  if (pct >= 87) return 'A';
  if (pct >= 80) return 'B+';
  if (pct >= 73) return 'B';
  if (pct >= 65) return 'C+';
  if (pct >= 55) return 'C';
  if (pct >= 45) return 'D';
  return 'F';
}

export function percentageToGpa(pct: number): number {
  if (pct >= 93) return 4.0;
  if (pct >= 87) return 3.8;
  if (pct >= 80) return 3.5;
  if (pct >= 73) return 3.1;
  if (pct >= 65) return 2.7;
  if (pct >= 55) return 2.2;
  if (pct >= 45) return 1.7;
  return 0.8;
}

export function computeStudentSummary(student: Student): StudentComputedSummary {
  const db = getDb();
  const stuAttendance = db.attendance.filter((a) => a.studentId === student.id);
  const totalClasses = stuAttendance.length;
  const attendedClasses = stuAttendance.filter(
    (a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused'
  ).length;
  const attendanceRate = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 100;

  const stuMarks = db.marks.filter((m) => m.studentId === student.id);
  let averagePercentage = 0;
  if (stuMarks.length > 0) {
    const pcts = stuMarks.map((m) => {
      const total = m.internalScore + m.examScore;
      const max = m.internalMax + m.examMax;
      return max > 0 ? (total / max) * 100 : 0;
    });
    averagePercentage = Math.round(pcts.reduce((acc, v) => acc + v, 0) / pcts.length);
  }
  const gpa = stuMarks.length > 0 ? Number(percentageToGpa(averagePercentage).toFixed(2)) : 0;

  const stuAssignments = db.assignments.filter((a) => a.studentId === student.id);
  const pendingAssignments = stuAssignments.filter((a) => a.status === 'Pending').length;
  const overdueAssignments = stuAssignments.filter((a) => a.status === 'Overdue').length;

  const riskReasons: string[] = [];
  if (totalClasses > 0 && attendanceRate < 75) {
    riskReasons.push(`Attendance ${attendanceRate}% (< 75% threshold)`);
  }
  if (stuMarks.length > 0 && averagePercentage < 60) {
    riskReasons.push(`Academic average ${averagePercentage}% (< 60%)`);
  }
  if (overdueAssignments > 0) {
    riskReasons.push(`${overdueAssignments} overdue assignment${overdueAssignments > 1 ? 's' : ''}`);
  }

  let riskLevel: StudentComputedSummary['riskLevel'] = 'Nominal';
  if (riskReasons.length >= 2 || attendanceRate < 65 || (stuMarks.length > 0 && averagePercentage < 55)) {
    riskLevel = 'At Risk';
  } else if (riskReasons.length === 1 || attendanceRate < 82) {
    riskLevel = 'Watch';
  }

  return {
    student,
    attendanceRate,
    totalClasses,
    attendedClasses,
    averagePercentage,
    gpa,
    pendingAssignments,
    overdueAssignments,
    riskLevel,
    riskReasons,
  };
}

export function getStudent360Detail(studentId: string): Student360Detail | null {
  const db = getDb();
  const student = db.students.find((s) => s.id === studentId || s.rollNumber === studentId);
  if (!student) return null;

  const summary = computeStudentSummary(student);
  const attendance = db.attendance
    .filter((a) => a.studentId === student.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const marks = db.marks
    .filter((m) => m.studentId === student.id)
    .map((m) => {
      const totalScore = m.internalScore + m.examScore;
      const totalMax = m.internalMax + m.examMax;
      const percentage = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;
      return {
        ...m,
        totalScore,
        totalMax,
        percentage,
        grade: percentageToGrade(percentage),
      };
    });

  const assignments = db.assignments
    .filter((a) => a.studentId === student.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const courses = db.courses.filter((c) => student.enrolledCourseCodes.includes(c.code));

  return {
    summary,
    attendance,
    marks,
    assignments,
    courses,
  };
}

export function getDashboardOverview(): DashboardOverview {
  const db = getDb();
  const summaries = db.students.map((s) => computeStudentSummary(s));

  const avgAttendance =
    summaries.length > 0
      ? Math.round(summaries.reduce((acc, s) => acc + s.attendanceRate, 0) / summaries.length)
      : 0;
  const withMarks = summaries.filter((s) => s.gpa > 0);
  const avgGpa =
    withMarks.length > 0
      ? Number((withMarks.reduce((acc, s) => acc + s.gpa, 0) / withMarks.length).toFixed(2))
      : 0;

  const pendingAssignments = db.assignments.filter(
    (a) => a.status === 'Pending' || a.status === 'Overdue'
  ).length;
  const atRiskList = summaries.filter((s) => s.riskLevel !== 'Nominal');

  const deptMap = new Map<string, StudentComputedSummary[]>();
  for (const s of summaries) {
    const list = deptMap.get(s.student.department) ?? [];
    list.push(s);
    deptMap.set(s.student.department, list);
  }
  const departmentBreakdown = Array.from(deptMap.entries()).map(([department, list]) => ({
    department,
    studentCount: list.length,
    avgAttendance: Math.round(list.reduce((a, x) => a + x.attendanceRate, 0) / list.length),
    avgPercentage: Math.round(list.reduce((a, x) => a + x.averagePercentage, 0) / list.length),
  }));

  const studentById = new Map(db.students.map((s) => [s.id, s]));
  const recentAssignments = [...db.assignments]
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
    .slice(0, 6)
    .map((a) => {
      const stu = studentById.get(a.studentId);
      return {
        ...a,
        studentName: stu?.name ?? 'Unknown',
        rollNumber: stu?.rollNumber ?? '',
      };
    });

  const dateMap = new Map<string, { present: number; total: number }>();
  for (const rec of db.attendance) {
    const cur = dateMap.get(rec.date) ?? { present: 0, total: 0 };
    cur.total += 1;
    if (rec.status === 'Present' || rec.status === 'Late' || rec.status === 'Excused') {
      cur.present += 1;
    }
    dateMap.set(rec.date, cur);
  }
  const attendanceTrend = Array.from(dateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([date, v]) => ({
      date,
      presentRate: v.total > 0 ? Math.round((v.present / v.total) * 100) : 100,
      total: v.total,
    }));

  return {
    totals: {
      students: db.students.length,
      courses: db.courses.length,
      averageAttendance: avgAttendance,
      averageGpa: avgGpa,
      pendingAssignments,
      atRiskStudents: atRiskList.length,
    },
    departmentBreakdown,
    atRiskList,
    recentAssignments,
    attendanceTrend,
  };
}
