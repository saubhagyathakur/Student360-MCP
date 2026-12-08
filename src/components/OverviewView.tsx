import { ArrowUpRight } from 'lucide-react';
import type { AuthUser, DashboardOverview, Student360Detail } from '../types.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface OverviewViewProps {
  user: AuthUser;
  overview: (DashboardOverview & { selfDetail?: Student360Detail }) | null;
  loading: boolean;
  onOpenStudent: (studentId: string) => void;
  onNavigate: (tab: 'students' | 'attendance' | 'marks' | 'assignments' | 'mcp' | 'ai') => void;
}

export function OverviewView({
  user,
  overview,
  loading,
  onOpenStudent,
  onNavigate,
}: OverviewViewProps) {
  if (loading || !overview) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  // Scoped Student Self-Overview
  if (user.role === 'student' && overview.selfDetail) {
    const { summary, marks, assignments, courses } = overview.selfDetail;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Attendance Rate</div>
            <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
              {summary.attendanceRate}%
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {summary.attendedClasses} of {summary.totalClasses} sessions attended
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Cumulative GPA</div>
            <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
              {summary.gpa.toFixed(2)}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {summary.averagePercentage}% weighted average
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Pending Assignments</div>
            <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
              {summary.pendingAssignments + summary.overdueAssignments}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {summary.overdueAssignments} overdue
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Academic Standing</div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-2xl font-semibold text-slate-900">{summary.student.status}</span>
              <StatusLabel status={summary.riskLevel} />
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {summary.student.rollNumber} · Sem {summary.student.semester}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Enrolled Courses & Marks</h2>
              <button
                type="button"
                onClick={() => onNavigate('marks')}
                className="text-xs font-medium text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>View ledger</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {courses.map((c) => {
                const courseMark = marks.find((m) => m.courseCode === c.code);
                return (
                  <div key={c.code} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        {c.code} · {c.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {c.instructor} · {c.credits} credits
                      </div>
                    </div>
                    {courseMark ? (
                      <div className="text-right tabular-nums">
                        <div className="text-sm font-semibold text-slate-900">
                          {courseMark.percentage}% ({courseMark.grade})
                        </div>
                        <div className="text-xs text-slate-500">{courseMark.assessment}</div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400">No marks posted</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Your Assignments</h2>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-medium text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Manage all</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {assignments.slice(0, 5).map((a) => (
                <div key={a.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">{a.title}</div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {a.courseCode} · Due {a.dueDate}
                    </div>
                  </div>
                  <StatusLabel status={a.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Faculty / Advisor Overview
  const { totals, departmentBreakdown, atRiskList, recentAssignments, attendanceTrend } = overview;

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Enrolled Students</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {totals.students}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Across {totals.courses} active courses
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Cohort Attendance</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {totals.averageAttendance}%
          </div>
          <div className="mt-1 text-xs text-slate-500">Target threshold 75%</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Cohort Mean GPA</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {totals.averageGpa.toFixed(2)}
          </div>
          <div className="mt-1 text-xs text-slate-500">4.00 institutional scale</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Watch & At-Risk</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {totals.atRiskStudents}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {totals.pendingAssignments} open assignments
          </div>
        </div>
      </div>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Attendance Trend */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Daily Attendance Rate</h2>
              <p className="text-xs text-slate-500">
                Recent instructional sessions across all departments
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="text-xs font-medium text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Open register</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-7 gap-3 items-end h-44 pt-4 border-t border-slate-100">
            {attendanceTrend.map((point) => (
              <div key={point.date} className="flex flex-col items-center h-full justify-end gap-2">
                <span className="text-xs font-mono text-slate-700 tabular-nums">
                  {point.presentRate}%
                </span>
                <div className="w-full max-w-10 bg-slate-100 rounded-md h-28 flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-md transition-all ${
                      point.presentRate >= 75 ? 'bg-sky-600' : 'bg-amber-500'
                    }`}
                    style={{ height: `${Math.max(point.presentRate, 8)}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {point.date.slice(5)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Department Breakdown */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Department Performance</h2>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="text-xs font-medium text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Roster</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {departmentBreakdown.map((dept) => (
              <div key={dept.department} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-900">{dept.department}</span>
                  <span className="text-slate-500 tabular-nums">
                    {dept.studentCount} students · {dept.avgPercentage}% avg
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-800 rounded-full"
                    style={{ width: `${dept.avgPercentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Split: At-Risk Students & Recent Assignments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Advisor Attention Queue</h2>
              <p className="text-xs text-slate-500">
                Flagged automatically by attendance (&lt;75%), marks (&lt;60%), or overdue tasks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className="text-xs font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap"
            >
              Analyze with AI
            </button>
          </div>
          {atRiskList.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">
              All students are currently within nominal attendance and academic thresholds.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {atRiskList.map((item) => (
                <button
                  key={item.student.id}
                  type="button"
                  onClick={() => onOpenStudent(item.student.id)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900">
                      {item.student.name}{' '}
                      <span className="font-mono text-xs text-slate-400">
                        {item.student.rollNumber}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {item.riskReasons.join(' · ') || `Attendance ${item.attendanceRate}%`}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs font-mono text-slate-600 tabular-nums">
                      {item.attendanceRate}% att
                    </span>
                    <StatusLabel status={item.riskLevel} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Assignments</h2>
              <p className="text-xs text-slate-500">Latest submissions and upcoming deadlines</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="text-xs font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentAssignments.map((asg) => (
              <div key={asg.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">{asg.title}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {asg.studentName} · {asg.courseCode} · Due{' '}
                    <span className="tabular-nums">{asg.dueDate}</span>
                  </div>
                </div>
                <StatusLabel status={asg.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
