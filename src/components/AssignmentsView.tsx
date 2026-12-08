import { useEffect, useState, type FormEvent } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { api } from '../lib/api.ts';
import type {
  AssignmentRecord,
  AuthUser,
  Course,
  StudentComputedSummary,
} from '../types.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface AssignmentsViewProps {
  user: AuthUser;
  courses: Course[];
  onDataChanged: () => void;
}

const STATUS_TABS = ['All', 'Pending', 'Submitted', 'Graded', 'Overdue'];

export function AssignmentsView({ user, courses, onDataChanged }: AssignmentsViewProps) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [courseFilter, setCourseFilter] = useState('All');
  const [assignments, setAssignments] = useState<
    Array<AssignmentRecord & { studentName: string; rollNumber: string }>
  >([]);
  const [students, setStudents] = useState<StudentComputedSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Assignment Modal
  const [showCreate, setShowCreate] = useState(false);
  const [studentId, setStudentId] = useState('stu-01');
  const [courseCode, setCourseCode] = useState(courses[0]?.code ?? 'CS301');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-18');
  const [submitting, setSubmitting] = useState(false);

  // Grade Modal
  const [gradingTarget, setGradingTarget] = useState<
    (AssignmentRecord & { studentName: string }) | null
  >(null);
  const [gradeScore, setGradeScore] = useState('90');
  const [gradeStatus, setGradeStatus] = useState<AssignmentRecord['status']>('Graded');
  const [gradeFeedback, setGradeFeedback] = useState('');

  async function loadAssignments() {
    setLoading(true);
    setError(null);
    try {
      const [aRes, sRes] = await Promise.all([
        api.getAssignments({ status: statusFilter, courseCode: courseFilter }),
        user.role === 'faculty' ? api.getStudents() : Promise.resolve({ students: [] }),
      ]);
      setAssignments(aRes.assignments);
      setStudents(sRes.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assignments.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAssignments();
  }, [statusFilter, courseFilter]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.createAssignment({
        studentId,
        courseCode,
        title,
        description,
        dueDate,
        maxScore: 100,
      });
      setTitle('');
      setDescription('');
      setShowCreate(false);
      await loadAssignments();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create assignment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStudentSubmit(id: string) {
    try {
      await api.updateAssignment(id, { status: 'Submitted' });
      await loadAssignments();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit assignment.');
    }
  }

  async function handleSaveGrade(e: FormEvent) {
    e.preventDefault();
    if (!gradingTarget) return;
    setSubmitting(true);
    try {
      await api.updateAssignment(gradingTarget.id, {
        status: gradeStatus,
        score: gradeScore !== '' ? Number(gradeScore) : undefined,
        feedback: gradeFeedback,
      });
      setGradingTarget(null);
      await loadAssignments();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update assignment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter by course"
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="All">All Courses</option>
            {courses.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </div>

        {user.role === 'faculty' && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap self-start lg:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Assignment</span>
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
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Assignment</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Score</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-xs text-slate-500">
                    Loading assignments...
                  </td>
                </tr>
              ) : assignments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-xs text-slate-500">
                    No assignments match the selected filters.
                  </td>
                </tr>
              ) : (
                assignments.map((asg) => (
                  <tr key={asg.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900">
                      {asg.courseCode}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-medium text-slate-900 truncate">{asg.title}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {asg.feedback ? `Feedback: ${asg.feedback}` : asg.description}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {asg.studentName}{' '}
                      <span className="font-mono text-slate-400">{asg.rollNumber}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {asg.dueDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-900 tabular-nums">
                      {asg.score !== undefined ? `${asg.score}/${asg.maxScore}` : `—/${asg.maxScore}`}
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel status={asg.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {user.role === 'faculty' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setGradingTarget(asg);
                            setGradeScore(asg.score !== undefined ? String(asg.score) : '88');
                            setGradeStatus(asg.status === 'Pending' ? 'Graded' : asg.status);
                            setGradeFeedback(asg.feedback ?? '');
                          }}
                          className="px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50 rounded-md"
                        >
                          Grade / Update
                        </button>
                      ) : asg.status === 'Pending' || asg.status === 'Overdue' ? (
                        <button
                          type="button"
                          onClick={() => handleStudentSubmit(asg.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Submitted</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Assignment Modal */}
      {showCreate && user.role === 'faculty' && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-slate-900">Assign Coursework</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Distributed Lock Benchmarks"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Instructions
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Benchmark lease renewals under simulated packet delay."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60"
                >
                  {submitting ? 'Creating...' : 'Create Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grade Assignment Modal */}
      {gradingTarget && user.role === 'faculty' && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Grade Assignment</h2>
                <p className="text-xs text-slate-500">
                  {gradingTarget.title} · {gradingTarget.studentName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradingTarget(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveGrade} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={gradeStatus}
                    onChange={(e) => setGradeStatus(e.target.value as AssignmentRecord['status'])}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Submitted">Submitted</option>
                    <option value="Graded">Graded</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Score (max {gradingTarget.maxScore})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={gradingTarget.maxScore}
                    value={gradeScore}
                    onChange={(e) => setGradeScore(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Instructor Feedback
                </label>
                <textarea
                  rows={2}
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setGradingTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Evaluation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
