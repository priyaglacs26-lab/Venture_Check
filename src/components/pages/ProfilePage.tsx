import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  FlaskConical,
  Heart,
  Info,
  KeyRound,
  Lightbulb,
  Lock,
  LogOut,
  Mail,
  MessageSquareQuote,
  MessageSquareText,
  Pencil,
  Plus,
  ShieldAlert,
  Target,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { getValidationJourney } from '../../services/guidance';
import { formatRoleLabel } from '../../services/storage';
import { AvatarPresetId } from '../../types/venture';
import { IllustrationImage } from '../common/IllustrationImage';
import { AVATAR_PRESETS, UserAvatar } from '../common/UserAvatar';

const FOUNDER_PROFILE_ART =
  '/src/assets/images/welcome_founder_illustration_1796801412579.jpg';
const MENTOR_PROFILE_ART =
  '/src/assets/images/mentor_review_collaboration_1796802701964.jpg';

const PRESET_INTERESTS = [
  'Artificial Intelligence',
  'Education Technology',
  'Healthcare Technology',
  'Sustainability',
  'Financial Technology',
  'E-commerce',
  'Social Impact',
  'Software Development',
  'Innovation and Research',
];

function formatDate(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function ProfilePage() {
  const {
    session,
    store,
    founderIdeas,
    mentorSharedIdeas,
    founderStats,
    mentorStats,
    userProfile,
    userJoinDate,
    navigateTo,
    openIdeaDetailsPage,
    openMentorIdeaReview,
    updateProfileDetails,
    updateProfileInterests,
    updateProfileGoals,
    updateNotificationPreferences,
    changeAccountPassword,
    logout,
  } = useVenture();

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatarPreset, setEditAvatarPreset] =
    useState<AvatarPresetId>('indigo_compass');
  const [editCustomAvatar, setEditCustomAvatar] = useState<string | undefined>(undefined);
  const [editBio, setEditBio] = useState('');
  const [editAreaOfInterest, setEditAreaOfInterest] = useState('');
  const [editOrganization, setEditOrganization] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const [customInterestInput, setCustomInterestInput] = useState('');
  const [interestsNotice, setInterestsNotice] = useState<string | null>(null);

  const [goalsDraft, setGoalsDraft] = useState('');
  const [goalsNotice, setGoalsNotice] = useState<string | null>(null);

  // Account settings expandable sections
  const [openSetting, setOpenSetting] = useState<
    'password' | 'notifications' | 'account' | null
  >('notifications');

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [prefsNotice, setPrefsNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setGoalsDraft(userProfile.goals);
  }, [userProfile.goals, session?.id]);

  useEffect(() => {
    setIsEditingProfile(false);
    setEditError(null);
    setProfileNotice(null);
    setInterestsNotice(null);
    setGoalsNotice(null);
    setPasswordError(null);
    setPasswordSuccess(null);
    setPrefsNotice(null);
  }, [session?.id]);

  const isMentor = session?.role === 'entrepreneurship_mentor';
  const isGuest = session?.accountType === 'guest';

  // Scoped recent founder activity
  const founderIdeaMap = useMemo(() => {
    const map = new Map<string, (typeof founderIdeas)[number]>();
    founderIdeas.forEach((idea) => map.set(idea.id, idea));
    return map;
  }, [founderIdeas]);

  const recentFounderIdeas = useMemo(() => {
    return [...founderIdeas]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 3);
  }, [founderIdeas]);

  const recentFounderAssumptions = useMemo(() => {
    return store.assumptions
      .filter((a) => founderIdeaMap.has(a.idea_id || a.ideaId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 3);
  }, [store.assumptions, founderIdeaMap]);

  const recentFounderExperiments = useMemo(() => {
    return store.experiments
      .filter((e) => founderIdeaMap.has(e.idea_id || e.ideaId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 3);
  }, [store.experiments, founderIdeaMap]);

  const latestFounderFeedback = useMemo(() => {
    return store.feedbacks
      .filter((fb) => founderIdeaMap.has(fb.idea_id))
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      .slice(0, 3);
  }, [store.feedbacks, founderIdeaMap]);

  // Scoped recent mentor activity
  const sharedIdeaMap = useMemo(() => {
    const map = new Map<string, (typeof mentorSharedIdeas)[number]>();
    mentorSharedIdeas.forEach((idea) => map.set(idea.id, idea));
    return map;
  }, [mentorSharedIdeas]);

  const recentlyReviewedIdeas = useMemo(() => {
    return mentorSharedIdeas
      .filter((idea) => idea.mentorReviewStatus === 'reviewed')
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 3);
  }, [mentorSharedIdeas]);

  const recentMentorFeedbackActivity = useMemo(() => {
    if (!session) return [];
    return store.feedbacks
      .filter((fb) => fb.mentor_id === session.id && sharedIdeaMap.has(fb.idea_id))
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      .slice(0, 4);
  }, [store.feedbacks, session, sharedIdeaMap]);

  // Profile-based real recommendations
  const founderRecommendations = useMemo(() => {
    if (isMentor) return [];
    if (founderIdeas.length === 0) {
      return [
        {
          id: 'rec-first-idea',
          title: 'Capture your first startup idea on Idea Canvas',
          detail:
            'Define who you are building for, the core problem, and your proposed solution to unlock tailored validation guidance.',
          actionLabel: 'Open Idea Canvas',
          onAction: () => navigateTo('idea-canvas'),
        },
      ];
    }

    return founderIdeas.slice(0, 3).map((idea) => {
      const ideaAssumptions = store.assumptions.filter(
        (a) => (a.idea_id || a.ideaId) === idea.id,
      );
      const ideaQuestions = store.interviewQuestions.filter(
        (q) => (q.idea_id || q.ideaId) === idea.id,
      );
      const ideaExperiments = store.experiments.filter(
        (e) => (e.idea_id || e.ideaId) === idea.id,
      );
      const ideaFeedbacks = store.feedbacks.filter((f) => f.idea_id === idea.id);

      const journey = getValidationJourney({
        idea,
        assumptions: ideaAssumptions,
        interviewQuestions: ideaQuestions,
        experiments: ideaExperiments,
        feedbacks: ideaFeedbacks,
      });

      return {
        id: `rec-${idea.id}`,
        title: `${idea.title}: ${journey.recommendedNextStep.title}`,
        detail: `${journey.completedCount} of ${journey.totalStages} validation stages completed. ${journey.recommendedNextStep.whyUseful}`,
        actionLabel: journey.recommendedNextStep.actionLabel,
        onAction: () => navigateTo(journey.recommendedNextStep.targetRoute, idea.id),
      };
    });
  }, [
    isMentor,
    founderIdeas,
    store.assumptions,
    store.interviewQuestions,
    store.experiments,
    store.feedbacks,
    navigateTo,
  ]);

  const mentorRecommendations = useMemo(() => {
    if (!isMentor || !session) return [];
    const pending = mentorSharedIdeas.filter(
      (idea) => idea.mentorReviewStatus !== 'reviewed',
    );
    const needsFeedback = mentorSharedIdeas.filter(
      (idea) =>
        !store.feedbacks.some(
          (fb) => fb.idea_id === idea.id && fb.mentor_id === session.id,
        ),
    );
    const combined = [...pending];
    needsFeedback.forEach((item) => {
      if (!combined.some((c) => c.id === item.id)) {
        combined.push(item);
      }
    });
    return combined.slice(0, 3);
  }, [isMentor, session, mentorSharedIdeas, store.feedbacks]);

  if (!session) return null;

  const roleLabel = formatRoleLabel(session.role);
  const accountTypeLabel = isGuest ? 'Guest Access' : 'Registered Account';

  const openEditor = () => {
    setEditName(session.name);
    setEditAvatarPreset(userProfile.avatarPreset);
    setEditCustomAvatar(userProfile.customAvatarDataUrl);
    setEditBio(userProfile.bio);
    setEditAreaOfInterest(userProfile.areaOfInterest);
    setEditOrganization(userProfile.organization);
    setEditError(null);
    setProfileNotice(null);
    setIsEditingProfile(true);
  };

  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Please upload a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setEditError('Profile image must be 1.5 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditCustomAvatar(reader.result);
        setEditError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    const result = updateProfileDetails({
      name: editName,
      avatarPreset: editAvatarPreset,
      customAvatarDataUrl: editCustomAvatar,
      bio: editBio,
      areaOfInterest: editAreaOfInterest,
      organization: editOrganization,
    });
    if (!result.ok) {
      setEditError(result.error ?? 'Could not save profile changes.');
      return;
    }
    setIsEditingProfile(false);
    setProfileNotice('Your profile details have been updated.');
  };

  const toggleInterest = (interest: string) => {
    const exists = userProfile.interests.some(
      (item) => item.toLowerCase() === interest.toLowerCase(),
    );
    const next = exists
      ? userProfile.interests.filter(
          (item) => item.toLowerCase() !== interest.toLowerCase(),
        )
      : [...userProfile.interests, interest];
    updateProfileInterests(next);
    setInterestsNotice(
      exists ? `Removed "${interest}" from your interests.` : `Added "${interest}" to your interests.`,
    );
  };

  const handleAddCustomInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInterestInput.trim();
    if (!trimmed) return;
    const alreadyExists = userProfile.interests.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!alreadyExists) {
      updateProfileInterests([...userProfile.interests, trimmed]);
      setInterestsNotice(`Added "${trimmed}" to your interests.`);
    }
    setCustomInterestInput('');
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileGoals(goalsDraft);
    setGoalsNotice(
      goalsDraft.trim()
        ? 'Your personal goals have been saved.'
        : 'Your personal goals note was cleared.',
    );
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    const result = changeAccountPassword({
      currentPassword,
      newPassword,
      confirmPassword: confirmNewPassword,
    });

    if (!result.ok) {
      setPasswordError(result.error ?? 'Could not update password.');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordSuccess('Password updated in your local account record.');
  };

  const toggleNotificationPref = (
    key: 'ideaUpdates' | 'mentorFeedbackAlerts' | 'validationReminders',
  ) => {
    updateNotificationPreferences({
      ...userProfile.notificationPrefs,
      [key]: !userProfile.notificationPrefs[key],
    });
    setPrefsNotice('Notification preferences updated.');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* 1. Profile Overview Hero */}
      <section
        aria-labelledby="profile-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_12px_-3px_rgba(30,27,75,0.06)] sm:p-8"
      >
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_240px]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="inline-flex items-center gap-1.5 rounded-lg py-1 text-xs font-semibold text-[#4338CA] hover:text-[#3730A3]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMentor ? 'Back to Mentor Dashboard' : 'Back to Dashboard'}</span>
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start">
              <UserAvatar
                name={session.name}
                preset={userProfile.avatarPreset}
                customAvatarDataUrl={userProfile.customAvatarDataUrl}
                size="lg"
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B688A]">
                  <span className="font-semibold text-[#4338CA]">{roleLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${
                      isGuest ? 'text-[#B45309]' : 'text-[#047857]'
                    }`}
                  >
                    {accountTypeLabel}
                  </span>
                  {userJoinDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#8480A3]" aria-hidden="true" />
                        Joined {formatDate(userJoinDate)}
                      </span>
                    </>
                  )}
                </div>

                <h1
                  id="profile-heading"
                  className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
                >
                  {session.name}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#524E73]">
                  <span className="inline-flex items-center gap-1.5 break-all">
                    <Mail className="h-4 w-4 shrink-0 text-[#8480A3]" aria-hidden="true" />
                    <span>{session.email || 'Temporary guest session'}</span>
                  </span>

                  {userProfile.organization && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 shrink-0 text-[#8480A3]" aria-hidden="true" />
                      <span>{userProfile.organization}</span>
                    </span>
                  )}

                  {userProfile.areaOfInterest && (
                    <span className="inline-flex items-center gap-1.5">
                      <Compass className="h-4 w-4 shrink-0 text-[#8480A3]" aria-hidden="true" />
                      <span>{userProfile.areaOfInterest}</span>
                    </span>
                  )}
                </div>

                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#524E73]">
                  {userProfile.bio ||
                    (isMentor
                      ? 'Add a short mentor bio, mentoring focus area, and organization so your workspace reflects your expertise.'
                      : 'Add a short founder bio, startup focus area, and college or organization to personalize your validation workspace.')}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={openEditor}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.28)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    <span>Edit Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#F4C7BF] bg-white px-4 text-sm font-semibold text-[#D9483B] transition-colors hover:bg-[#FFF5F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="hidden lg:block overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
            <IllustrationImage
              src={isMentor ? MENTOR_PROFILE_ART : FOUNDER_PROFILE_ART}
              alt={
                isMentor
                  ? 'Entrepreneurship mentor reviewing founder validation progress'
                  : 'Student founder organizing startup validation notes'
              }
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<UserCheck className="h-10 w-10 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>

        {profileNotice && (
          <div
            role="status"
            className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-sm text-[#166534]"
          >
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
              {profileNotice}
            </span>
            <button
              type="button"
              onClick={() => setProfileNotice(null)}
              aria-label="Dismiss profile notification"
              className="rounded-lg p-1 text-[#166534] hover:bg-[#DCFCE7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>

      {/* 2. Edit Profile Drawer/Card */}
      {isEditingProfile && (
        <section
          aria-labelledby="edit-profile-heading"
          className="rounded-2xl border border-[#C7D2FE] bg-white p-6 shadow-[0_6px_24px_-6px_rgba(30,27,75,0.08)] sm:p-8"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#ECEAF4] pb-4">
            <div>
              <h2
                id="edit-profile-heading"
                className="font-display text-xl font-bold text-[#1E1B4B]"
              >
                Edit Profile
              </h2>
              <p className="mt-0.5 text-sm text-[#524E73]">
                Update your personal details and avatar. Your account role ({roleLabel}) cannot be
                changed here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsEditingProfile(false)}
              aria-label="Close profile editor"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSaveProfile} noValidate className="mt-6 space-y-6">
            {editError && (
              <div
                role="alert"
                className="rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-4 py-2.5 text-sm text-[#9A3429]"
              >
                {editError}
              </div>
            )}

            {/* Avatar Customization & Upload */}
            <div className="space-y-3">
              <span className="block text-sm font-semibold text-[#1E1B4B]">
                Profile Picture &amp; Avatar Style
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <UserAvatar
                  name={editName || session.name}
                  preset={editAvatarPreset}
                  customAvatarDataUrl={editCustomAvatar}
                  size="lg"
                />

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="sr-only"
                      id="profile-avatar-upload"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] whitespace-nowrap"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload Photo</span>
                    </button>

                    {editCustomAvatar && (
                      <button
                        type="button"
                        onClick={() => setEditCustomAvatar(undefined)}
                        className="inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-[#D9483B] hover:bg-[#FFF1EE] whitespace-nowrap"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Use Icon Avatar</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#6B688A]">
                    Upload an image (up to 1.5 MB) or pick one of the customizable avatars below.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-3 lg:grid-cols-6">
                {AVATAR_PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  const isSelected = !editCustomAvatar && editAvatarPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setEditCustomAvatar(undefined);
                        setEditAvatarPreset(preset.id);
                      }}
                      className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-medium transition-all ${
                        isSelected
                          ? 'border-[#4338CA] bg-[#EEF2FF] font-semibold text-[#1E1B4B] ring-2 ring-[#4338CA]/15'
                          : 'border-[#E6E4F0] bg-[#FAF9FD] text-[#524E73] hover:border-[#C7D2FE]'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${preset.bgClass} ${preset.textClass}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-edit-name"
                  className="block text-sm font-semibold text-[#1E1B4B]"
                >
                  Full Name <span className="text-[#E15B4C]">*</span>
                </label>
                <input
                  id="profile-edit-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDCEB] bg-white px-3.5 text-sm text-[#1E1B4B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-edit-role-locked"
                  className="block text-sm font-semibold text-[#1E1B4B]"
                >
                  Account Role (Locked)
                </label>
                <input
                  id="profile-edit-role-locked"
                  type="text"
                  value={roleLabel}
                  disabled
                  readOnly
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#ECEAF4] bg-[#F6F5FB] px-3.5 text-sm text-[#6B688A] cursor-not-allowed"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-edit-interest-area"
                  className="block text-sm font-semibold text-[#1E1B4B]"
                >
                  Area of Interest
                </label>
                <input
                  id="profile-edit-interest-area"
                  type="text"
                  value={editAreaOfInterest}
                  onChange={(e) => setEditAreaOfInterest(e.target.value)}
                  placeholder="e.g., Campus EdTech, Healthcare Access, B2B SaaS"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDCEB] bg-white px-3.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-edit-org"
                  className="block text-sm font-semibold text-[#1E1B4B]"
                >
                  College / Organization{' '}
                  <span className="text-xs font-normal text-[#8480A3]">(Optional)</span>
                </label>
                <input
                  id="profile-edit-org"
                  type="text"
                  value={editOrganization}
                  onChange={(e) => setEditOrganization(e.target.value)}
                  placeholder="e.g., GLA University / Innovation Cell"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFDCEB] bg-white px-3.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="profile-edit-bio"
                  className="block text-sm font-semibold text-[#1E1B4B]"
                >
                  Short Bio
                </label>
                <span className="text-xs text-[#8480A3] tabular-nums">
                  {editBio.length}/280
                </span>
              </div>
              <textarea
                id="profile-edit-bio"
                rows={3}
                maxLength={280}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder={
                  isMentor
                    ? 'Share your mentoring background and the stage of startups you enjoy supporting.'
                    : 'Share what problems excite you and what you hope to build or validate.'
                }
                className="mt-1.5 w-full rounded-xl border border-[#DFDCEB] bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#ECEAF4] pt-4">
              <button
                type="button"
                onClick={() => {
                  setIsEditingProfile(false);
                  setEditError(null);
                }}
                className="inline-flex h-10 items-center rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] hover:bg-[#F6F5FB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white hover:bg-[#3730A3]"
              >
                Save Changes
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 3. My Activity (Personal Activity Dashboard) */}
      <section
        aria-labelledby="my-activity-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)] sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAF4] pb-4">
          <div>
            <h2
              id="my-activity-heading"
              className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
            >
              My Activity
            </h2>
            <p className="mt-0.5 text-sm text-[#524E73]">
              {isMentor
                ? 'Live mentoring activity across shared student startup ideas.'
                : 'Real-time summary of your saved ideas, assumptions, interviews, experiments, and feedback.'}
            </p>
          </div>
        </div>

        {/* Stat Strip */}
        {isMentor ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => navigateTo('shared-ideas')}
              className="flex items-start justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-left transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div>
                <p className="text-xs font-medium text-[#6B688A]">Shared Ideas Reviewed</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                  {mentorStats.reviewedCount}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                <BadgeCheck className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('feedback')}
              className="flex items-start justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-left transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div>
                <p className="text-xs font-medium text-[#6B688A]">Feedback Given</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                  {mentorStats.feedbackProvidedCount}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                <MessageSquareQuote className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('shared-ideas')}
              className="flex items-start justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-left transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div>
                <p className="text-xs font-medium text-[#6B688A]">Shared Ideas Available</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                  {mentorStats.sharedIdeasCount}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                <Lightbulb className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('shared-ideas')}
              className="flex items-start justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-left transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div>
                <p className="text-xs font-medium text-[#6B688A]">Awaiting Review</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                  {mentorStats.pendingReviewCount}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1EE] text-[#E15B4C]">
                <ShieldAlert className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => navigateTo('my-ideas')}
              className="flex items-start justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-left transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div>
                <p className="text-xs font-medium text-[#6B688A]">Total Ideas Created</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                  {founderStats.totalIdeas}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                <Lightbulb className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('assumptions')}
              className="flex items-start justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-left transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div>
                <p className="text-xs font-medium text-[#6B688A]">Assumptions Identified</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                  {founderStats.totalAssumptions}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1EE] text-[#E15B4C]">
                <ShieldAlert className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('interview-plan')}
              className="flex items-start justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-left transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div>
                <p className="text-xs font-medium text-[#6B688A]">Interview Questions</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                  {founderStats.totalInterviewQuestions}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                <MessageSquareText className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('experiments')}
              className="flex items-start justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-left transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div>
                <p className="text-xs font-medium text-[#6B688A]">Experiments Created</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#1E1B4B] tabular-nums">
                  {founderStats.totalExperiments}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                <FlaskConical className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
            </button>
          </div>
        )}

        {/* Recent Activity Feeds */}
        {isMentor ? (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <h3 className="font-display text-sm font-bold text-[#1E1B4B]">
                Recently Reviewed Ideas
              </h3>
              {recentlyReviewedIdeas.length === 0 ? (
                <p className="mt-3 text-xs text-[#6B688A]">
                  No shared ideas have been marked reviewed yet.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {recentlyReviewedIdeas.map((idea) => (
                    <button
                      key={idea.id}
                      type="button"
                      onClick={() => openMentorIdeaReview(idea.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#ECEAF4] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#C7D2FE]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1E1B4B]">
                          {idea.title}
                        </p>
                        <p className="text-xs text-[#6B688A]">
                          By {idea.ownerName} · {idea.feedbackCount} feedback
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#4338CA]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <h3 className="font-display text-sm font-bold text-[#1E1B4B]">
                Recent Feedback Activity
              </h3>
              {recentMentorFeedbackActivity.length === 0 ? (
                <p className="mt-3 text-xs text-[#6B688A]">
                  You have not submitted mentor feedback yet.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {recentMentorFeedbackActivity.map((fb) => {
                    const parent = sharedIdeaMap.get(fb.idea_id);
                    return (
                      <button
                        key={fb.id}
                        type="button"
                        onClick={() => openMentorIdeaReview(fb.idea_id)}
                        className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#ECEAF4] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#C7D2FE]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1E1B4B]">
                            {fb.title}
                          </p>
                          <p className="truncate text-xs text-[#6B688A]">
                            {parent?.title ?? 'Shared Idea'} · {fb.category} ·{' '}
                            {formatDate(fb.created_at)}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#4338CA]" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Recently Created Ideas */}
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <h3 className="font-display text-sm font-bold text-[#1E1B4B]">
                Recently Created Ideas
              </h3>
              {recentFounderIdeas.length === 0 ? (
                <p className="mt-3 text-xs text-[#6B688A]">
                  No startup ideas created yet. Start on Idea Canvas to track ideas here.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {recentFounderIdeas.map((idea) => (
                    <button
                      key={idea.id}
                      type="button"
                      onClick={() => openIdeaDetailsPage(idea.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#ECEAF4] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#C7D2FE]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1E1B4B]">
                          {idea.title}
                        </p>
                        <p className="truncate text-xs text-[#6B688A]">
                          {idea.targetAudience} · {formatDate(idea.createdAt)}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#4338CA]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Recently Added Assumptions */}
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <h3 className="font-display text-sm font-bold text-[#1E1B4B]">
                Recently Added Assumptions
              </h3>
              {recentFounderAssumptions.length === 0 ? (
                <p className="mt-3 text-xs text-[#6B688A]">
                  No assumptions added yet. Visit Assumptions to identify key startup risks.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {recentFounderAssumptions.map((item) => {
                    const parentIdea = founderIdeaMap.get(item.idea_id || item.ideaId);
                    const risk = item.risk || item.riskLevel;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          navigateTo('assumptions', item.idea_id || item.ideaId)
                        }
                        className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#ECEAF4] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#C7D2FE]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#1E1B4B]">
                            {item.text || item.statement}
                          </p>
                          <p className="text-xs text-[#6B688A]">
                            {parentIdea?.title ?? 'Idea'} ·{' '}
                            <span className="capitalize font-semibold">{risk} risk</span>
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#4338CA]" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Experiments */}
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <h3 className="font-display text-sm font-bold text-[#1E1B4B]">
                Recent Experiments
              </h3>
              {recentFounderExperiments.length === 0 ? (
                <p className="mt-3 text-xs text-[#6B688A]">
                  No experiments planned yet. Visit Experiments to test your assumptions.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {recentFounderExperiments.map((exp) => {
                    const parentIdea = founderIdeaMap.get(exp.idea_id || exp.ideaId);
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() =>
                          navigateTo('experiments', exp.idea_id || exp.ideaId)
                        }
                        className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#ECEAF4] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#C7D2FE]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1E1B4B]">
                            {exp.title}
                          </p>
                          <p className="text-xs text-[#6B688A]">
                            {parentIdea?.title ?? 'Idea'} · {exp.status}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#4338CA]" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Latest Mentor Feedback */}
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <h3 className="font-display text-sm font-bold text-[#1E1B4B]">
                Latest Mentor Feedback
              </h3>
              {latestFounderFeedback.length === 0 ? (
                <p className="mt-3 text-xs text-[#6B688A]">
                  No mentor feedback received yet. Share an idea to invite Entrepreneurship Mentor
                  review.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {latestFounderFeedback.map((fb) => {
                    const parentIdea = founderIdeaMap.get(fb.idea_id);
                    return (
                      <button
                        key={fb.id}
                        type="button"
                        onClick={() => openIdeaDetailsPage(fb.idea_id)}
                        className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#ECEAF4] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#C7D2FE]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1E1B4B]">
                            {fb.title}
                          </p>
                          <p className="truncate text-xs text-[#6B688A]">
                            {parentIdea?.title ?? 'Idea'} · {fb.mentorName} ·{' '}
                            {formatDate(fb.created_at)}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#4338CA]" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 4. Personal Interests & Goals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* My Interests */}
        <section
          aria-labelledby="my-interests-heading"
          className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EE] text-[#E15B4C]">
              <Heart className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="my-interests-heading"
                className="font-display text-lg font-bold text-[#1E1B4B]"
              >
                My Interests
              </h2>
              <p className="mt-0.5 text-xs text-[#6B688A]">
                Click topics to select or remove them, or add your own focus area.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {PRESET_INTERESTS.map((interest) => {
              const isSelected = userProfile.interests.some(
                (i) => i.toLowerCase() === interest.toLowerCase(),
              );
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  aria-pressed={isSelected}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border-[#4338CA] bg-[#EEF2FF] font-semibold text-[#3730A3]'
                      : 'border-[#E6E4F0] bg-[#FAF9FD] text-[#524E73] hover:border-[#C7D2FE] hover:text-[#1E1B4B]'
                  }`}
                >
                  <span>{interest}</span>
                  {isSelected && <X className="h-3 w-3 text-[#4338CA]" aria-hidden="true" />}
                </button>
              );
            })}

            {userProfile.interests
              .filter(
                (custom) =>
                  !PRESET_INTERESTS.some(
                    (preset) => preset.toLowerCase() === custom.toLowerCase(),
                  ),
              )
              .map((custom) => (
                <button
                  key={custom}
                  type="button"
                  onClick={() => toggleInterest(custom)}
                  aria-pressed={true}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#4338CA] bg-[#EEF2FF] px-3 text-xs font-semibold text-[#3730A3] whitespace-nowrap"
                >
                  <span>{custom}</span>
                  <X className="h-3 w-3 text-[#4338CA]" aria-hidden="true" />
                </button>
              ))}
          </div>

          <form onSubmit={handleAddCustomInterest} className="mt-4 flex gap-2">
            <label htmlFor="custom-interest-input" className="sr-only">
              Add custom interest
            </label>
            <input
              id="custom-interest-input"
              type="text"
              value={customInterestInput}
              onChange={(e) => setCustomInterestInput(e.target.value)}
              placeholder="Add another interest (e.g., Robotics)"
              className="h-10 flex-1 rounded-xl border border-[#DFDCEB] bg-white px-3 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            />
            <button
              type="submit"
              disabled={!customInterestInput.trim()}
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>

          {interestsNotice && (
            <p className="mt-3 text-xs font-medium text-[#15803D]">{interestsNotice}</p>
          )}
        </section>

        {/* My Goals */}
        <section
          aria-labelledby="my-goals-heading"
          className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
              <Target className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="my-goals-heading"
                className="font-display text-lg font-bold text-[#1E1B4B]"
              >
                My Goals
              </h2>
              <p className="mt-0.5 text-xs text-[#6B688A]">
                {isMentor
                  ? 'Write down your mentoring objectives for this semester or cohort.'
                  : 'Capture what you aim to validate or learn over the next few weeks.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveGoals} className="mt-4 space-y-3">
            <label htmlFor="profile-goals-textarea" className="sr-only">
              Personal startup or mentoring goals
            </label>
            <textarea
              id="profile-goals-textarea"
              rows={5}
              value={goalsDraft}
              onChange={(e) => {
                setGoalsDraft(e.target.value);
                if (goalsNotice) setGoalsNotice(null);
              }}
              placeholder={
                isMentor
                  ? 'Example: Review 3 early-stage student ventures each week and help founders design practical customer discovery tests.'
                  : 'Example: Interview 10 students this week to verify if delivery fees are the main barrier before building our prototype.'
              }
              className="w-full rounded-xl border border-[#DFDCEB] bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              {goalsNotice ? (
                <p className="text-xs font-medium text-[#15803D]">{goalsNotice}</p>
              ) : (
                <span className="text-xs text-[#8480A3]">
                  Saved per account in your browser workspace.
                </span>
              )}
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-4 text-xs font-semibold text-white hover:bg-[#3730A3] whitespace-nowrap"
              >
                Save Goals
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* 5. Profile-Based Recommendations ("Recommended for You") */}
      <section
        aria-labelledby="recommended-for-you-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
      >
        <div className="border-b border-[#ECEAF4] pb-4">
          <h2
            id="recommended-for-you-heading"
            className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
          >
            Recommended for You
          </h2>
          <p className="mt-0.5 text-sm text-[#524E73]">
            {isMentor
              ? 'Shared student ideas currently awaiting mentor review or feedback.'
              : 'Next validation steps derived from your saved ideas and unfinished stages.'}
          </p>
        </div>

        {isMentor ? (
          mentorRecommendations.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm font-medium text-[#312E59]">
                All shared ideas currently have review feedback recorded.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('shared-ideas')}
                className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
              >
                <span>Browse All Shared Ideas</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {mentorRecommendations.map((idea) => (
                <article
                  key={idea.id}
                  className="flex flex-col justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#D95B43]">
                      {idea.mentorReviewStatus === 'reviewed'
                        ? 'Awaiting Your Feedback'
                        : 'Pending Mentor Review'}
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#1E1B4B]">
                      {idea.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#524E73]">
                      Founder: {idea.ownerName} · {idea.assumptionsCount} assumptions ·{' '}
                      {idea.experimentsCount} experiments
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openMentorIdeaReview(idea.id)}
                    className="mt-4 inline-flex h-9 w-full items-center justify-between rounded-lg border border-[#C7D2FE] bg-white px-3 text-xs font-semibold text-[#3730A3] hover:bg-[#EEF2FF]"
                  >
                    <span>Review Idea</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {founderRecommendations.map((rec) => (
              <article
                key={rec.id}
                className="flex flex-col justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4"
              >
                <div>
                  <h3 className="font-display text-sm font-bold leading-snug text-[#1E1B4B]">
                    {rec.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#524E73]">
                    {rec.detail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={rec.onAction}
                  className="mt-4 inline-flex h-9 w-full items-center justify-between rounded-lg border border-[#C7D2FE] bg-white px-3 text-xs font-semibold text-[#3730A3] hover:bg-[#EEF2FF]"
                >
                  <span>{rec.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 6. Account Settings */}
      <section
        aria-labelledby="account-settings-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAF4] pb-4">
          <div>
            <h2
              id="account-settings-heading"
              className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
            >
              Account Settings
            </h2>
            <p className="mt-0.5 text-sm text-[#524E73]">
              Manage your local account preferences, credentials, and session access.
            </p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-[#ECEAF4]">
          {/* Notification Preferences */}
          <div className="py-3">
            <button
              type="button"
              onClick={() =>
                setOpenSetting((prev) =>
                  prev === 'notifications' ? null : 'notifications',
                )
              }
              aria-expanded={openSetting === 'notifications'}
              className="flex w-full items-center justify-between gap-3 py-2 text-left"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                  <Bell className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-[#1E1B4B]">
                    Notification Preferences
                  </span>
                  <span className="block text-xs text-[#6B688A]">
                    Choose which workspace updates you want highlighted.
                  </span>
                </span>
              </span>
              {openSetting === 'notifications' ? (
                <ChevronUp className="h-4 w-4 text-[#6B688A]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#6B688A]" />
              )}
            </button>

            {openSetting === 'notifications' && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
                {(
                  [
                    {
                      key: 'ideaUpdates',
                      label: 'Idea activity updates',
                      desc: 'Track additions and edits across your startup ideas and experiments.',
                    },
                    {
                      key: 'mentorFeedbackAlerts',
                      label: 'Mentor feedback alerts',
                      desc: 'Highlight when mentors review shared ideas or submit feedback.',
                    },
                    {
                      key: 'validationReminders',
                      label: 'Validation milestone reminders',
                      desc: 'Surface unfinished stages and next recommended validation steps.',
                    },
                  ] as const
                ).map((pref) => (
                  <label
                    key={pref.key}
                    className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-[#ECEAF4] bg-white px-3.5 py-2.5"
                  >
                    <div>
                      <span className="block text-sm font-medium text-[#1E1B4B]">
                        {pref.label}
                      </span>
                      <span className="block text-xs text-[#6B688A]">{pref.desc}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={userProfile.notificationPrefs[pref.key]}
                      onChange={() => toggleNotificationPref(pref.key)}
                      className="mt-1 h-4 w-4 rounded border-[#C9C5DF] text-[#4338CA] focus:ring-[#4338CA]"
                    />
                  </label>
                ))}
                {prefsNotice && (
                  <p className="text-xs font-medium text-[#15803D]">{prefsNotice}</p>
                )}
              </div>
            )}
          </div>

          {/* Change Password */}
          <div className="py-3">
            <button
              type="button"
              onClick={() =>
                setOpenSetting((prev) => (prev === 'password' ? null : 'password'))
              }
              aria-expanded={openSetting === 'password'}
              className="flex w-full items-center justify-between gap-3 py-2 text-left"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1EE] text-[#E15B4C]">
                  <KeyRound className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-[#1E1B4B]">
                    Change Password
                  </span>
                  <span className="block text-xs text-[#6B688A]">
                    {isGuest
                      ? 'Unavailable in Guest Mode — register an account to manage a password.'
                      : 'Update the password used for your local browser account.'}
                  </span>
                </span>
              </span>
              {openSetting === 'password' ? (
                <ChevronUp className="h-4 w-4 text-[#6B688A]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#6B688A]" />
              )}
            </button>

            {openSetting === 'password' && (
              <div className="mt-3 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
                {isGuest ? (
                  <div className="flex items-start gap-2.5 text-xs text-[#7A4414]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-[#5C310C]">
                        Account Credential Settings Unavailable for Guests
                      </p>
                      <p className="mt-1 leading-relaxed">
                        You are signed in with temporary Guest Access. Log out and sign up for a
                        registered account if you want password sign-in and persistent storage.
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4 max-w-md">
                    {passwordError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-3.5 py-2 text-xs font-medium text-[#9A3429]"
                      >
                        {passwordError}
                      </div>
                    )}
                    {passwordSuccess && (
                      <div
                        role="status"
                        className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 text-xs font-medium text-[#166534]"
                      >
                        {passwordSuccess}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="settings-current-password"
                        className="block text-xs font-semibold text-[#1E1B4B]"
                      >
                        Current Password
                      </label>
                      <div className="relative mt-1">
                        <input
                          id="settings-current-password"
                          type={showCurrentPw ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="h-10 w-full rounded-xl border border-[#DFDCEB] bg-white pl-3 pr-9 text-sm text-[#1E1B4B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPw((p) => !p)}
                          aria-label={
                            showCurrentPw ? 'Hide current password' : 'Show current password'
                          }
                          className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6B688A]"
                        >
                          {showCurrentPw ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="settings-new-password"
                          className="block text-xs font-semibold text-[#1E1B4B]"
                        >
                          New Password
                        </label>
                        <div className="relative mt-1">
                          <input
                            id="settings-new-password"
                            type={showNewPw ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Min. 6 characters"
                            className="h-10 w-full rounded-xl border border-[#DFDCEB] bg-white pl-3 pr-9 text-sm text-[#1E1B4B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPw((p) => !p)}
                            aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6B688A]"
                          >
                            {showNewPw ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="settings-confirm-password"
                          className="block text-xs font-semibold text-[#1E1B4B]"
                        >
                          Confirm New Password
                        </label>
                        <input
                          id="settings-confirm-password"
                          type="password"
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="mt-1 h-10 w-full rounded-xl border border-[#DFDCEB] bg-white px-3 text-sm text-[#1E1B4B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                        />
                      </div>
                    </div>

                    <p className="text-[11px] leading-relaxed text-[#6B688A]">
                      Demonstration notice: credentials are stored locally in your browser&apos;s
                      storage and do not connect to a backend authentication server.
                    </p>

                    <button
                      type="submit"
                      className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-4 text-xs font-semibold text-white hover:bg-[#3730A3]"
                    >
                      Update Password
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Account Information */}
          <div className="py-3">
            <button
              type="button"
              onClick={() =>
                setOpenSetting((prev) => (prev === 'account' ? null : 'account'))
              }
              aria-expanded={openSetting === 'account'}
              className="flex w-full items-center justify-between gap-3 py-2 text-left"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F0FA] text-[#3730A3]">
                  <Info className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-[#1E1B4B]">
                    Account Information
                  </span>
                  <span className="block text-xs text-[#6B688A]">
                    View role permissions, storage isolation, and account metadata.
                  </span>
                </span>
              </span>
              {openSetting === 'account' ? (
                <ChevronUp className="h-4 w-4 text-[#6B688A]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#6B688A]" />
              )}
            </button>

            {openSetting === 'account' && (
              <dl className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[#6B688A]">Account Email</dt>
                  <dd className="mt-0.5 font-semibold text-[#1E1B4B] break-all">
                    {session.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B688A]">Assigned Role</dt>
                  <dd className="mt-0.5 font-semibold text-[#4338CA]">{roleLabel}</dd>
                </div>
                <div>
                  <dt className="text-[#6B688A]">Account Type</dt>
                  <dd className="mt-0.5 font-semibold text-[#1E1B4B]">{accountTypeLabel}</dd>
                </div>
                <div>
                  <dt className="text-[#6B688A]">Workspace Storage Scope</dt>
                  <dd className="mt-0.5 font-medium text-[#312E59]">
                    {isGuest
                      ? 'Temporary sessionStorage (isolated from registered users)'
                      : `Per-user browser localStorage (${session.id})`}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          {/* Logout Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-sm font-semibold text-[#1E1B4B]">Sign Out of VentureCheck</p>
              <p className="text-xs text-[#6B688A]">
                {isGuest
                  ? 'Ending a guest session clears temporary guest data and returns to the welcome screen.'
                  : 'Your saved ideas, profile preferences, and validation records remain saved for your next login.'}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D9483B] px-4 text-sm font-semibold text-white hover:bg-[#C03A2E] whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
