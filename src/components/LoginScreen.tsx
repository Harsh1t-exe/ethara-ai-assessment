import { useAuth } from '../contexts/AuthContext.tsx';
import { useState } from 'react';
import { LogIn, Key, ShieldCheck, CheckCircle, Boxes } from 'lucide-react';

export default function LoginScreen() {
  const { signInWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setError(err?.message || 'Failed to authenticate. Please verify popup permissions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-container" className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center items-center gap-3">
          <div className="bg-emerald-500 text-slate-900 p-3 rounded-2xl shadow-lg shadow-emerald-500/20">
            <Boxes className="w-8 h-8" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">StockFlow</span>
        </div>
        <h2 className="mt-8 text-center text-3xl font-extrabold tracking-tight text-slate-100">
          Sign in to your console
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Relational Database Sandbox & Warehouse Management
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div id="login-card" className="bg-slate-800/85 backdrop-blur-md py-8 px-6 shadow-2xl rounded-3xl border border-slate-700/50 sm:px-10">
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3 text-slate-300 text-sm bg-slate-900/40 p-4 rounded-2xl border border-slate-700/30">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-200">Secure Database Connection</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Authenticates with Google Sign-In and resolves directly to your Cloud SQL PostgreSQL instance on backend.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 text-xs text-slate-400 pl-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Real-time transactional inventory tracking</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Unique SKU and Email validation rules</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Atomic database rollbacks on failure</span>
                </div>
              </div>
            </div>

            {error && (
              <div id="login-error" className="rounded-2xl bg-rose-500/15 border border-rose-500/30 p-4 text-sm text-rose-300">
                {error}
              </div>
            )}

            <div>
              <button
                id="google-signin-btn"
                onClick={handleSignIn}
                disabled={loading}
                className="w-full flex justify-center items-center gap-3 py-3.5 px-4 rounded-2xl shadow-lg shadow-emerald-500/10 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <LogIn className="w-5 h-5" />
                    <span>Connect via Google Auth</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-700/60 pt-6">
            <div className="relative flex justify-center text-xs text-slate-500">
              <span className="bg-slate-800 px-3 flex items-center gap-1.5">
                <Key className="w-3 h-3 text-slate-500" /> Authorized Admin Console
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
