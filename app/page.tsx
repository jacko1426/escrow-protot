'use client';

import { FormEvent, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { User } from '@supabase/supabase-js';
import type React from 'react';
import QRCode from 'react-qr-code';

type Tab = 'home' | 'agreements' | 'new' | 'settings';

type Agreement = {
  id: string;
  title: string;
  description: string | null;
  amount: number;
  your_role: 'buyer' | 'seller';
  counterparty_name: string | null;
  counterparty_email: string | null;
  status: string;
  created_at: string;
  qr_token: string | null;
  buyer_confirmed?: boolean | null;
  seller_confirmed?: boolean | null;
};

type Profile = {
  id: string;
  full_name: string | null;
  date_of_birth: string | null;
  payment_note: string | null;
  avatar_url: string | null;
};

const FALLBACK_NAME = 'You';

/* --------------------- MAIN PAGE --------------------- */

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [testingSupabase, setTestingSupabase] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [editingAgreement, setEditingAgreement] = useState<Agreement | null>(
    null
  );

  // Load current user on mount
  useEffect(() => {
    const loadUser = async () => {
      setAuthLoading(true);
      const { data, error } = await supabase.auth.getUser();
      if (!error && data.user) {
        setUser(data.user);
      }
      setAuthLoading(false);
    };
    loadUser();
  }, []);

  // Load profile whenever user changes
  useEffect(() => {
    const loadProfile = async () => {
      if (!user) {
        setProfile(null);
        return;
      }
      setProfileLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (!error && data) {
        setProfile(data as Profile);
      } else if (error && error.code !== 'PGRST116') {
        console.error('Profile load error', error.message);
      }
      setProfileLoading(false);
    };
    loadProfile();
  }, [user]);

  const handleAuthSuccess = (newUser: User) => {
    setUser(newUser);
    setAuthError(null);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const handleTestSupabase = async () => {
    setTestingSupabase(true);
    setTestResult(null);
    setTestError(null);

    try {
      const { error } = await supabase.from('agreements').select('id').limit(1);
      if (error) {
        setTestError(error.message);
      } else {
        setTestResult('Supabase connection is working! ✅');
      }
    } catch (err: any) {
      setTestError(err.message || 'Unknown error');
    } finally {
      setTestingSupabase(false);
    }
  };

  const handleEditAgreement = (a: Agreement) => {
    setEditingAgreement(a);
    setActiveTab('new');
  };

  const handleFinishedEditing = () => {
    setEditingAgreement(null);
  };

  const displayName =
    profile?.full_name?.trim() || user?.email || FALLBACK_NAME;

  // Auth gate
  if (authLoading) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-600 text-sm">
        Checking session…
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-md p-5 space-y-4">
          <h1 className="text-lg font-semibold text-slate-900 mb-1">
            Pocket Escrow
          </h1>
          <p className="text-xs text-slate-600 mb-2">
            Create a private account to manage your agreements. Your details are
            only used to identify you inside the app.
          </p>
          {authError && (
            <p className="text-xs text-red-500">{authError}</p>
          )}
          <AuthScreen
            onSuccess={handleAuthSuccess}
            setAuthError={setAuthError}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {/* Header */}
      <header className="border-b border-emerald-600 bg-emerald-600 text-emerald-50">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Pocket Escrow
            </h1>
            <p className="text-xs text-emerald-100/90">
              Simple two-person agreements with money held safely in between.
            </p>
          </div>

          <nav className="hidden sm:flex items-center gap-2 text-sm">
            <TopNavButton
              label="Home"
              active={activeTab === 'home'}
              onClick={() => setActiveTab('home')}
            />
            <TopNavButton
              label="Agreements"
              active={activeTab === 'agreements'}
              onClick={() => setActiveTab('agreements')}
            />
            <TopNavButton
              label="New"
              active={activeTab === 'new'}
              onClick={() => setActiveTab('new')}
            />
            <TopNavButton
              label="Settings"
              active={activeTab === 'settings'}
              onClick={() => setActiveTab('settings')}
            />
            <button
              onClick={handleLogout}
              className="ml-2 text-[11px] px-2 py-1 rounded-full border border-emerald-200/80 text-emerald-50 hover:bg-emerald-500/40"
            >
              Log out
            </button>
          </nav>
        </div>

        {/* Mobile tabs */}
        <div className="sm:hidden border-t border-emerald-500 bg-emerald-600/95">
          <div className="flex">
            <MobileTabButton
              label="Home"
              active={activeTab === 'home'}
              onClick={() => setActiveTab('home')}
            />
            <MobileTabButton
              label="Agreements"
              active={activeTab === 'agreements'}
              onClick={() => setActiveTab('agreements')}
            />
            <MobileTabButton
              label="New"
              active={activeTab === 'new'}
              onClick={() => setActiveTab('new')}
            />
            <MobileTabButton
              label="Settings"
              active={activeTab === 'settings'}
              onClick={() => setActiveTab('settings')}
            />
          </div>
        </div>
      </header>

      {/* Content */}
      <section className="flex-1 max-w-3xl mx-auto w-full px-4 py-4 sm:py-6 space-y-4">
        {activeTab === 'home' && (
          <HomeSection
            setActiveTab={setActiveTab}
            displayName={displayName}
            avatarUrl={profile?.avatar_url || undefined}
          />
        )}
        {activeTab === 'agreements' && (
          <AgreementsSection
            onEdit={handleEditAgreement}
            displayName={displayName}
            avatarUrl={profile?.avatar_url || undefined}
          />
        )}
        {activeTab === 'new' && (
          <NewAgreementSection
            editingAgreement={editingAgreement}
            onFinishedEditing={handleFinishedEditing}
            displayName={displayName}
            avatarUrl={profile?.avatar_url || undefined}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsSection
            testingSupabase={testingSupabase}
            testResult={testResult}
            testError={testError}
            onTestSupabase={handleTestSupabase}
            user={user}
            profile={profile}
            setProfile={setProfile}
            profileLoading={profileLoading}
          />
        )}
      </section>
    </main>
  );
}

