import { useEffect, useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { AuthUser, Course, StudentComputedSummary } from '../types.ts';

interface MarksViewProps {
  user: AuthUser;
  courses: Course[];
  onDataChanged: () => void;
}

interface MarkRow {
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
}

export function MarksView({ user, courses, onDataChanged }: MarksViewProps) {
  const [courseFilter, setCourseFilter] = useState('All');
  const [marks, setMarks] = useState<MarkRow[]>([]);
  const [students, setStudents] = useState<StudentComputedSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [studentId, setStudentId] = useState('stu-01');
  const [courseCode, setCourseCode] = useState(courses[0]?.code ?? 'CS301');
  const [assessment, setAssessment] = useState('Final Exam');
  const [internalScore, setInternalScore] = useState('26');
  const [examScore, setExamScore] = useState('58');
  const [submitting, setSubmitting] = useState(false);

  async function loadMarks() {
    setLoading(true);
    setError(null);
    try {
      const [mRes, sRes] = await Promise.all([
        api.getMarks({ courseCode: courseFilter }),
        user.role === 'faculty' ? api.getStudents() : Promise.resolve({ students: [] }),
      ]);
      setMarks(mRes.marks);
      setStudents(sRes.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load marks.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMarks();
  }, [courseFilter]);

  async function handleSaveMark(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.recordMarks({
        studentId,
        courseCode,
        assessment,
        internalScore: Number(internalScore),
        examScore: Number(examScore),
      });
      setShowModal(false);
      await loadMarks();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save marks.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter by course"
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="All">All Courses</option>
            {courses.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} · {c.title}
              </option>
            ))}
          </select>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {marks.length} assessment entries
          </span>
        </div>

        {user.role === 'faculty' && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Marks</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Roll No.</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Assessment</th>
                <th className="py-3 px-4 text-right">Internal</th>
                <th className="py-3 px-4 text-right">Exam</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">%</th>
                <th className="py-3 px-4 text-right">Grade</th>
                <th className="py-3 px-4 text-right">Recorded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-8 px-4 text-center text-xs text-slate-500">
                    Loading marks ledger...
                  </td>
                </tr>
              ) : marks.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 px-4 text-center text-xs text-slate-500">
                    No marks found for this filter.
                  </td>
                </tr>
              ) : (
                marks.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {m.rollNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{m.studentName}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">{m.courseCode}</td>
                    <td className="py-3 px-4 text-xs text-slate-700">{m.assessment}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {m.internalScore}/{m.internalMax}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {m.examScore}/{m.examMax}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                      {m.totalScore}/{m.totalMax}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      <span
                        className={
                          m.percentage < 60 ? 'text-red-700 font-semibold' : 'text-slate-900'
                        }
                      >
                        {m.percentage}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-xs text-slate-900">
                      {m.grade}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {m.recordedAt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && user.role === 'faculty' && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-slate-900">Record Assessment Marks</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMark} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Student</label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {students.map((s) => (
                    <option key={s.student.id} value={s.student.id}>
                      {s.student.rollNumber} · {s.student.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
                  <select
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {courses.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assessment</label>
                  <input
                    type="text"
                    required
                    value={assessment}
                    onChange={(e) => setAssessment(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Internal (0–30)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    required
                    value={internalScore}
                    onChange={(e) => setInternalScore(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Exam (0–70)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={70}
                    required
                    value={examScore}
                    onChange={(e) => setExamScore(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Marks'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
