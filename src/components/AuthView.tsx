import { useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, Cpu, Lock, ShieldCheck, Users } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { AuthUser } from '../types.ts';

interface AuthViewProps {
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'faculty' | 'student'>('faculty');
  const [department, setDepartment] = useState('Computer Science');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({ name, email, password, role, department });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo(demoRole: 'faculty' | 'student') {
    setError(null);
    setLoading(true);
    try {
      const res = await api.demoLogin(demoRole);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Context Panel */}
      <div className="lg:w-1/2 bg-slate-900 text-slate-100 px-8 py-12 lg:px-16 lg:py-16 flex flex-col justify-between">
        <div>
          <div className="text-lg font-bold tracking-tight text-white">Student360 MCP</div>
          <h1 className="mt-12 text-3xl lg:text-4xl font-semibold tracking-tight text-white max-w-lg text-balance">
            Unified academic records, Model Context Protocol tools, and AI advising.
          </h1>
          <p className="mt-4 text-sm lg:text-base text-slate-300 max-w-md leading-relaxed">
            Manage student profiles, daily attendance, assessment marks, and coursework deadlines
            from a single platform wired directly to a JSON-RPC 2.0 MCP server and Gemini tool calling.
          </p>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-xl border-t border-slate-800 pt-8">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Users className="w-4 h-4 text-sky-400" />
                <span>360° Student Profiles</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Consolidated rosters, GPA calculation, and automated at-risk academic thresholds.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <BookOpen className="w-4 h-4 text-sky-400" />
                <span>Attendance & Marks</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Batch attendance registers, weighted internal/exam ledgers, and assignment grading.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Cpu className="w-4 h-4 text-sky-400" />
                <span>MCP JSON-RPC Server</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                10 live MCP tools and 3 structured resources exposed at <code className="font-mono text-slate-200">/mcp</code>.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>JWT Role Security</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Signed Bearer tokens enforcing faculty mutations and scoped student views.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 text-xs text-slate-400">
          Student360 MCP · Academic Operations & Context Protocol Platform
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:w-1/2 flex items-center justify-center px-6 py-12 lg:px-16">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                {mode === 'login' ? 'Sign in to workspace' : 'Create an account'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {mode === 'login'
                  ? 'Authenticate with your institutional credentials or use instant demo access.'
                  : 'Register a faculty advisor or student profile with JWT session auth.'}
              </p>
            </div>
            <Lock className="w-5 h-5 text-slate-400 shrink-0" />
          </div>

          <div className="mt-5 flex p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Jordan Patel"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Institutional Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="advisor@student360.edu"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value === 'student' ? 'student' : 'faculty')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="faculty">Faculty / Advisor</option>
                    <option value="student">Student</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    <option value="Computer Science">Computer Science</option>
                    <option value="Data Science">Data Science</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Business Analytics">Business Analytics</option>
                  </select>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <span>{loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="text-xs font-medium text-slate-500 mb-3">
              Instant Demo Access (JWT Issued on Server)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('faculty')}
                className="px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap text-center"
              >
                Demo Faculty Advisor
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('student')}
                className="px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap text-center"
              >
                Demo Student (Aarav)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