/* --------------------- AUTH SCREEN --------------------- */

function AuthScreen({
  onSuccess,
  setAuthError,
}: {
  onSuccess: (u: User) => void;
  setAuthError: (msg: string | null) => void;
}) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);

    try {
      if (mode === 'signup') {
        const {
          data: { user },
          error,
        } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error || !user) {
          setAuthError(error?.message || 'Sign up failed');
          setLoading(false);
          return;
        }

        await supabase.from('profiles').upsert({
          id: user.id,
          full_name: fullName.trim() || null,
          date_of_birth: dob || null,
          payment_note: paymentNote.trim() || null,
        });

        onSuccess(user);
      } else {
        const {
          data: { user },
          error,
        } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error || !user) {
          setAuthError(error?.message || 'Login failed');
          setLoading(false);
          return;
        }

        onSuccess(user);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Unknown auth error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex text-xs bg-slate-100 rounded-full p-1">
        <button
          type="button"
          onClick={() => setMode('signup')}
          className={`flex-1 py-1.5 rounded-full ${
            mode === 'signup'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-500'
          }`}
        >
          Sign up
        </button>
        <button
          type="button"
          onClick={() => setMode('login')}
          className={`flex-1 py-1.5 rounded-full ${
            mode === 'login'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-500'
          }`}
        >
          Log in
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
        />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder="Minimum 6 characters"
        />

        {mode === 'signup' && (
          <>
            <Input
              label="Full name"
              value={fullName}
              onChange={setFullName}
              placeholder="Your full legal name"
            />
            <Input
              label="Date of birth"
              type="date"
              value={dob}
              onChange={setDob}
            />
            <Input
              label="Payment details note (optional)"
              value={paymentNote}
              onChange={setPaymentNote}
              placeholder="e.g. Visa ending 1234"
            />
          </>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-full bg-emerald-500 text-white font-semibold text-sm hover:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading
            ? mode === 'signup'
              ? 'Creating account…'
              : 'Logging in…'
            : mode === 'signup'
            ? 'Create account'
            : 'Log in'}
        </button>
      </form>
    </div>
  );
}

/* --------------------- NAV + AVATAR --------------------- */

function TopNavButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition
      ${
        active
          ? 'border-white bg-white/15 text-white'
          : 'border-emerald-400/50 bg-emerald-500/30 text-emerald-50 hover:bg-emerald-400/50'
      }`}
    >
      {label}
    </button>
  );
}

function MobileTabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2 text-xs font-medium border-b-2 transition
      ${
        active
          ? 'border-white text-white bg-emerald-700'
          : 'border-transparent text-emerald-100 bg-emerald-600'
      }`}
    >
      {label}
    </button>
  );
}

