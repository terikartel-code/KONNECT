import React, { useRef, useState } from 'react';
import { Camera, Eye, EyeOff, Moon, Sun, Upload, UserPlus } from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { CAMPUS_IMAGES } from '../../data/seedData';
import { GradeLevel } from '../../types/hallpass';
import { processAvatarFile } from '../../utils/mediaStorage';
import { ProfilePhotoModal } from '../common/ProfilePhotoModal';
import { PWAInstallButton } from '../common/PWAInstallButton';

const AVATAR_COLOR_OPTIONS = [
  'from-rose-500 to-orange-400',
  'from-sky-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-violet-500 to-fuchsia-600',
  'from-amber-500 to-rose-500',
];

const SAMPLE_AVATARS = [
  { label: 'Campus Portrait', url: CAMPUS_IMAGES.studentPortrait },
  { label: 'Library Vibes', url: CAMPUS_IMAGES.artSketchbook },
  { label: 'Quad Sunset', url: CAMPUS_IMAGES.quadSunset },
  { label: 'Game Night', url: CAMPUS_IMAGES.basketballGym },
];

export const LoginScreen: React.FC = () => {
  const {
    state,
    login,
    signup,
    signInWithGoogle,
    completeGoogleOnboarding,
    cancelGoogleOnboarding,
    pendingGoogleUser,
    toggleTheme,
  } = useHallPass();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Sign In fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Sign Up fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [grade, setGrade] = useState<GradeLevel>('Junior');
  const [signupPassword, setSignupPassword] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(CAMPUS_IMAGES.studentPortrait);
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLOR_OPTIONS[0]);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Google Onboarding fields
  const [gFullName, setGFullName] = useState('');
  const [gUsername, setGUsername] = useState('');
  const [gGrade, setGGrade] = useState<GradeLevel>('Junior');
  const [gStudentId, setGStudentId] = useState('');
  const [gBio, setGBio] = useState('');
  const [gAvatarColor, setGAvatarColor] = useState(AVATAR_COLOR_OPTIONS[1]);

  React.useEffect(() => {
    if (pendingGoogleUser) {
      setGFullName(pendingGoogleUser.displayName || '');
      const prefix = (pendingGoogleUser.email.split('@')[0] || 'wildcat')
        .toLowerCase()
        .replace(/[^a-z0-9_.]/g, '');
      setGUsername(prefix || 'wildcat');
    }
  }, [pendingGoogleUser]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    const res = await signInWithGoogle();
    setGoogleLoading(false);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  const handleCompleteGoogleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGoogleLoading(true);
    const res = await completeGoogleOnboarding({
      fullName: gFullName,
      username: gUsername,
      grade: gGrade,
      studentId: gStudentId,
      bio: gBio,
      avatarUrl: pendingGoogleUser?.photoURL,
      avatarColor: gAvatarColor,
    });
    setGoogleLoading(false);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(identifier, password);
    if (!res.ok) {
      setError(res.error || 'Unable to sign in.');
    }
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = signup({
      fullName,
      username,
      email,
      studentId,
      grade,
      password: signupPassword,
      bio,
      avatarUrl,
      avatarColor,
    });
    if (!res.ok) {
      setError(res.error || 'Unable to create account.');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processAvatarFile(file, 400);
      setAvatarUrl(processed);
    } catch {
      // Ignore malformed file
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between watery-bg text-zinc-950 dark:text-zinc-50 px-4 py-6 transition-colors">
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full story-ring p-[2px]">
            <div className="w-full h-full rounded-full overflow-hidden bg-black flex items-center justify-center">
              <img
                src="/assets/aistudio/_____________________________TikTok_b1222756.jfif"
                alt="KONNECT"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <span className="font-brand font-extrabold text-lg">KONNECT</span>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton variant="login" />
          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[40px] min-w-[40px] px-3 py-2 rounded-xl border border-sky-200/80 dark:border-sky-800/70 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-slate-800 flex items-center gap-2 text-xs font-medium transition-colors"
            aria-label="Toggle Light or Dark Mode"
          >
            {state.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Split Container */}
      <div className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Left Editorial Campus Showcase (Desktop) */}
        <div className="hidden lg:flex flex-col gap-5">
          <div className="relative rounded-3xl overflow-hidden aspect-[4/3] border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <img
              src={CAMPUS_IMAGES.quadSunset}
              alt="Central High Main Quad at golden hour"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-6 text-white">
              <p className="text-xs font-medium text-rose-200 mb-1">
                Central High School · Campus Network
              </p>
              <h2 className="font-display text-2xl font-bold leading-snug text-balance">
                Every pep rally, club moment, and study group in one place.
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm border border-sky-200/80 dark:border-sky-900/60 p-4">
              <div className="font-display font-bold text-xl font-mono-num">
                {state.users.filter((u) => u.role === 'student').length}+
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Students</div>
            </div>
            <div className="rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm border border-sky-200/80 dark:border-sky-900/60 p-4">
              <div className="font-display font-bold text-xl font-mono-num">
                {state.users.filter((u) => u.role === 'club').length}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Official Clubs</div>
            </div>
            <div className="rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm border border-sky-200/80 dark:border-sky-900/60 p-4">
              <div className="font-display font-bold text-xl font-mono-num">
                {state.posts.length}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Campus Posts</div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="w-full max-w-md mx-auto">
          <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-sky-200/80 dark:border-sky-900/60 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="text-center mb-6">
              <div className="w-14 h-14 mx-auto mb-3 rounded-full overflow-hidden border border-zinc-300 dark:border-zinc-700 bg-black shadow-sm">
                <img
                  src="/assets/aistudio/_____________________________TikTok_b1222756.jfif"
                  alt="KONNECT emblem"
                  className="w-full h-full object-cover"
                />
              </div>
              <h1 className="font-brand text-3xl font-extrabold">KONNECT</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                {pendingGoogleUser
                  ? 'Finish setting up your live campus profile'
                  : mode === 'signin'
                    ? 'Sign in with Google for live sync or your campus account'
                    : 'Create your verified high school profile'}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            {pendingGoogleUser ? (
              <form onSubmit={handleCompleteGoogleOnboarding} className="space-y-3.5">
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200/80 dark:border-sky-900/60">
                  {pendingGoogleUser.photoURL ? (
                    <img
                      src={pendingGoogleUser.photoURL}
                      alt={pendingGoogleUser.displayName}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div
                      className={`w-11 h-11 rounded-full bg-gradient-to-br ${gAvatarColor} flex items-center justify-center text-white font-bold shrink-0`}
                    >
                      {(gFullName || 'KN').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                      Google Connected · Live Sync
                    </div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
                      {pendingGoogleUser.email}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={gFullName}
                      onChange={(e) => setGFullName(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      @Username
                    </label>
                    <input
                      type="text"
                      required
                      value={gUsername}
                      onChange={(e) => setGUsername(e.target.value)}
                      placeholder="your.handle"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Grade / Role
                    </label>
                    <select
                      value={gGrade}
                      onChange={(e) => setGGrade(e.target.value as GradeLevel)}
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                    >
                      <option value="Freshman">Freshman (Class of '29)</option>
                      <option value="Sophomore">Sophomore (Class of '28)</option>
                      <option value="Junior">Junior (Class of '27)</option>
                      <option value="Senior">Senior (Class of '26)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Student ID (optional)
                    </label>
                    <input
                      type="text"
                      value={gStudentId}
                      onChange={(e) => setGStudentId(e.target.value)}
                      placeholder="CHS-2701"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Short Bio
                  </label>
                  <input
                    type="text"
                    value={gBio}
                    onChange={(e) => setGBio(e.target.value)}
                    placeholder="Clubs, sports, or favorite spot"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                </div>

                {!pendingGoogleUser.photoURL && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500">Avatar color:</span>
                    {AVATAR_COLOR_OPTIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setGAvatarColor(c)}
                        className={`w-5 h-5 rounded-full bg-gradient-to-br ${c} ${
                          gAvatarColor === c ? 'ring-2 ring-sky-500 ring-offset-1' : ''
                        }`}
                      />
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={googleLoading}
                  className="w-full h-11 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  {googleLoading ? 'Saving Profile...' : 'Enter KONNECT Live'}
                </button>
                <button
                  type="button"
                  onClick={() => void cancelGoogleOnboarding()}
                  className="w-full py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                >
                  Use a different account
                </button>
              </form>
            ) : (
              <>
                {/* Live Multi-Phone Sync Google Button */}
                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  disabled={googleLoading}
                  className="w-full h-11 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 text-zinc-900 dark:text-zinc-100 font-semibold text-sm flex items-center justify-center gap-2.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50 mb-4"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>
                    {googleLoading ? 'Connecting...' : 'Continue with Google (Live Sync)'}
                  </span>
                </button>

                <div className="relative flex items-center justify-center mb-4">
                  <div className="border-t border-zinc-200 dark:border-zinc-800 w-full" />
                  <span className="px-3 bg-white dark:bg-zinc-900 text-[11px] text-zinc-400 whitespace-nowrap">
                    or use campus account
                  </span>
                  <div className="border-t border-zinc-200 dark:border-zinc-800 w-full" />
                </div>

                {/* Segmented Mode Switch */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 mb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                    }}
                    className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                      mode === 'signin'
                        ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                    }}
                    className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                      mode === 'signup'
                        ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                {mode === 'signin' ? (
                  <form onSubmit={handleSignIn} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Username, School Email, or Student ID
                      </label>
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Enter username, email, or student ID"
                        className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm transition-colors mt-2 cursor-pointer"
                    >
                      Log In to KONNECT
                    </button>
                  </form>
                ) : (
              <form onSubmit={handleSignUp} className="space-y-3">
                {/* Profile Photo Picker */}
                <div className="flex items-center gap-3 pb-1">
                  <div
                    className={`w-14 h-14 rounded-full overflow-hidden shrink-0 bg-gradient-to-br ${avatarColor} flex items-center justify-center text-white font-display font-bold border border-zinc-200 dark:border-zinc-700`}
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Selected avatar"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{(fullName || 'KN').slice(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{avatarUrl ? 'Change Photo' : 'Add Photo'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotoModalOpen(true)}
                        className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Camera</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAvatarUrl(undefined)}
                        className="px-2.5 py-1.5 rounded-lg text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                      >
                        Use Initials
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      {SAMPLE_AVATARS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => setAvatarUrl(item.url)}
                          title={item.label}
                          className={`w-6 h-6 rounded-full overflow-hidden border-2 ${
                            avatarUrl === item.url
                              ? 'border-rose-500'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={item.url}
                            alt={item.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                      {AVATAR_COLOR_OPTIONS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setAvatarUrl(undefined);
                            setAvatarColor(c);
                          }}
                          className={`w-5 h-5 rounded-full bg-gradient-to-br ${c} ${
                            !avatarUrl && avatarColor === c ? 'ring-2 ring-rose-500 ring-offset-1' : ''
                          }`}
                          aria-label="Pick initials gradient"
                        />
                      ))}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Username (@handle)
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="alex.rivera"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      School Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@centralhigh.edu"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Student ID (optional)
                    </label>
                    <input
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="CHS-2745"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Grade / Class Year
                    </label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value as GradeLevel)}
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    >
                      <option value="Freshman">Freshman (Class of '29)</option>
                      <option value="Sophomore">Sophomore (Class of '28)</option>
                      <option value="Junior">Junior (Class of '27)</option>
                      <option value="Senior">Senior (Class of '26)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Create a password"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Short Bio
                  </label>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Clubs, sports, or favorite hallway spot"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Create Student Account</span>
                </button>
              </form>
            )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-slate-600 dark:text-sky-200/75 py-2">
        <span className="font-brand font-bold text-[11px] tracking-[0.12em]">KONNECT</span> High School Social Network · <span className="font-semibold text-zinc-800 dark:text-white">Created by TERI</span>
      </footer>

      {photoModalOpen && (
        <ProfilePhotoModal
          title={avatarUrl ? 'Change Profile Picture' : 'Add Profile Picture'}
          fullName={fullName || 'Student'}
          username={username || 'student'}
          initialAvatarUrl={avatarUrl}
          initialAvatarColor={avatarColor}
          onSave={({ avatarUrl: nextUrl, avatarColor: nextColor }) => {
            setAvatarUrl(nextUrl);
            setAvatarColor(nextColor);
            setPhotoModalOpen(false);
          }}
          onClose={() => setPhotoModalOpen(false)}
        />
      )}
    </div>
  );
};
