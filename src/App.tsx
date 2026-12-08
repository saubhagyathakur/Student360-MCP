/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  Award,
  BookCheck,
  CalendarCheck,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { AiAdvisorView } from './components/AiAdvisorView.tsx';
import { AssignmentsView } from './components/AssignmentsView.tsx';
import { AttendanceView } from './components/AttendanceView.tsx';
import { AuthView } from './components/AuthView.tsx';
import { MarksView } from './components/MarksView.tsx';
import { McpConsoleView } from './components/McpConsoleView.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { StudentsView } from './components/StudentsView.tsx';
import { api } from './lib/api.ts';
import type { AuthUser, Course, DashboardOverview, Student360Detail } from './types.ts';

type NavTab =
  | 'overview'
  | 'students'
  | 'attendance'
  | 'marks'
  | 'assignments'
  | 'mcp'
  | 'ai';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'students', label: 'Student Profiles', icon: Users },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'marks', label: 'Marks & Grades', icon: Award },
  { id: 'assignments', label: 'Assignments', icon: BookCheck },
  { id: 'mcp', label: 'MCP Server', icon: Cpu },
  { id: 'ai', label: 'AI Advisor', icon: MessageSquareText },
];

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [overview, setOverview] = useState<
    (DashboardOverview & { selfDetail?: Student360Detail }) | null
  >(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [openEnrollModal, setOpenEnrollModal] = useState(false);

  async function refreshDashboardData() {
    if (!token) return;
    setLoadingOverview(true);
    try {
      const [ov, cs] = await Promise.all([api.getOverview(), api.getCourses()]);
      setOverview(ov);
      setCourses(cs.courses);
    } catch {
      // handled gracefully in views
    } finally {
      setLoadingOverview(false);
    }
  }

  useEffect(() => {
    if (token) {
      void refreshDashboardData();
    }
  }, [token]);

  function handleAuthenticated(newToken: string, authUser: AuthUser) {
    api.setToken(newToken);
    setToken(newToken);
    setUser(authUser);
    setActiveTab('overview');
  }

  function handleSignOut() {
    api.setToken(null);
    setToken(null);
    setUser(null);
    setOverview(null);
    setSelectedStudentId(null);
  }

  function handleOpenStudent360(studentId: string) {
    setSelectedStudentId(studentId);
    setActiveTab('students');
  }

  if (!token || !user) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
  }

  const activeLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Student360 MCP
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div>
            <div className="text-sm font-medium text-slate-900 truncate">{user.name}</div>
            <div className="text-xs text-slate-500 truncate">
              {user.role === 'faculty' ? 'Faculty Advisor' : 'Student'} ·{' '}
              {user.department ?? 'Academic'}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 flex">
          <div className="w-64 bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold tracking-tight text-slate-900">
                Student360 MCP
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span>Student360</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{activeLabel}</span>
            </div>
          </div>

          <div className="shrink-0">
            {user.role === 'faculty' ? (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('students');
                  setOpenEnrollModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enroll Student</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                <span>Ask AI Advisor</span>
              </button>
            )}
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              user={user}
              overview={overview}
              loading={loadingOverview}
              onOpenStudent={handleOpenStudent360}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'students' && (
            <StudentsView
              user={user}
              courses={courses}
              selectedStudentId={selectedStudentId}
              onSelectStudent={setSelectedStudentId}
              openCreateModal={openEnrollModal}
              onCloseCreateModal={() => setOpenEnrollModal(false)}
              onDataChanged={() => void refreshDashboardData()}
            />
          )}

          {activeTab === 'attendance' && (
            <AttendanceView
              user={user}
              courses={courses}
              onDataChanged={() => void refreshDashboardData()}
            />
          )}

          {activeTab === 'marks' && (
            <MarksView
              user={user}
              courses={courses}
              onDataChanged={() => void refreshDashboardData()}
            />
          )}

          {activeTab === 'assignments' && (
            <AssignmentsView
              user={user}
              courses={courses}
              onDataChanged={() => void refreshDashboardData()}
            />
          )}

          {activeTab === 'mcp' && (
            <McpConsoleView onDataChanged={() => void refreshDashboardData()} />
          )}

          {activeTab === 'ai' && (
            <AiAdvisorView
              user={user}
              onDataChanged={() => void refreshDashboardData()}
            />
          )}
        </main>
      </div>
    </div>
  );
}