function Avatar({
  name,
  imageUrl,
  isYou,
}: {
  name: string;
  imageUrl?: string;
  isYou?: boolean;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 2) || '?';

  const bgClass = isYou
    ? 'bg-emerald-500 text-white'
    : 'bg-slate-200 text-slate-800';

  if (imageUrl) {
    return (
      <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shadow-sm ${bgClass}`}
    >
      {initials}
    </div>
  );
}

/* --------------------- STATUS BADGE + ESCROW INFO --------------------- */

function StatusBadge({ status }: { status: string }) {
  let label = 'Draft – awaiting deposit';
  let classes =
    'bg-amber-50 text-amber-700 border border-amber-300';

  if (status === 'funded') {
    label = 'In holding – funds deposited';
    classes =
      'bg-emerald-50 text-emerald-700 border border-emerald-300';
  } else if (status === 'released') {
    label = 'Released – escrow complete';
    classes = 'bg-slate-100 text-slate-700 border border-slate-300';
  }

  return (
    <span className={`text-[11px] px-2 py-1 rounded-full ${classes}`}>
      {label}
    </span>
  );
}

function EscrowInfo({ status, amount }: { status: string; amount: number }) {
  if (status === 'funded') {
    return (
      <div className="mt-2 text-[11px] text-emerald-800 border border-emerald-200 bg-emerald-50 rounded-md px-3 py-2">
        <span className="font-semibold">
          ${amount.toFixed(2)} is currently held in the escrow account.
        </span>{' '}
        It will only be released once both the buyer and seller confirm the
        release of funds.
      </div>
    );
  }

  if (status === 'released') {
    return (
      <div className="mt-2 text-[11px] text-slate-700 border border-slate-200 bg-slate-50 rounded-md px-3 py-2">
        Funds have been released from escrow. This agreement is complete.
      </div>
    );
  }

  return (
    <div className="mt-2 text-[11px] text-amber-800 border border-amber-200 bg-amber-50 rounded-md px-3 py-2">
      Funds have <span className="font-semibold">not</span> been deposited
      yet. Once the buyer pays ${amount.toFixed(2)}, the money will sit in a
      holding account until both sides approve release.
    </div>
  );
}

/* --------------------- HOME --------------------- */

function HomeSection({
  setActiveTab,
  displayName,
  avatarUrl,
}: {
  setActiveTab: (t: Tab) => void;
  displayName: string;
  avatarUrl?: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm">
        <Avatar name={displayName} imageUrl={avatarUrl} isYou />
        <div>
          <p className="text-xs text-slate-500">Welcome back</p>
          <h2 className="text-base font-semibold text-slate-900">
            Ready to set up a safe agreement?
          </h2>
        </div>
      </div>

      <p className="text-sm text-slate-700 leading-relaxed">
        Pocket Escrow lets a buyer and seller agree on terms, deposit the full
        amount into a holding account, and only release it once both sides are
        happy. Both of you can clearly see when the money is{' '}
        <span className="font-semibold text-emerald-700">
          safely held
        </span>{' '}
        and when it&apos;s been released.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => setActiveTab('new')}
          className="p-4 rounded-xl bg-white border border-emerald-200 hover:border-emerald-400 hover:shadow-sm transition text-left"
        >
          <h3 className="font-medium text-slate-900">
            Create an agreement
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            Start something new between you and one other person.
          </p>
        </button>

        <button
          onClick={() => setActiveTab('agreements')}
          className="p-4 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-sm transition text-left"
        >
          <h3 className="font-medium text-slate-900">
            Review existing agreements
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            See which are unfunded, funded, or released.
          </p>
        </button>
      </div>
    </div>
  );
}

/* --------------------- AGREEMENTS --------------------- */

function AgreementsSection({
  onEdit,
  displayName,
  avatarUrl,
}: {
  onEdit: (a: Agreement) => void;
  displayName: string;
  avatarUrl?: string;
}) {
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('agreements')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) setError(error.message);
      else setAgreements((data || []) as Agreement[]);
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    const message =
      status === 'funded'
        ? 'Mark this agreement as funded? This means the buyer has deposited the full amount into the holding account.'
        : 'Mark this agreement as released? Only do this once both the buyer and seller have agreed to release the funds.';

    const confirmed = window.confirm(message);
    if (!confirmed) return;

    setUpdatingId(id);
    setStatusError(null);
    try {
      const { error } = await supabase
        .from('agreements')
        .update({ status })
        .eq('id', id);

      if (error) {
        setStatusError(error.message);
      } else {
        await load();
      }
    } catch (err: any) {
      setStatusError(err.message || 'Unknown error updating status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          Your agreements
        </h2>
        <button
          onClick={load}
          className="text-xs px-3 py-1 border border-slate-300 rounded-full bg-white hover:border-emerald-400 hover:text-emerald-700"
        >
          Refresh
        </button>
      </div>

      {loading && (
        <p className="text-sm text-slate-500">Loading…</p>
      )}
      {error && (
        <p className="text-sm text-red-500">Error: {error}</p>
      )}
      {statusError && (
        <p className="text-xs text-red-500">Status error: {statusError}</p>
      )}

      {!loading && agreements.length === 0 && (
        <p className="text-sm text-slate-600 border border-dashed border-slate-300 p-4 rounded-xl bg-white">
          No agreements yet. Create your first one from the Home or New
          tabs.
        </p>
      )}

      <div className="space-y-2">
        {agreements.map((a) => (
          <div
            key={a.id}
            className="border border-slate-200 p-3 rounded-xl bg-white shadow-sm"
          >
            <div className="flex justify-between gap-2">
              <div className="space-y-1 max-w-[70%]">
                <h3 className="font-medium text-slate-900 truncate">
                  {a.title}
                </h3>
                {a.description && (
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {a.description}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-end gap-2">
                <StatusBadge status={a.status} />
                <button
                  onClick={() => onEdit(a)}
                  className="text-[11px] px-2 py-1 border rounded-full border-slate-300 hover:border-emerald-400 hover:text-emerald-700 bg-slate-50"
                >
                  Edit
                </button>
              </div>
            </div>

            {/* Profiles */}
            <div className="mt-2 flex items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <Avatar
                  name={displayName}
                  imageUrl={avatarUrl}
                  isYou
                />
                <span className="text-slate-700">{displayName}</span>
              </div>
              <span className="text-slate-400">⇄</span>
              <div className="flex items-center gap-2">
                <Avatar name={a.counterparty_name || 'Other person'} />
                <span className="text-slate-700">
                  {a.counterparty_name || 'Other person'}
                </span>
              </div>
            </div>

            {/* Escrow info */}
            <EscrowInfo status={a.status} amount={a.amount} />

            {/* Amount + role */}
            <div className="mt-2 flex justify-between text-[11px] text-slate-600">
              <span>
                Total escrow amount:{' '}
                <span className="text-slate-900 font-semibold">
                  ${a.amount.toFixed(2)}
                </span>
              </span>
              <span className="capitalize">
                Your role: {a.your_role}
              </span>
            </div>

            <p className="mt-1 text-[10px] text-slate-500">
              Created at {new Date(a.created_at).toLocaleString()}
            </p>

            {/* Status controls with confirmation */}
            <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
              <button
                disabled={updatingId === a.id}
                onClick={() => updateStatus(a.id, 'funded')}
                className="px-3 py-1 rounded-full border border-emerald-400 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Mark as funded
              </button>
              <button
                disabled={updatingId === a.id}
                onClick={() => updateStatus(a.id, 'released')}
                className="px-3 py-1 rounded-full border border-slate-400 text-slate-700 bg-slate-50 hover:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Mark as released
              </button>
            </div>

            {/* QR code */}
            {a.qr_token && (
              <div className="mt-3 border-t border-slate-100 pt-2 flex items-center gap-3">
                <div className="bg-white p-2 rounded-lg border border-slate-200">
                  <QRCode
                    value={JSON.stringify({
                      type: 'pocket-escrow-confirm',
                      agreementId: a.id,
                      token: a.qr_token,
                    })}
                    size={80}
                  />
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  This QR encodes this agreement&apos;s ID and token. Right now
                  it&apos;s for testing only. Later we&apos;ll connect scanning
                  this to confirming and releasing funds.
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------- NEW AGREEMENT --------------------- */

function NewAgreementSection({
  editingAgreement,
  onFinishedEditing,
  displayName,
  avatarUrl,
}: {
  editingAgreement: Agreement | null;
  onFinishedEditing: () => void;
  displayName: string;
  avatarUrl?: string;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [yourRole, setYourRole] = useState<'buyer' | 'seller'>('buyer');
  const [counterpartyName, setCounterpartyName] = useState('');
  const [counterpartyEmail, setCounterpartyEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (editingAgreement) {
      setTitle(editingAgreement.title);
      setDescription(editingAgreement.description || '');
      setAmount(String(editingAgreement.amount));
      setYourRole(editingAgreement.your_role);
      setCounterpartyName(editingAgreement.counterparty_name || '');
      setCounterpartyEmail(editingAgreement.counterparty_email || '');
      setSuccess(null);
    }
  }, [editingAgreement]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(null);

    const numericAmount = Number(amount || '0');

    if (editingAgreement) {
      await supabase
        .from('agreements')
        .update({
          title: title.trim(),
          description: description.trim() || null,
          amount: numericAmount,
          your_role: yourRole,
          counterparty_name: counterpartyName.trim() || null,
          counterparty_email: counterpartyEmail.trim() || null,
        })
        .eq('id', editingAgreement.id);

      setSuccess('Agreement updated ✅');
      onFinishedEditing();
    } else {
      const qrToken =
        Date.now().toString(36) +
        '-' +
        Math.random().toString(36).slice(2, 10);

      await supabase.from('agreements').insert([
        {
          title: title.trim(),
          description: description.trim() || null,
          amount: numericAmount,
          your_role: yourRole,
          counterparty_name: counterpartyName.trim() || null,
          counterparty_email: counterpartyEmail.trim() || null,
          status: 'draft',
          qr_token: qrToken,
        },
      ]);

      setSuccess('Agreement created ✅');
      setTitle('');
      setDescription('');
      setAmount('');
      setCounterpartyName('');
      setCounterpartyEmail('');
    }

    setSaving(false);
  };

  const isEditing = !!editingAgreement;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">
          {isEditing ? 'Edit agreement' : 'New agreement'}
        </h2>
        {isEditing && (
          <button
            type="button"
            onClick={onFinishedEditing}
            className="text-[11px] px-2 py-1 rounded-full border border-slate-300 hover:border-slate-500 bg-white"
          >
            Cancel edit
          </button>
        )}
      </div>

      {/* Profile preview */}
      <div className="flex items-center gap-4 border border-slate-200 rounded-lg p-3 bg-white">
        <div className="flex items-center gap-2">
          <Avatar
            name={displayName}
            imageUrl={avatarUrl}
            isYou
          />
          <span className="text-xs text-slate-700">
            {displayName}
          </span>
        </div>
        <span className="text-xs text-slate-400">⇄</span>
        <div className="flex items-center gap-2">
          <Avatar name={counterpartyName || 'Other person'} />
          <span className="text-xs text-slate-700">
            {counterpartyName || 'Other person'}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 text-sm bg-white border border-slate-200 rounded-xl p-4 shadow-sm"
      >
        <Input
          label="Title"
          value={title}
          placeholder="Example: Mazda 3 car sale"
          onChange={setTitle}
        />

        <Textarea
          label="Description"
          value={description}
          placeholder="What needs to happen before funds are released?"
          onChange={setDescription}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Amount (AUD)"
            type="number"
            value={amount}
            placeholder="12500"
            onChange={setAmount}
          />

          <div className="space-y-1">
            <label className="text-xs text-slate-600">Your role</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setYourRole('buyer')}
                className={`flex-1 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                  yourRole === 'buyer'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-300 bg-slate-50 text-slate-700'
                }`}
              >
                Buyer
              </button>
              <button
                type="button"
                onClick={() => setYourRole('seller')}
                className={`flex-1 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                  yourRole === 'seller'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-300 bg-slate-50 text-slate-700'
                }`}
              >
                Seller
              </button>
            </div>
          </div>
        </div>

        <Input
          label="Other person's name (optional)"
          value={counterpartyName}
          placeholder="Who are you making this deal with?"
          onChange={setCounterpartyName}
        />

        <Input
          label="Other person's email (optional)"
          type="email"
          value={counterpartyEmail}
          placeholder="We can later send them a link."
          onChange={setCounterpartyEmail}
        />

        {success && (
          <p className="text-xs text-emerald-600 mt-1">{success}</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-full bg-emerald-500 text-white font-semibold hover:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saving
            ? isEditing
              ? 'Saving changes…'
              : 'Saving…'
            : isEditing
            ? 'Save changes'
            : 'Create agreement'}
        </button>
      </form>
    </div>
  );
}

/* --------------------- INPUT COMPONENTS (dark text) --------------------- */

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-slate-600">{label}</label>
      <input
        type={type}
        className="w-full bg-white border border-slate-300 px-3 py-1.5 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Textarea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-slate-600">{label}</label>
      <textarea
        className="w-full bg-white border border-slate-300 px-3 py-1.5 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 min-h-[60px]"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/* --------------------- SETTINGS (incl. avatar upload) --------------------- */

function SettingsSection({
  testingSupabase,
  testResult,
  testError,
  onTestSupabase,
  user,
  profile,
  setProfile,
  profileLoading,
}: {
  testingSupabase: boolean;
  testResult: string | null;
  testError: string | null;
  onTestSupabase: () => void;
  user: User;
  profile: Profile | null;
  setProfile: (p: Profile | null) => void;
  profileLoading: boolean;
}) {
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [dob, setDob] = useState(profile?.date_of_birth || '');
  const [paymentNote, setPaymentNote] = useState(
    profile?.payment_note || ''
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setDob(profile.date_of_birth || '');
      setPaymentNote(profile.payment_note || '');
    }
  }, [profile]);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);

    const payload = {
      id: user.id,
      full_name: fullName.trim() || null,
      date_of_birth: dob || null,
      payment_note: paymentNote.trim() || null,
    };

    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload)
      .select()
      .maybeSingle();

    if (error) {
      setProfileMsg(error.message);
    } else if (data) {
      setProfile(data as Profile);
      setProfileMsg('Profile saved ✅');
    }
    setSavingProfile(false);
  };

  const handleAvatarChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError(null);
    setAvatarUploading(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = fileName;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) {
        setAvatarError(uploadError.message);
        setAvatarUploading(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);

      const { data, error } = await supabase
        .from('profiles')
        .upsert({ id: user.id, avatar_url: publicUrl })
        .select()
        .maybeSingle();

      if (error) {
        setAvatarError(error.message);
      } else if (data) {
        setProfile(data as Profile);
      }
    } catch (err: any) {
      setAvatarError(err.message || 'Failed to upload avatar');
    } finally {
      setAvatarUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-slate-900">
        Settings
      </h2>

      {/* Profile card */}
      <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar
              name={profile?.full_name || user.email || FALLBACK_NAME}
              imageUrl={profile?.avatar_url || undefined}
              isYou
            />
            <div>
              <p className="text-sm font-medium text-slate-900">
                {profile?.full_name || user.email}
              </p>
              <p className="text-xs text-slate-500">
                Signed in as {user.email}
              </p>
            </div>
          </div>

          <div className="text-right">
            <label className="inline-flex items-center px-3 py-1.5 rounded-full border border-slate-300 text-[11px] text-slate-700 bg-slate-50 hover:bg-slate-100 cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />
              {avatarUploading ? 'Uploading…' : 'Change photo'}
            </label>
            {avatarError && (
              <p className="mt-1 text-[10px] text-red-500">
                {avatarError}
              </p>
            )}
          </div>
        </div>

        <form
          onSubmit={handleProfileSave}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mt-2"
        >
          <Input
            label="Full name"
            value={fullName}
            onChange={setFullName}
          />
          <Input
            label="Date of birth"
            type="date"
            value={dob}
            onChange={setDob}
          />
          <div className="sm:col-span-2">
            <Input
              label="Payment details note (optional)"
              value={paymentNote}
              onChange={setPaymentNote}
              placeholder="e.g. Visa ending 1234 (no full card numbers)"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={savingProfile || profileLoading}
              className="px-4 py-1.5 rounded-full bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 disabled:opacity-60"
            >
              {savingProfile ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
        {profileMsg && (
          <p className="text-[11px] text-emerald-600 mt-1">
            {profileMsg}
          </p>
        )}
      </div>

      {/* Diagnostics */}
      <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3 shadow-sm">
        <div className="flex justify-between items-center gap-3">
          <div>
            <p className="text-sm font-medium text-slate-900">
              Test Supabase connection
            </p>
            <p className="text-xs text-slate-600">
              Checks if your app can reach your database.
            </p>
          </div>
          <button
            onClick={onTestSupabase}
            disabled={testingSupabase}
            className="px-3 py-1.5 rounded-full border border-emerald-400 text-xs text-emerald-700 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60"
          >
            {testingSupabase ? 'Testing…' : 'Run test'}
          </button>
        </div>

        {testResult && (
          <p className="text-xs text-emerald-600 mt-1">{testResult}</p>
        )}
        {testError && (
          <p className="text-xs text-red-500 mt-1">
            Supabase error: {testError}</p>
        )}
      </div>
    </div>
  );
}
