import React, { useEffect, useState } from 'react';
import { AccountDirectoryEntry } from '../types/echoform';
import {
  adminUpdateAccountExploreVisibility,
  listAllAccountsForAdmin,
  maskEmail,
} from '../services/auth';
import { FIREBASE_PROJECT_ID } from '../services/firebase';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  Eye,
  EyeOff,
  Users,
  Globe,
  Lock,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export const AccountsAdmin: React.FC = () => {
  const [accounts, setAccounts] = useState<AccountDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPrivate, setShowPrivate] = useState(false);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  const loadAccounts = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listAllAccountsForAdmin();
      setAccounts(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message.includes('permission')
            ? 'Admin permission required. Sign in with the verified admin account to view the accounts registry.'
            : err.message
          : 'Could not load accounts.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAccounts();
  }, []);

  const handleToggleExplore = async (entry: AccountDirectoryEntry) => {
    setUpdatingUid(entry.uid);
    setError(null);
    try {
      await adminUpdateAccountExploreVisibility(entry.uid, !entry.showProfileInExplore);
      setAccounts((prev) =>
        prev.map((a) =>
          a.uid === entry.uid ? { ...a, showProfileInExplore: !a.showProfileInExplore } : a
        )
      );
    } catch {
      setError('Failed to update Explore visibility.');
    } finally {
      setUpdatingUid(null);
    }
  };

  const filtered = accounts.filter((a) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      a.username.toLowerCase().includes(q) ||
      a.handle.toLowerCase().includes(q) ||
      (showPrivate && a.realName.toLowerCase().includes(q)) ||
      (showPrivate && a.email.toLowerCase().includes(q))
    );
  });

  const publicCount = accounts.filter((a) => a.showProfileInExplore).length;
  const adminCount = accounts.filter((a) => a.role === 'admin').length;

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-24 px-6 lg:px-16 py-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-1">
              <ShieldCheck className="w-4 h-4" />
              Verified Admin Registry
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Accounts System
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Central directory of registered ZYVALIN ECHOFORM accounts. Private real names and emails are hidden from regular users.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPrivate((v) => !v)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                showPrivate
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-white/5 border-white/15 text-zinc-200 hover:bg-white/10'
              }`}
            >
              {showPrivate ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPrivate ? 'Hide Private Details' : 'Reveal Private Details'}
            </button>
            <button
              type="button"
              onClick={() => void loadAccounts()}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <Users className="w-4 h-4 text-violet-400" />
              Total Accounts
            </div>
            <div className="text-2xl font-bold text-white">{accounts.length}</div>
          </div>
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <Globe className="w-4 h-4 text-cyan-400" />
              Visible in Explore
            </div>
            <div className="text-2xl font-bold text-cyan-400">{publicCount}</div>
          </div>
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <Lock className="w-4 h-4 text-emerald-400" />
              Admin Accounts
            </div>
            <div className="text-2xl font-bold text-emerald-400">{adminCount}</div>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-5">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              showPrivate
                ? 'Search by @username, real name, or email...'
                : 'Search by @username...'
            }
            className="w-full bg-zinc-900/60 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 mb-5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Table */}
        <div className="bg-zinc-900/60 border border-white/10 rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-5">Public Username</th>
                  <th className="py-3.5 px-4">Private Name</th>
                  <th className="py-3.5 px-4">Registered Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Explore</th>
                  <th className="py-3.5 px-5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-zinc-400">
                      Loading accounts directory...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-zinc-400">
                      No matching accounts found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((entry) => (
                    <tr key={entry.uid} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={entry.profileImage}
                            alt={entry.handle}
                            className="w-8 h-8 rounded-lg object-cover border border-white/10"
                          />
                          <div>
                            <div className="font-semibold text-white">{entry.handle}</div>
                            <div className="text-[10px] text-zinc-500 font-mono">
                              {entry.uid.slice(0, 10)}...
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300">
                        {showPrivate ? entry.realName : '••••••••'}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300 font-mono text-[11px]">
                        {showPrivate ? entry.email : maskEmail(entry.email)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            entry.role === 'admin'
                              ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                              : 'bg-zinc-800 text-zinc-300 border border-white/10'
                          }`}
                        >
                          {entry.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          disabled={updatingUid === entry.uid}
                          onClick={() => void handleToggleExplore(entry)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                            entry.showProfileInExplore
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                              : 'bg-zinc-800/80 border-white/10 text-zinc-400'
                          }`}
                        >
                          {entry.showProfileInExplore ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Visible
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" /> Hidden
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-zinc-400">
                        {entry.createdAt
                          ? new Date(entry.createdAt).toLocaleDateString()
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-[11px] text-zinc-500 mt-4">
          Password reset delivery, provider settings, and raw auth logs are managed directly in Firebase project{' '}
          <span className="font-mono text-zinc-400">{FIREBASE_PROJECT_ID}</span>.
        </p>
      </div>
    </div>
  );
};
