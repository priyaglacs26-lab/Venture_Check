import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  Lightbulb,
  Lock,
  LogIn,
  ShieldAlert,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  FIELD_LIMITS,
  LoginFieldKey,
  SignupFieldKey,
} from '../../services/validation';
import { UserRole } from '../../types/venture';
import { VentureLogoMark } from '../layout/Sidebar';
import { IllustrationImage } from '../common/IllustrationImage';

type AuthMode = 'welcome' | 'signup' | 'login' | 'guest';

const WELCOME_ILLUSTRATION_SRC =
  '/src/assets/images/welcome_founder_illustration_1796801412579.jpg';
const MENTOR_ILLUSTRATION_SRC =
  '/src/assets/images/mentor_review_collaboration_1796802701964.jpg';

export function DemoSessionGate() {
  const {
    initialAuthMode,
    authNotice,
    clearAuthNotice,
    registerAccount,
    loginAccount,
    continueAsGuest,
  } = useVenture();

  const [mode, setMode] = useState<AuthMode>(initialAuthMode);
  const [selectedRole, setSelectedRole] = useState<UserRole>('student_founder');

  // Sign Up state
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);

  // Log In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Shared feedback state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [signupErrors, setSignupErrors] = useState<Partial<Record<SignupFieldKey, string>>>({});
  const [loginErrors, setLoginErrors] = useState<Partial<Record<LoginFieldKey, string>>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialAuthMode);
  }, [initialAuthMode]);

  const switchMode = (nextMode: AuthMode) => {
    setErrorMessage(null);
    setSignupErrors({});
    setLoginErrors({});
    setSuccessMessage(null);
    setIsSubmitting(false);
    setMode(nextMode);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);
    setSignupErrors({});
    setSuccessMessage(null);
    setIsSubmitting(true);

    const result = registerAccount({
      name: signupName,
      email: signupEmail,
      password: signupPassword,
      confirmPassword: signupConfirmPassword,
      role: selectedRole,
    });

    if (!result.ok) {
      setSignupErrors(result.errors ?? {});
      setErrorMessage(
        result.errors?.form ??
          result.error ??
          'Please fix the highlighted fields before creating your account.',
      );
      setIsSubmitting(false);
      return;
    }

    setSuccessMessage('Account created. Redirecting to your workspace...');
    setIsSubmitting(false);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);
    setLoginErrors({});
    setSuccessMessage(null);
    setIsSubmitting(true);

    const result = loginAccount({
      email: loginEmail,
      password: loginPassword,
      role: selectedRole,
    });

    if (!result.ok) {
      setLoginErrors(result.errors ?? {});
      setErrorMessage(result.errors?.form ?? result.error ?? 'Invalid login credentials.');
      setIsSubmitting(false);
      return;
    }

    setSuccessMessage('Signed in successfully. Redirecting to your workspace...');
    setIsSubmitting(false);
  };

  const handleGuestContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);
    continueAsGuest(selectedRole);
  };

  const renderRoleSelector = (idPrefix: string, roleError?: string) => (
    <fieldset>
      <legend className="block text-sm font-medium text-[#1E1B4B]">Select Your Role</legend>
      <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          id={`${idPrefix}-role-founder`}
          onClick={() => {
            setSelectedRole('student_founder');
            setErrorMessage(null);
            setSignupErrors((prev) => ({ ...prev, role: undefined, form: undefined }));
            setLoginErrors((prev) => ({ ...prev, role: undefined, form: undefined }));
          }}
          aria-pressed={selectedRole === 'student_founder'}
          className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] ${
            roleError
              ? 'border-[#D9483B] bg-[#FFF5F2] text-[#1E1B4B]'
              : selectedRole === 'student_founder'
                ? 'border-[#4338CA] bg-[#EEF2FF] text-[#1E1B4B]'
                : 'border-[#E6E4F0] bg-white text-[#312E59] hover:bg-[#F6F5FB]'
          }`}
        >
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              selectedRole === 'student_founder'
                ? 'bg-[#4338CA] text-white'
                : 'bg-[#F2F0FA] text-[#524E73]'
            }`}
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-[#1E1B4B]">Student Founder</span>
            <span className="mt-0.5 block text-xs leading-snug text-[#524E73]">
              Organize ideas, test assumptions, and track experiments.
            </span>
          </div>
        </button>

        <button
          type="button"
          id={`${idPrefix}-role-mentor`}
          onClick={() => {
            setSelectedRole('entrepreneurship_mentor');
            setErrorMessage(null);
            setSignupErrors((prev) => ({ ...prev, role: undefined, form: undefined }));
            setLoginErrors((prev) => ({ ...prev, role: undefined, form: undefined }));
          }}
          aria-pressed={selectedRole === 'entrepreneurship_mentor'}
          className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] ${
            roleError
              ? 'border-[#D9483B] bg-[#FFF5F2] text-[#1E1B4B]'
              : selectedRole === 'entrepreneurship_mentor'
                ? 'border-[#4338CA] bg-[#EEF2FF] text-[#1E1B4B]'
                : 'border-[#E6E4F0] bg-white text-[#312E59] hover:bg-[#F6F5FB]'
          }`}
        >
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              selectedRole === 'entrepreneurship_mentor'
                ? 'bg-[#4338CA] text-white'
                : 'bg-[#F2F0FA] text-[#524E73]'
            }`}
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-[#1E1B4B]">
              Entrepreneurship Mentor
            </span>
            <span className="mt-0.5 block text-xs leading-snug text-[#524E73]">
              Review shared founder ideas and submit constructive feedback.
            </span>
          </div>
        </button>
      </div>
      {roleError && (
        <p className="mt-1.5 text-xs font-medium text-[#D9483B]">{roleError}</p>
      )}
    </fieldset>
  );

  return (
    <div className="min-h-screen bg-[#F6F5FB] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Minimal Brand Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-6">
          <button
            type="button"
            onClick={() => switchMode('welcome')}
            className="inline-flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] rounded-xl"
          >
            <VentureLogoMark />
            <div>
              <span className="block font-display text-xl font-bold tracking-tight text-[#1E1B4B]">
                VentureCheck
              </span>
              <span className="block text-xs text-[#6B688A]">Startup Idea Validator</span>
            </div>
          </button>

          <nav aria-label="Authentication navigation" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => switchMode('welcome')}
              className={`h-9 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'welcome'
                  ? 'bg-[#EEF2FF] font-semibold text-[#3730A3]'
                  : 'text-[#524E73] hover:bg-white hover:text-[#1E1B4B]'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`h-9 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'login'
                  ? 'bg-[#EEF2FF] font-semibold text-[#3730A3]'
                  : 'text-[#524E73] hover:bg-white hover:text-[#1E1B4B]'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`h-9 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'signup'
                  ? 'bg-[#4338CA] font-semibold text-white'
                  : 'border border-[#D8D4EC] bg-white text-[#3730A3] hover:bg-[#EEF2FF]'
              }`}
            >
              Sign Up
            </button>
          </nav>
        </header>

        {/* Unauthenticated Redirect Notice */}
        {authNotice && (
          <div
            role="status"
            className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-4 py-3 text-sm text-[#9A3429]"
          >
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D9483B]" aria-hidden="true" />
              <span>{authNotice}</span>
            </div>
            <button
              type="button"
              onClick={clearAuthNotice}
              aria-label="Dismiss notice"
              className="rounded-lg p-1 text-[#9A3429] hover:bg-[#FFE8E2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {mode === 'welcome' ? (
          <main className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Left: Main Value Prop & Primary Auth Actions */}
            <section className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_6px_24px_-6px_rgba(30,27,75,0.06)] sm:p-8 lg:p-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4338CA]">
                VentureCheck · Startup Validation Workspace
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E1B4B] sm:text-4xl [text-wrap:balance]">
                Turn your startup idea into a validated opportunity.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#524E73]">
                VentureCheck helps founders organize startup ideas, identify risky assumptions,
                plan customer interviews, run experiments, and receive constructive mentor feedback.
              </p>

              {/* Two User Roles */}
              <div className="mt-8">
                <h2 className="text-sm font-semibold text-[#1E1B4B]">
                  Choose how you participate on VentureCheck
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRole('student_founder')}
                    aria-pressed={selectedRole === 'student_founder'}
                    className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] ${
                      selectedRole === 'student_founder'
                        ? 'border-[#4338CA] bg-[#EEF2FF]/70'
                        : 'border-[#E6E4F0] bg-[#FAF9FD] hover:border-[#C7D2FE]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#4338CA] text-white">
                        <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <span className="font-display text-base font-bold text-[#1E1B4B]">
                        Student Founder
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#524E73]">
                      Structure your Idea Canvas, prioritize risky assumptions, prepare interview
                      questions, run experiments, and optionally share ideas for review.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole('entrepreneurship_mentor')}
                    aria-pressed={selectedRole === 'entrepreneurship_mentor'}
                    className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] ${
                      selectedRole === 'entrepreneurship_mentor'
                        ? 'border-[#4338CA] bg-[#EEF2FF]/70'
                        : 'border-[#E6E4F0] bg-[#FAF9FD] hover:border-[#C7D2FE]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F97362] text-white">
                        <UserCheck className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <span className="font-display text-base font-bold text-[#1E1B4B]">
                        Entrepreneurship Mentor
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#524E73]">
                      Review startup ideas shared by founders, inspect their evidence across
                      assumptions and experiments, and submit actionable guidance.
                    </p>
                  </button>
                </div>
              </div>

              {/* Three Main Options: Sign Up, Log In, Continue as Guest */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.32)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Up</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8D4EC] bg-white px-5 text-sm font-semibold text-[#1E1B4B] transition-colors hover:border-[#A5B4FC] hover:bg-[#EEF2FF] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                >
                  <LogIn className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />
                  <span>Log In</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('guest')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-transparent bg-[#F2F0FA] px-5 text-sm font-semibold text-[#3730A3] transition-colors hover:bg-[#E7E4F6] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Continue as Guest</span>
                </button>
              </div>

              <p className="mt-6 border-t border-[#ECEAF4] pt-4 text-xs leading-relaxed text-[#6B688A]">
                Note: Accounts and sessions in this workspace are stored locally in your browser for
                demonstration purposes rather than on a remote authentication server.
              </p>
            </section>

            {/* Right: Visual Previews of Founder & Mentor Collaboration */}
            <aside className="space-y-5">
              <div className="overflow-hidden rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_12px_-3px_rgba(30,27,75,0.06)]">
                <div className="overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
                  <IllustrationImage
                    src={WELCOME_ILLUSTRATION_SRC}
                    alt="Student founder brainstorming and structuring a startup idea"
                    className="aspect-[4/3] w-full object-cover"
                    fallbackIcon={<Lightbulb className="h-10 w-10 text-[#4338CA]" />}
                    fallbackBgClassName="bg-[#EEF2FF]"
                  />
                </div>
                <div className="mt-4">
                  <h2 className="font-display text-base font-bold text-[#1E1B4B]">
                    Structured Idea Validation
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#524E73]">
                    Move systematically from Idea Canvas to risk assumptions, customer discovery
                    interviews, and real-world experiments.
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_12px_-3px_rgba(30,27,75,0.06)]">
                <div className="flex items-center gap-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
                    <IllustrationImage
                      src={MENTOR_ILLUSTRATION_SRC}
                      alt="Entrepreneurship mentor reviewing startup validation progress"
                      className="h-full w-full object-cover"
                      fallbackIcon={<UserCheck className="h-7 w-7 text-[#4338CA]" />}
                      fallbackBgClassName="bg-[#EEF2FF]"
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-sm font-bold text-[#1E1B4B]">
                      Role-Separated Access
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#524E73]">
                      Founders keep ideas private until explicitly shared. Mentors only see ideas
                      shared for review.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </main>
        ) : (
          <main className="mx-auto max-w-xl">
            <div className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_6px_24px_-6px_rgba(30,27,75,0.08)] sm:p-8">
              <button
                type="button"
                onClick={() => switchMode('welcome')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#524E73] hover:text-[#1E1B4B]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Welcome</span>
              </button>

              {/* SIGN UP VIEW */}
              {mode === 'signup' && (
                <form onSubmit={handleSignupSubmit} noValidate className="mt-5 space-y-5">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E1B4B]">
                      Create your VentureCheck account
                    </h1>
                    <p className="mt-1.5 text-sm text-[#524E73]">
                      Register as a Student Founder or Entrepreneurship Mentor to save your work.
                    </p>
                  </div>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-3.5 py-2.5 text-sm text-[#9A3429]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D9483B]" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {successMessage && (
                    <div
                      role="status"
                      className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2.5 text-sm text-[#065F46]"
                    >
                      {successMessage}
                    </div>
                  )}

                  {renderRoleSelector('signup', signupErrors.role)}

                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-sm font-medium text-[#1E1B4B]"
                    >
                      Full Name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.AUTH_NAME_MAX}
                      value={signupName}
                      onChange={(e) => {
                        setSignupName(e.target.value);
                        if (signupErrors.name) {
                          setSignupErrors((prev) => ({ ...prev, name: undefined }));
                        }
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder={
                        selectedRole === 'student_founder' ? 'Priya Sharma' : 'Dr. Arjun Mehta'
                      }
                      aria-invalid={Boolean(signupErrors.name)}
                      aria-describedby={signupErrors.name ? 'signup-name-error' : undefined}
                      className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                        signupErrors.name
                          ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                          : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                      }`}
                    />
                    {signupErrors.name && (
                      <p id="signup-name-error" className="mt-1.5 text-xs font-medium text-[#D9483B]">
                        {signupErrors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-sm font-medium text-[#1E1B4B]"
                    >
                      Email Address
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      required
                      maxLength={FIELD_LIMITS.AUTH_EMAIL_MAX}
                      value={signupEmail}
                      onChange={(e) => {
                        setSignupEmail(e.target.value);
                        if (signupErrors.email) {
                          setSignupErrors((prev) => ({ ...prev, email: undefined }));
                        }
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="you@university.edu"
                      aria-invalid={Boolean(signupErrors.email)}
                      aria-describedby={signupErrors.email ? 'signup-email-error' : undefined}
                      className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                        signupErrors.email
                          ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                          : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                      }`}
                    />
                    {signupErrors.email && (
                      <p id="signup-email-error" className="mt-1.5 text-xs font-medium text-[#D9483B]">
                        {signupErrors.email}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="signup-password"
                        className="block text-sm font-medium text-[#1E1B4B]"
                      >
                        Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="signup-password"
                          type={showSignupPassword ? 'text' : 'password'}
                          required
                          minLength={FIELD_LIMITS.AUTH_PASSWORD_MIN}
                          maxLength={FIELD_LIMITS.AUTH_PASSWORD_MAX}
                          value={signupPassword}
                          onChange={(e) => {
                            setSignupPassword(e.target.value);
                            if (signupErrors.password) {
                              setSignupErrors((prev) => ({ ...prev, password: undefined }));
                            }
                            if (errorMessage) setErrorMessage(null);
                          }}
                          placeholder="At least 6 characters"
                          aria-invalid={Boolean(signupErrors.password)}
                          aria-describedby={
                            signupErrors.password ? 'signup-password-error' : undefined
                          }
                          className={`h-10 w-full rounded-xl border bg-white pl-3 pr-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                            signupErrors.password
                              ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                              : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPassword((prev) => !prev)}
                          aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                          className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6B688A] hover:text-[#1E1B4B]"
                        >
                          {showSignupPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {signupErrors.password && (
                        <p
                          id="signup-password-error"
                          className="mt-1.5 text-xs font-medium text-[#D9483B]"
                        >
                          {signupErrors.password}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="signup-confirm-password"
                        className="block text-sm font-medium text-[#1E1B4B]"
                      >
                        Confirm Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="signup-confirm-password"
                          type={showSignupConfirmPassword ? 'text' : 'password'}
                          required
                          maxLength={FIELD_LIMITS.AUTH_PASSWORD_MAX}
                          value={signupConfirmPassword}
                          onChange={(e) => {
                            setSignupConfirmPassword(e.target.value);
                            if (signupErrors.confirmPassword) {
                              setSignupErrors((prev) => ({
                                ...prev,
                                confirmPassword: undefined,
                              }));
                            }
                            if (errorMessage) setErrorMessage(null);
                          }}
                          placeholder="Re-enter password"
                          aria-invalid={Boolean(signupErrors.confirmPassword)}
                          aria-describedby={
                            signupErrors.confirmPassword
                              ? 'signup-confirm-password-error'
                              : undefined
                          }
                          className={`h-10 w-full rounded-xl border bg-white pl-3 pr-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                            signupErrors.confirmPassword
                              ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                              : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupConfirmPassword((prev) => !prev)}
                          aria-label={
                            showSignupConfirmPassword
                              ? 'Hide confirm password'
                              : 'Show confirm password'
                          }
                          className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6B688A] hover:text-[#1E1B4B]"
                        >
                          {showSignupConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {signupErrors.confirmPassword && (
                        <p
                          id="signup-confirm-password-error"
                          className="mt-1.5 text-xs font-medium text-[#D9483B]"
                        >
                          {signupErrors.confirmPassword}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white transition-all hover:bg-[#3730A3] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
                  >
                    <span>Create Account & Enter Dashboard</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEAF4] pt-4 text-xs text-[#524E73]">
                    <span>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-semibold text-[#4338CA] hover:underline"
                      >
                        Log In
                      </button>
                    </span>
                    <button
                      type="button"
                      onClick={() => switchMode('guest')}
                      className="font-semibold text-[#524E73] hover:text-[#1E1B4B] hover:underline"
                    >
                      Continue as Guest
                    </button>
                  </div>
                </form>
              )}

              {/* LOG IN VIEW */}
              {mode === 'login' && (
                <form onSubmit={handleLoginSubmit} noValidate className="mt-5 space-y-5">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E1B4B]">
                      Log in to VentureCheck
                    </h1>
                    <p className="mt-1.5 text-sm text-[#524E73]">
                      Sign in with your registered email, password, and account role.
                    </p>
                  </div>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-3.5 py-2.5 text-sm text-[#9A3429]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D9483B]" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {successMessage && (
                    <div
                      role="status"
                      className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2.5 text-sm text-[#065F46]"
                    >
                      {successMessage}
                    </div>
                  )}

                  {renderRoleSelector('login', loginErrors.role)}

                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-sm font-medium text-[#1E1B4B]"
                    >
                      Email Address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      maxLength={FIELD_LIMITS.AUTH_EMAIL_MAX}
                      value={loginEmail}
                      onChange={(e) => {
                        setLoginEmail(e.target.value);
                        if (loginErrors.email) {
                          setLoginErrors((prev) => ({ ...prev, email: undefined }));
                        }
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="you@university.edu"
                      aria-invalid={Boolean(loginErrors.email)}
                      aria-describedby={loginErrors.email ? 'login-email-error' : undefined}
                      className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                        loginErrors.email
                          ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                          : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                      }`}
                    />
                    {loginErrors.email && (
                      <p id="login-email-error" className="mt-1.5 text-xs font-medium text-[#D9483B]">
                        {loginErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-[#1E1B4B]"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        maxLength={FIELD_LIMITS.AUTH_PASSWORD_MAX}
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          if (loginErrors.password) {
                            setLoginErrors((prev) => ({ ...prev, password: undefined }));
                          }
                          if (errorMessage) setErrorMessage(null);
                        }}
                        placeholder="Enter your password"
                        aria-invalid={Boolean(loginErrors.password)}
                        aria-describedby={
                          loginErrors.password ? 'login-password-error' : undefined
                        }
                        className={`h-10 w-full rounded-xl border bg-white pl-3 pr-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                          loginErrors.password
                            ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                            : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6B688A] hover:text-[#1E1B4B]"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {loginErrors.password && (
                      <p
                        id="login-password-error"
                        className="mt-1.5 text-xs font-medium text-[#D9483B]"
                      >
                        {loginErrors.password}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white transition-all hover:bg-[#3730A3] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
                  >
                    <span>Log In</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEAF4] pt-4 text-xs text-[#524E73]">
                    <span>
                      New to VentureCheck?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-semibold text-[#4338CA] hover:underline"
                      >
                        Create an Account
                      </button>
                    </span>
                    <button
                      type="button"
                      onClick={() => switchMode('guest')}
                      className="font-semibold text-[#524E73] hover:text-[#1E1B4B] hover:underline"
                    >
                      Continue as Guest
                    </button>
                  </div>
                </form>
              )}

              {/* CONTINUE AS GUEST VIEW */}
              {mode === 'guest' && (
                <form onSubmit={handleGuestContinue} className="mt-5 space-y-5">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E1B4B]">
                      Continue as Guest
                    </h1>
                    <p className="mt-1.5 text-sm text-[#524E73]">
                      Explore VentureCheck immediately as a Student Founder or Entrepreneurship
                      Mentor without registering an account.
                    </p>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-[#F3D7B6] bg-[#FFF8F0] p-4 text-sm text-[#7A4414]">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
                    <div className="space-y-1">
                      <p className="font-semibold text-[#5C310C]">
                        Temporary Guest Workspace Notice
                      </p>
                      <p className="text-xs leading-relaxed text-[#7A4414]">
                        Guest access uses temporary session storage isolated from registered users.
                        Data you create as a guest may not be permanently saved after logging out or
                        closing your browser session, and registered accounts&apos; private ideas are
                        never accessible here.
                      </p>
                    </div>
                  </div>

                  {renderRoleSelector('guest')}

                  <button
                    type="submit"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
                  >
                    <span>
                      Enter{' '}
                      {selectedRole === 'student_founder'
                        ? 'Student Founder'
                        : 'Entrepreneurship Mentor'}{' '}
                      Guest Dashboard
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEAF4] pt-4 text-xs text-[#524E73]">
                    <span>
                      Want to save your progress permanently?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-semibold text-[#4338CA] hover:underline"
                      >
                        Sign Up
                      </button>
                    </span>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-[#524E73] hover:text-[#1E1B4B] hover:underline"
                    >
                      Log In
                    </button>
                  </div>
                </form>
              )}

              <p className="mt-5 border-t border-[#ECEAF4] pt-4 text-[11px] leading-relaxed text-[#8480A3]">
                Browser-only demonstration authentication: user accounts and passwords are stored in
                local browser storage and are not sent to an external server.
              </p>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
