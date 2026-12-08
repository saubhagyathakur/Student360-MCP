import { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import { api } from '../lib/api.ts';
import type {
  AttendanceRecord,
  AttendanceStatus,
  AuthUser,
  Course,
  StudentComputedSummary,
} from '../types.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface AttendanceViewProps {
  user: AuthUser;
  courses: Course[];
  onDataChanged: () => void;
}

const STATUS_OPTIONS: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Excused'];

export function AttendanceView({ user, courses, onDataChanged }: AttendanceViewProps) {
  const [date, setDate] = useState('2026-12-07');
  const [courseCode, setCourseCode] = useState(courses[0]?.code ?? 'CS301');
  const [students, setStudents] = useState<StudentComputedSummary[]>([]);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [history, setHistory] = useState<
    Array<AttendanceRecord & { studentName: string; rollNumber: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [stuRes, attRes] = await Promise.all([
        api.getStudents(),
        api.getAttendance({ courseCode: user.role === 'faculty' ? courseCode : undefined }),
      ]);
      setStudents(stuRes.students);
      setHistory(attRes.records);

      const initialDraft: Record<string, AttendanceStatus> = {};
      for (const s of stuRes.students) {
        const match = attRes.records.find(
          (r) => r.studentId === s.student.id && r.date === date && r.courseCode === courseCode
        );
        initialDraft[s.student.id] = match?.status ?? 'Present';
      }
      setDraftStatuses(initialDraft);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [courseCode, date]);

  async function handleSaveRegister() {
    setSaving(true);
    setSavedNotice(null);
    setError(null);
    try {
      const enrolled = students.filter((s) => s.student.enrolledCourseCodes.includes(courseCode));
      const targetList = enrolled.length > 0 ? enrolled : students;
      const payload = targetList.map((s) => ({
        studentId: s.student.id,
        courseCode,
        date,
        status: draftStatuses[s.student.id] ?? 'Present',
      }));
      await api.saveAttendanceBatch(payload);
      setSavedNotice(`Saved ${payload.length} attendance entries for ${courseCode} (${date}).`);
      await loadData();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  }

  const registerStudents = students.filter((s) =>
    s.student.enrolledCourseCodes.includes(courseCode)
  );

  return (
    <div className="space-y-6">
      {user.role === 'faculty' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Session Attendance Register</h2>
              <p className="text-xs text-slate-500">
                Select a course and instructional date, mark statuses, and persist to the database.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                aria-label="Select course"
                className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
              >
                {courses.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.title}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Session date"
                className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              />
              <button
                type="button"
                onClick={handleSaveRegister}
                disabled={saving || registerStudents.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Register'}</span>
              </button>
            </div>
          </div>

          {savedNotice && (
            <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <Check className="w-3.5 h-3.5" />
              <span>{savedNotice}</span>
            </div>
          )}

          {error && (
            <div className="px-5 py-2.5 bg-red-50 border-b border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Roll No.</th>
                  <th className="py-2.5 px-4">Student</th>
                  <th className="py-2.5 px-4 text-right">Cumulative</th>
                  <th className="py-2.5 px-4">Session Status ({date})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-8 px-4 text-center text-xs text-slate-500">
                      Loading enrolled roster...
                    </td>
                  </tr>
                ) : registerStudents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 px-4 text-center text-xs text-slate-500">
                      No students enrolled in {courseCode}.
                    </td>
                  </tr>
                ) : (
                  registerStudents.map((item) => {
                    const current = draftStatuses[item.student.id] ?? 'Present';
                    return (
                      <tr key={item.student.id}>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                          {item.student.rollNumber}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{item.student.name}</div>
                          <div className="text-xs text-slate-500">{item.student.department}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                          <span
                            className={
                              item.attendanceRate < 75
                                ? 'text-red-700 font-semibold'
                                : 'text-slate-700'
                            }
                          >
                            {item.attendanceRate}%
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
                            {STATUS_OPTIONS.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setDraftStatuses((prev) => ({
                                    ...prev,
                                    [item.student.id]: opt,
                                  }))
                                }
                                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                                  current === opt
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Historical Attendance Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Attendance Ledger</h2>
            <p className="text-xs text-slate-500">
              {user.role === 'faculty'
                ? `Recorded sessions for ${courseCode}`
                : 'Your recorded attendance sessions across courses'}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {history.length} records
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Course</th>
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4">Recorded By</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-xs text-slate-500">
                    No attendance records found.
                  </td>
                </tr>
              ) : (
                history.slice(0, 25).map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {rec.date}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs font-medium text-slate-900">
                      {rec.courseCode}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-900">
                      {rec.studentName}{' '}
                      <span className="font-mono text-slate-400">{rec.rollNumber}</span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500">{rec.recordedBy}</td>
                    <td className="py-2.5 px-4">
                      <StatusLabel status={rec.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
