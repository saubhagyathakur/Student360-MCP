import { useEffect, useState, type FormEvent } from 'react';
import { Eye, Plus, Search, Trash2, X } from 'lucide-react';
import { api } from '../lib/api.ts';
import type {
  AuthUser,
  Course,
  Student360Detail,
  StudentComputedSummary,
} from '../types.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface StudentsViewProps {
  user: AuthUser;
  courses: Course[];
  selectedStudentId: string | null;
  onSelectStudent: (id: string | null) => void;
  openCreateModal: boolean;
  onCloseCreateModal: () => void;
  onDataChanged: () => void;
}

const DEPARTMENTS = ['All', 'Computer Science', 'Data Science', 'Electronics', 'Business Analytics'];
const STANDINGS = ['All', 'Honors', 'Active', 'Probation'];

export function StudentsView({
  user,
  courses,
  selectedStudentId,
  onSelectStudent,
  openCreateModal,
  onCloseCreateModal,
  onDataChanged,
}: StudentsViewProps) {
  const [students, setStudents] = useState<StudentComputedSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [detail, setDetail] = useState<Student360Detail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create Student Form State
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formDept, setFormDept] = useState('Computer Science');
  const [formAdvisor, setFormAdvisor] = useState('Dr. Elena Vance');
  const [formPhone, setFormPhone] = useState('+1 (555) 214-8820');
  const [formStatus, setFormStatus] = useState<'Active' | 'Probation' | 'Honors'>('Active');
  const [formCourses, setFormCourses] = useState<string[]>(['CS301', 'CS304']);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function loadStudents() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getStudents({ search, department, status: statusFilter });
      setStudents(res.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStudents();
  }, [department, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStudents();
    }, 180);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!selectedStudentId) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    api
      .getStudentDetail(selectedStudentId)
      .then((res) => setDetail(res))
      .catch(() => setDetail(null))
      .finally(() => setDetailLoading(false));
  }, [selectedStudentId]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await api.createStudent({
        name: formName,
        email: formEmail,
        department: formDept,
        semester: 5,
        advisor: formAdvisor,
        phone: formPhone,
        status: formStatus,
        enrolledCourseCodes: formCourses,
      });
      setFormName('');
      setFormEmail('');
      onCloseCreateModal();
      await loadStudents();
      onDataChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to enroll student.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteStudent(id);
      if (selectedStudentId === id) {
        onSelectStudent(null);
      }
      await loadStudents();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove student.');
    }
  }

  function toggleCourse(code: string) {
    setFormCourses((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, roll number, or email..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600"
          >
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d === 'All' ? 'All Departments' : d}
              </option>
            ))}
          </select>

          <div className="flex items-center p-1 bg-slate-100 rounded-lg">
            {STANDINGS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Students Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Roll No.</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-4 text-right">Avg Marks</th>
                <th className="py-3 px-4 text-right">GPA</th>
                <th className="py-3 px-4">Standing</th>
                <th className="py-3 px-4">Risk State</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                [1, 2, 3, 4, 5].map((r) => (
                  <tr key={r}>
                    <td colSpan={9} className="py-3.5 px-4">
                      <div className="h-5 bg-slate-100 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 px-4 text-center text-sm text-slate-500">
                    No student profiles match the current filters.
                  </td>
                </tr>
              ) : (
                students.map((item) => (
                  <tr
                    key={item.student.id}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => onSelectStudent(item.student.id)}
                  >
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {item.student.rollNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{item.student.name}</div>
                      <div className="text-xs text-slate-500">{item.student.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {item.student.department}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                      {item.attendanceRate}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {item.averagePercentage}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {item.gpa.toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel status={item.student.status} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel status={item.riskLevel} />
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectStudent(item.student.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-50 rounded-md transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>360 View</span>
                      </button>
                      {user.role === 'faculty' && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item.student.id)}
                          aria-label={`Remove ${item.student.name}`}
                          className="ml-1 inline-flex items-center p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student 360 Detail Drawer */}
      {selectedStudentId && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {detail ? detail.summary.student.name : 'Student 360 Profile'}
                </h2>
                {detail && (
                  <p className="text-xs text-slate-500">
                    {detail.summary.student.rollNumber} · {detail.summary.student.department} ·
                    Advisor: {detail.summary.student.advisor}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSelectStudent(null)}
                aria-label="Close 360 profile"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailLoading || !detail ? (
              <div className="p-6 space-y-4">
                <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
                <div className="h-48 bg-slate-100 rounded-xl animate-pulse" />
              </div>
            ) : (
              <div className="p-6 space-y-6">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-[11px] text-slate-500">Attendance</div>
                    <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                      {detail.summary.attendanceRate}%
                    </div>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-[11px] text-slate-500">GPA</div>
                    <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                      {detail.summary.gpa.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-[11px] text-slate-500">Avg Marks</div>
                    <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                      {detail.summary.averagePercentage}%
                    </div>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-[11px] text-slate-500">Status</div>
                    <div className="mt-1.5">
                      <StatusLabel status={detail.summary.riskLevel} />
                    </div>
                  </div>
                </div>

                {/* Contact & Courses */}
                <div className="border-t border-slate-200 pt-5">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Profile & Enrolled Courses
                  </h3>
                  <div className="text-xs text-slate-600 space-y-1">
                    <div>
                      Email: <span className="text-slate-900">{detail.summary.student.email}</span> ·
                      Phone: <span className="text-slate-900">{detail.summary.student.phone}</span>
                    </div>
                    <div>
                      Cohort:{' '}
                      <span className="text-slate-900">{detail.summary.student.cohort}</span> ·
                      Semester:{' '}
                      <span className="text-slate-900">{detail.summary.student.semester}</span>
                    </div>
                  </div>
                  <div className="mt-3 divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {detail.courses.map((c) => (
                      <div key={c.code} className="px-3.5 py-2.5 flex justify-between text-xs">
                        <span className="font-medium text-slate-900">
                          {c.code} · {c.title}
                        </span>
                        <span className="text-slate-500">
                          {c.instructor} · {c.credits} cr
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Marks Breakdown */}
                <div className="border-t border-slate-200 pt-5">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Assessment Marks ({detail.marks.length})
                  </h3>
                  {detail.marks.length === 0 ? (
                    <p className="text-xs text-slate-500">No marks recorded yet.</p>
                  ) : (
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="py-2 px-3">Course</th>
                            <th className="py-2 px-3">Assessment</th>
                            <th className="py-2 px-3 text-right">Total</th>
                            <th className="py-2 px-3 text-right">Grade</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {detail.marks.map((m) => (
                            <tr key={m.id}>
                              <td className="py-2 px-3 font-mono font-medium text-slate-900">
                                {m.courseCode}
                              </td>
                              <td className="py-2 px-3 text-slate-700">{m.assessment}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                                {m.totalScore}/{m.totalMax} ({m.percentage}%)
                              </td>
                              <td className="py-2 px-3 text-right font-semibold text-slate-900">
                                {m.grade}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Assignments */}
                <div className="border-t border-slate-200 pt-5">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Assignments ({detail.assignments.length})
                  </h3>
                  {detail.assignments.length === 0 ? (
                    <p className="text-xs text-slate-500">No assignments assigned.</p>
                  ) : (
                    <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                      {detail.assignments.map((a) => (
                        <div key={a.id} className="px-3.5 py-2.5 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-medium text-slate-900">{a.title}</div>
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              {a.courseCode} · Due {a.dueDate}
                              {a.score !== undefined ? ` · Score ${a.score}/${a.maxScore}` : ''}
                            </div>
                          </div>
                          <StatusLabel status={a.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Attendance History */}
                <div className="border-t border-slate-200 pt-5">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Recent Attendance Log ({detail.attendance.length})
                  </h3>
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                    {detail.attendance.slice(0, 8).map((att) => (
                      <div key={att.id} className="px-3.5 py-2 flex items-center justify-between text-xs">
                        <span className="font-mono text-slate-600 tabular-nums">
                          {att.date} · {att.courseCode}
                        </span>
                        <StatusLabel status={att.status} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Enroll Student Modal */}
      {openCreateModal && user.role === 'faculty' && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-slate-900">Enroll New Student</h2>
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Priya Deshmukh"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="priya.d@student360.edu"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {DEPARTMENTS.filter((d) => d !== 'All').map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Standing</label>
                  <select
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(e.target.value as 'Active' | 'Probation' | 'Honors')
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Honors">Honors</option>
                    <option value="Probation">Probation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Advisor</label>
                  <input
                    type="text"
                    value={formAdvisor}
                    onChange={(e) => setFormAdvisor(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Enrolled Courses
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {courses.map((c) => (
                    <label
                      key={c.code}
                      className="flex items-center gap-2 text-xs text-slate-700 border border-slate-200 rounded-lg px-2.5 py-2 cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={formCourses.includes(c.code)}
                        onChange={() => toggleCourse(c.code)}
                      />
                      <span className="truncate">
                        {c.code} · {c.title}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {formError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onCloseCreateModal}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Enrolling...' : 'Enroll Student'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
