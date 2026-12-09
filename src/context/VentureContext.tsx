import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateFounderStats,
  calculateMentorStats,
  changeRegisteredUserPasswordRecord,
  clearGuestStore,
  createAssumptionRecord,
  createDefaultUserProfile,
  createExperimentRecord,
  createGuestSession,
  createIdeaRecord,
  createInterviewQuestionRecord,
  createMentorFeedbackRecord,
  createSupportRequestRecord,
  DEFAULT_FOUNDER_SESSION,
  DEFAULT_MENTOR_SESSION,
  deleteAssumptionRecord,
  deleteExperimentRecord,
  deleteIdeaAndRelatedRecords,
  deleteInterviewQuestionRecord,
  deleteMentorFeedbackRecord,
  generateId,
  getFounderIdeasWithCounts,
  getSharedIdeasForMentor,
  getSupportRequestsForUser,
  GUEST_PROFILE_STORE_KEY,
  GUEST_STORE_KEY,
  isRouteAllowedForRole,
  loadSession,
  loadStoreForAccountTypeWithStatus,
  loadUserProfile,
  loginUserRecord,
  MENTOR_NAVIGATION_ITEMS,
  NAVIGATION_ITEMS,
  parseRouteFromUrl,
  PROFILE_STORE_KEY,
  registerUserRecord,
  reorderInterviewQuestionRecord,
  routeToPath,
  saveSession,
  saveStoreForAccountTypeWithStatus,
  saveUserProfile,
  SESSION_KEY,
  STORE_KEY,
  StorageSaveResult,
  toggleIdeaSharingRecord,
  toggleInterviewQuestionStatusRecord,
  updateAssumptionRecord,
  updateExperimentRecord,
  updateExperimentStatusRecord,
  updateIdeaRecord,
  updateInterviewQuestionRecord,
  updateMentorFeedbackRecord,
  updateRegisteredUserNameRecord,
} from '../services/storage';
import {
  ActivityNotification,
  AppRouteId,
  AssumptionFormInput,
  AssumptionRiskLevel,
  AvatarPresetId,
  DashboardStats,
  ExperimentFormInput,
  ExperimentStatus,
  ExperimentUpdateInput,
  IdeaFormInput,
  IdeaWithCounts,
  InterviewQuestionCategory,
  InterviewQuestionFormInput,
  InterviewQuestionStatus,
  MentorDashboardStats,
  MentorFeedbackCategory,
  MentorFeedbackFormInput,
  ProfileNotificationPreferences,
  StartupIdea,
  SupportRequest,
  SupportRequestFormInput,
  UserProfileData,
  UserRole,
  UserSession,
  VentureCheckStore,
} from '../types/venture';

import {
  AssumptionFieldKey,
  ExperimentFieldKey,
  IdeaFieldKey,
  InterviewFieldKey,
  LoginFieldKey,
  MentorFeedbackFieldKey,
  SignupFieldKey,
  SupportFieldKey,
  validateAssumption,
  validateExperiment,
  validateIdea,
  validateInterview,
  validateMentorFeedback,
  validateSupportRequest,
} from '../services/validation';

export type ActionResult<K extends string = string> =
  | { ok: true; warning?: string }
  | {
      ok: false;
      error: string;
      errors?: Partial<Record<K, string>>;
      warning?: string;
    };

export interface WorkspaceNotice {
  type: 'success' | 'error';
  message: string;
}

interface VentureContextValue {
  store: VentureCheckStore;
  session: UserSession | null;
  activeRoute: AppRouteId;
  selectedIdeaId: string | null;
  founderIdeas: IdeaWithCounts[];
  mentorSharedIdeas: IdeaWithCounts[];
  founderStats: DashboardStats;
  mentorStats: MentorDashboardStats;
  supportRequests: SupportRequest[];
  unreadNotificationsCount: number;
  // Modal states
  isCreateModalOpen: boolean;
  editingIdea: StartupIdea | null;
  viewingIdeaId: string | null;
  deletingIdea: StartupIdea | null;
  // Idea Canvas form state
  isCanvasFormOpen: boolean;
  canvasEditingIdea: StartupIdea | null;
  authNotice: string | null;
  accessNotice: string | null;
  workspaceNotice: WorkspaceNotice | null;
  initialAuthMode: 'welcome' | 'login' | 'signup' | 'guest';
  // Actions
  clearAuthNotice: () => void;
  clearAccessNotice: () => void;
  clearWorkspaceNotice: () => void;
  registerAccount: (input: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
  }) => { ok: boolean; error?: string; errors?: Partial<Record<SignupFieldKey, string>> };
  loginAccount: (input: {
    email: string;
    password: string;
    role: UserRole;
  }) => { ok: boolean; error?: string; errors?: Partial<Record<LoginFieldKey, string>> };
  continueAsGuest: (role: UserRole) => void;
  navigateTo: (route: AppRouteId, ideaId?: string) => void;
  selectIdea: (ideaId: string | null) => void;
  openCreateIdeaModal: () => void;
  closeCreateIdeaModal: () => void;
  openCreateIdeaOnCanvas: () => void;
  openEditIdeaOnCanvas: (idea: StartupIdea) => void;
  closeCanvasForm: () => void;
  openEditIdeaModal: (idea: StartupIdea) => void;
  closeEditIdeaModal: () => void;
  openViewIdeaModal: (ideaId: string) => void;
  openIdeaDetailsPage: (ideaId: string) => void;
  openMentorIdeaReview: (ideaId: string) => void;
  closeViewIdeaModal: () => void;
  openDeleteConfirmModal: (idea: StartupIdea) => void;
  closeDeleteConfirmModal: () => void;
  createIdea: (input: IdeaFormInput) => ActionResult<IdeaFieldKey>;
  updateIdea: (ideaId: string, input: IdeaFormInput) => ActionResult<IdeaFieldKey>;
  toggleIdeaSharing: (ideaId: string) => void;
  deleteIdea: (ideaId: string) => void;
  createAssumption: (input: AssumptionFormInput) => ActionResult<AssumptionFieldKey>;
  updateAssumption: (
    assumptionId: string,
    input: { text: string; risk: AssumptionRiskLevel },
  ) => ActionResult<AssumptionFieldKey>;
  deleteAssumption: (assumptionId: string) => void;
  createInterviewQuestion: (
    input: InterviewQuestionFormInput,
  ) => ActionResult<InterviewFieldKey>;
  updateInterviewQuestion: (
    questionId: string,
    input: {
      question: string;
      category: InterviewQuestionCategory;
      sequence: number;
    },
  ) => ActionResult<InterviewFieldKey>;
  toggleInterviewQuestionStatus: (
    questionId: string,
    nextStatus?: InterviewQuestionStatus,
  ) => void;
  reorderInterviewQuestion: (questionId: string, direction: 'up' | 'down') => void;
  deleteInterviewQuestion: (questionId: string) => void;
  createExperiment: (input: ExperimentFormInput) => ActionResult<ExperimentFieldKey>;
  updateExperiment: (
    experimentId: string,
    input: ExperimentUpdateInput,
  ) => ActionResult<ExperimentFieldKey>;
  updateExperimentStatus: (experimentId: string, status: ExperimentStatus) => void;
  deleteExperiment: (experimentId: string) => void;
  createMentorFeedback: (
    input: MentorFeedbackFormInput,
  ) => ActionResult<MentorFeedbackFieldKey>;
  updateMentorFeedback: (
    feedbackId: string,
    input: {
      title: string;
      category: MentorFeedbackCategory;
      message: string;
    },
  ) => ActionResult<MentorFeedbackFieldKey>;
  deleteMentorFeedback: (feedbackId: string) => void;
  toggleIdeaReviewStatus: (ideaId: string) => void;
  submitSupportRequest: (
    input: SupportRequestFormInput,
  ) => ActionResult<SupportFieldKey> & { request?: SupportRequest };
  markAllNotificationsRead: () => void;
  userProfile: UserProfileData;
  userJoinDate: string | null;
  updateProfileDetails: (input: {
    name: string;
    avatarPreset: AvatarPresetId;
    customAvatarDataUrl?: string;
    bio: string;
    areaOfInterest: string;
    organization: string;
  }) => { ok: boolean; error?: string };
  updateProfileInterests: (interests: string[]) => void;
  updateProfileGoals: (goals: string) => void;
  updateNotificationPreferences: (prefs: ProfileNotificationPreferences) => void;
  changeAccountPassword: (input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => { ok: boolean; error?: string };
  switchDemoRole: (role: UserRole) => void;
  signInDemoUser: (name: string, role: UserRole) => void;
  logout: () => void;
}

const VentureContext = createContext<VentureContextValue | undefined>(undefined);

function getInitialNavigationState(initialSession: UserSession | null): {
  activeRoute: AppRouteId;
  selectedIdeaId: string | null;
  authNotice: string | null;
  accessNotice: string | null;
  initialAuthMode: 'welcome' | 'login' | 'signup' | 'guest';
} {
  if (typeof window === 'undefined') {
    return {
      activeRoute: 'dashboard',
      selectedIdeaId: null,
      authNotice: null,
      accessNotice: null,
      initialAuthMode: 'welcome',
    };
  }

  const parsed = parseRouteFromUrl(window.location.pathname, window.location.search);

  if (!initialSession) {
    if (parsed.route !== 'auth') {
      window.history.replaceState(null, '', '/');
      return {
        activeRoute: 'dashboard',
        selectedIdeaId: null,
        authNotice: 'Please sign in, register, or continue as a guest to access that page.',
        accessNotice: null,
        initialAuthMode: 'login',
      };
    }
    return {
      activeRoute: 'dashboard',
      selectedIdeaId: null,
      authNotice: null,
      accessNotice: null,
      initialAuthMode: parsed.authMode ?? 'welcome',
    };
  }

  if (parsed.route === 'auth') {
    window.history.replaceState(null, '', '/dashboard');
    return {
      activeRoute: 'dashboard',
      selectedIdeaId: null,
      authNotice: null,
      accessNotice: null,
      initialAuthMode: 'welcome',
    };
  }

  if (!isRouteAllowedForRole(parsed.route, initialSession.role)) {
    window.history.replaceState(null, '', '/dashboard');
    return {
      activeRoute: 'dashboard',
      selectedIdeaId: null,
      authNotice: null,
      accessNotice:
        initialSession.role === 'entrepreneurship_mentor'
          ? 'Founder-only pages are restricted for Entrepreneurship Mentors.'
          : 'Mentor-only pages are restricted for Student Founders.',
      initialAuthMode: 'welcome',
    };
  }

  return {
    activeRoute: parsed.route,
    selectedIdeaId: parsed.ideaId ?? null,
    authNotice: null,
    accessNotice: null,
    initialAuthMode: 'welcome',
  };
}

export function VentureProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<UserSession | null>(() => loadSession());
  const initialStoreLoad = useMemo(
    () => loadStoreForAccountTypeWithStatus(session?.accountType ?? 'registered'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [store, setStore] = useState<VentureCheckStore>(() => initialStoreLoad.store);
  const storeRef = useRef<VentureCheckStore>(store);
  const sessionRef = useRef<UserSession | null>(session);
  storeRef.current = store;
  sessionRef.current = session;

  const [userProfile, setUserProfile] = useState<UserProfileData>(() =>
    session
      ? loadUserProfile(session.id, session.accountType, session.role)
      : createDefaultUserProfile(''),
  );
  const initialNav = useMemo(() => getInitialNavigationState(session), []);
  const [activeRoute, setActiveRoute] = useState<AppRouteId>(initialNav.activeRoute);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(
    initialNav.selectedIdeaId,
  );
  const [authNotice, setAuthNotice] = useState<string | null>(initialNav.authNotice);
  const [accessNotice, setAccessNotice] = useState<string | null>(initialNav.accessNotice);
  const [workspaceNotice, setWorkspaceNotice] = useState<WorkspaceNotice | null>(() =>
    initialStoreLoad.error
      ? { type: 'error', message: initialStoreLoad.error }
      : null,
  );
  const [initialAuthMode] = useState<'welcome' | 'login' | 'signup' | 'guest'>(
    initialNav.initialAuthMode,
  );

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState<StartupIdea | null>(null);
  const [viewingIdeaId, setViewingIdeaId] = useState<string | null>(null);
  const [deletingIdea, setDeletingIdea] = useState<StartupIdea | null>(null);
  const [isCanvasFormOpen, setIsCanvasFormOpen] = useState(false);
  const [canvasEditingIdea, setCanvasEditingIdea] = useState<StartupIdea | null>(null);

  const updateStore = useCallback(
    (updater: (prev: VentureCheckStore) => VentureCheckStore): StorageSaveResult => {
      const accountType = sessionRef.current?.accountType ?? 'registered';
      const next = updater(storeRef.current);
      if (next === storeRef.current) {
        return { ok: true };
      }
      const saveResult = saveStoreForAccountTypeWithStatus(next, accountType);
      if (!saveResult.ok) {
        setWorkspaceNotice({ type: 'error', message: saveResult.error });
        return saveResult;
      }
      storeRef.current = next;
      setStore(next);
      return { ok: true };
    },
    [],
  );

  const updateSession = useCallback((nextSession: UserSession | null) => {
    saveSession(nextSession);
    sessionRef.current = nextSession;
    setSession(nextSession);
    if (nextSession) {
      setUserProfile(
        loadUserProfile(nextSession.id, nextSession.accountType, nextSession.role),
      );
    } else {
      setUserProfile(createDefaultUserProfile(''));
    }
  }, []);

  const syncUrl = useCallback(
    (route: AppRouteId | 'auth', ideaId?: string | null, replace = false) => {
      if (typeof window === 'undefined') return;
      const targetPath = routeToPath(route, ideaId);
      const currentPath = `${window.location.pathname}${window.location.search}`;
      if (currentPath === targetPath) return;
      if (replace) {
        window.history.replaceState(null, '', targetPath);
      } else {
        window.history.pushState(null, '', targetPath);
      }
    },
    [],
  );

  useEffect(() => {
    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === STORE_KEY && session?.accountType !== 'guest') {
        const res = loadStoreForAccountTypeWithStatus('registered');
        storeRef.current = res.store;
        setStore(res.store);
        if (res.error) {
          setWorkspaceNotice({ type: 'error', message: res.error });
        }
      } else if (event.key === GUEST_STORE_KEY && session?.accountType === 'guest') {
        const res = loadStoreForAccountTypeWithStatus('guest');
        storeRef.current = res.store;
        setStore(res.store);
        if (res.error) {
          setWorkspaceNotice({ type: 'error', message: res.error });
        }
      } else if (
        event.key === PROFILE_STORE_KEY &&
        session &&
        session.accountType !== 'guest'
      ) {
        setUserProfile(loadUserProfile(session.id, 'registered', session.role));
      } else if (
        event.key === GUEST_PROFILE_STORE_KEY &&
        session?.accountType === 'guest'
      ) {
        setUserProfile(loadUserProfile(session.id, 'guest', session.role));
      } else if (event.key === SESSION_KEY) {
        const nextSession = loadSession();
        const prevSessionId = sessionRef.current?.id;
        sessionRef.current = nextSession;
        setSession(nextSession);
        const res = loadStoreForAccountTypeWithStatus(
          nextSession?.accountType ?? 'registered',
        );
        storeRef.current = res.store;
        setStore(res.store);
        if (nextSession?.id !== prevSessionId) {
          setSelectedIdeaId(null);
          setViewingIdeaId(null);
          setEditingIdea(null);
          setDeletingIdea(null);
          setIsCreateModalOpen(false);
          setIsCanvasFormOpen(false);
          setCanvasEditingIdea(null);
        }
        if (res.error) {
          setWorkspaceNotice({ type: 'error', message: res.error });
        }
        setUserProfile(
          nextSession
            ? loadUserProfile(nextSession.id, nextSession.accountType, nextSession.role)
            : createDefaultUserProfile(''),
        );
      }
    };

    const handlePopState = () => {
      const parsed = parseRouteFromUrl(window.location.pathname, window.location.search);
      if (!session) {
        if (parsed.route !== 'auth') {
          window.history.replaceState(null, '', '/');
          setAuthNotice(
            'Please sign in, register, or continue as a guest to access that page.',
          );
        }
        return;
      }

      if (parsed.route === 'auth') {
        setActiveRoute('dashboard');
        window.history.replaceState(null, '', '/dashboard');
        return;
      }

      if (!isRouteAllowedForRole(parsed.route, session.role)) {
        setActiveRoute('dashboard');
        window.history.replaceState(null, '', '/dashboard');
        setAccessNotice(
          session.role === 'entrepreneurship_mentor'
            ? 'Founder-only pages are restricted for Entrepreneurship Mentors.'
            : 'Mentor-only pages are restricted for Student Founders.',
        );
        return;
      }

      setActiveRoute(parsed.route);
      if (parsed.ideaId) {
        setSelectedIdeaId(parsed.ideaId);
      }
    };

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [session]);

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);
  const clearAccessNotice = useCallback(() => setAccessNotice(null), []);
  const clearWorkspaceNotice = useCallback(() => setWorkspaceNotice(null), []);

  const resetTransientWorkspaceState = useCallback(() => {
    setSelectedIdeaId(null);
    setIsCreateModalOpen(false);
    setIsCanvasFormOpen(false);
    setCanvasEditingIdea(null);
    setViewingIdeaId(null);
    setEditingIdea(null);
    setDeletingIdea(null);
    setWorkspaceNotice(null);
  }, []);

  const navigateTo = useCallback(
    (route: AppRouteId, ideaId?: string) => {
      if (!session) {
        setAuthNotice('Please sign in or continue as a guest to access that page.');
        syncUrl('auth', null, true);
        return;
      }

      if (!isRouteAllowedForRole(route, session.role)) {
        setAccessNotice(
          session.role === 'entrepreneurship_mentor'
            ? 'Founder-only pages are restricted for Entrepreneurship Mentors.'
            : 'Mentor-only pages are restricted for Student Founders.',
        );
        setActiveRoute('dashboard');
        syncUrl('dashboard', null, true);
        return;
      }

      const resolvedIdeaId = ideaId !== undefined ? ideaId : selectedIdeaId;
      setAccessNotice(null);
      setWorkspaceNotice(null);
      setActiveRoute((prev) => {
        if (prev !== route && typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
        return route;
      });
      if (ideaId !== undefined) {
        setSelectedIdeaId(ideaId);
      }
      syncUrl(route, resolvedIdeaId);
    },
    [session, selectedIdeaId, syncUrl],
  );

  const selectIdea = useCallback((ideaId: string | null) => {
    setSelectedIdeaId(ideaId);
  }, []);

  const openCreateIdeaModal = useCallback(() => {
    setEditingIdea(null);
    setIsCreateModalOpen(true);
  }, []);

  const closeCreateIdeaModal = useCallback(() => {
    setIsCreateModalOpen(false);
  }, []);

  const openCreateIdeaOnCanvas = useCallback(() => {
    if (!session || session.role !== 'student_founder') return;
    setCanvasEditingIdea(null);
    setIsCanvasFormOpen(true);
    setActiveRoute('idea-canvas');
    syncUrl('idea-canvas');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [session, syncUrl]);

  const openEditIdeaOnCanvas = useCallback(
    (idea: StartupIdea) => {
      if (
        !session ||
        session.role !== 'student_founder' ||
        (idea.ownerId || idea.owner_id) !== session.id
      ) {
        return;
      }
      setCanvasEditingIdea(idea);
      setIsCanvasFormOpen(true);
      setActiveRoute('idea-canvas');
      syncUrl('idea-canvas', idea.id);
      setViewingIdeaId(null);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [session, syncUrl],
  );

  const closeCanvasForm = useCallback(() => {
    setIsCanvasFormOpen(false);
    setCanvasEditingIdea(null);
  }, []);

  const openEditIdeaModal = useCallback(
    (idea: StartupIdea) => {
      if (
        !session ||
        session.role !== 'student_founder' ||
        (idea.ownerId || idea.owner_id) !== session.id
      ) {
        return;
      }
      setIsCreateModalOpen(false);
      setViewingIdeaId(null);
      setEditingIdea(idea);
    },
    [session],
  );

  const closeEditIdeaModal = useCallback(() => {
    setEditingIdea(null);
  }, []);

  const openMentorIdeaReview = useCallback(
    (ideaId: string) => {
      if (!session || session.role !== 'entrepreneurship_mentor') return;
      const target = storeRef.current.ideas.find(
        (idea) =>
          idea.id === ideaId &&
          Boolean(idea.shared_with_mentors || idea.sharedWithMentor),
      );
      if (!target) return;
      setSelectedIdeaId(ideaId);
      setViewingIdeaId(null);
      setActiveRoute('mentor-review');
      syncUrl('mentor-review', ideaId);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [session, syncUrl],
  );

  const openIdeaDetailsPage = useCallback(
    (ideaId: string) => {
      if (!session || session.role !== 'student_founder') return;
      const target = storeRef.current.ideas.find(
        (idea) => idea.id === ideaId && (idea.ownerId || idea.owner_id) === session.id,
      );
      if (!target) return;
      setSelectedIdeaId(ideaId);
      setViewingIdeaId(null);
      setActiveRoute('idea-details');
      syncUrl('idea-details', ideaId);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [session, syncUrl],
  );

  const openViewIdeaModal = useCallback(
    (ideaId: string) => {
      if (!session) return;
      if (session.role === 'entrepreneurship_mentor') {
        openMentorIdeaReview(ideaId);
        return;
      }
      const owned = storeRef.current.ideas.find(
        (item) => item.id === ideaId && (item.ownerId || item.owner_id) === session.id,
      );
      if (!owned) {
        setWorkspaceNotice({
          type: 'error',
          message: 'You can only view startup ideas belonging to your own account.',
        });
        return;
      }
      setViewingIdeaId(ideaId);
      setSelectedIdeaId(ideaId);
    },
    [session, openMentorIdeaReview],
  );

  const closeViewIdeaModal = useCallback(() => {
    setViewingIdeaId(null);
  }, []);

  const openDeleteConfirmModal = useCallback(
    (idea: StartupIdea) => {
      if (
        !session ||
        session.role !== 'student_founder' ||
        (idea.ownerId || idea.owner_id) !== session.id
      ) {
        return;
      }
      setDeletingIdea(idea);
    },
    [session],
  );

  const closeDeleteConfirmModal = useCallback(() => {
    setDeletingIdea(null);
  }, []);

  const createIdea = useCallback(
    (input: IdeaFormInput): ActionResult<IdeaFieldKey> => {
      const validation = validateIdea(input, {
        session,
        existingIdeas: storeRef.current.ideas,
      });
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }
      if (!session) {
        return {
          ok: false,
          error: 'You must be signed in as a Student Founder to create a startup idea.',
          errors: { form: 'You must be signed in as a Student Founder to create a startup idea.' },
        };
      }

      const saveRes = updateStore((prev) =>
        createIdeaRecord(prev, session, validation.data),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      setIsCreateModalOpen(false);
      setIsCanvasFormOpen(false);
      setCanvasEditingIdea(null);
      setWorkspaceNotice({
        type: 'success',
        message: `Saved startup idea "${validation.data.title}".`,
      });
      return { ok: true };
    },
    [session, updateStore],
  );

  const updateIdea = useCallback(
    (ideaId: string, input: IdeaFormInput): ActionResult<IdeaFieldKey> => {
      const validation = validateIdea(input, {
        session,
        existingIdeas: storeRef.current.ideas,
        editingIdeaId: ideaId,
      });
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }
      if (!session) {
        return {
          ok: false,
          error: 'You must be signed in as a Student Founder to update a startup idea.',
          errors: { form: 'You must be signed in as a Student Founder to update a startup idea.' },
        };
      }

      const saveRes = updateStore((prev) =>
        updateIdeaRecord(prev, ideaId, validation.data, session),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      setEditingIdea(null);
      setIsCanvasFormOpen(false);
      setCanvasEditingIdea(null);
      setWorkspaceNotice({
        type: 'success',
        message: `Updated startup idea "${validation.data.title}".`,
      });
      return { ok: true };
    },
    [session, updateStore],
  );

  const toggleIdeaSharing = useCallback(
    (ideaId: string) => {
      if (!session || session.role !== 'student_founder') return;
      const target = storeRef.current.ideas.find(
        (item) =>
          item.id === ideaId && (item.ownerId || item.owner_id) === session.id,
      );
      if (!target) {
        setWorkspaceNotice({
          type: 'error',
          message: 'You can only update sharing settings for your own startup ideas.',
        });
        return;
      }
      const nextShared = !(target.shared_with_mentors || target.sharedWithMentor);
      const saveRes = updateStore((prev) =>
        toggleIdeaSharingRecord(prev, session.id, ideaId, session),
      );
      if (!saveRes.ok) return;
      setWorkspaceNotice({
        type: 'success',
        message: nextShared
          ? `Shared "${target.title}" with Entrepreneurship Mentors.`
          : `Stopped sharing "${target.title}" with Entrepreneurship Mentors.`,
      });
    },
    [session, updateStore],
  );

  const deleteIdea = useCallback(
    (ideaId: string) => {
      if (!session || session.role !== 'student_founder') return;
      const target = storeRef.current.ideas.find(
        (item) =>
          item.id === ideaId && (item.ownerId || item.owner_id) === session.id,
      );
      if (!target) {
        setDeletingIdea(null);
        setWorkspaceNotice({
          type: 'error',
          message: 'You can only delete startup ideas belonging to your own account.',
        });
        return;
      }
      const saveRes = updateStore((prev) =>
        deleteIdeaAndRelatedRecords(prev, ideaId, session),
      );
      setDeletingIdea(null);
      if (!saveRes.ok) return;
      setViewingIdeaId((prev) => (prev === ideaId ? null : prev));
      setSelectedIdeaId((prev) => (prev === ideaId ? null : prev));
      setEditingIdea((prev) => (prev?.id === ideaId ? null : prev));
      if (activeRoute === 'idea-details' && selectedIdeaId === ideaId) {
        setActiveRoute('my-ideas');
      }
      if (canvasEditingIdea?.id === ideaId) {
        setIsCanvasFormOpen(false);
        setCanvasEditingIdea(null);
      }
      setWorkspaceNotice({
        type: 'success',
        message: `Deleted "${target.title}" and its linked validation records.`,
      });
    },
    [session, activeRoute, selectedIdeaId, canvasEditingIdea?.id, updateStore],
  );

  const createAssumption = useCallback(
    (input: AssumptionFormInput): ActionResult<AssumptionFieldKey> => {
      const validation = validateAssumption(input, {
        session,
        ideas: storeRef.current.ideas,
        existingAssumptions: storeRef.current.assumptions,
      });
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }

      const saveRes = updateStore((prev) =>
        createAssumptionRecord(prev, validation.data, session ?? undefined),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      return { ok: true };
    },
    [session, updateStore],
  );

  const updateAssumption = useCallback(
    (
      assumptionId: string,
      input: { text: string; risk: AssumptionRiskLevel },
    ): ActionResult<AssumptionFieldKey> => {
      const existing = storeRef.current.assumptions.find((a) => a.id === assumptionId);
      if (!existing) {
        return {
          ok: false,
          error: 'The selected assumption could not be found.',
          errors: { form: 'The selected assumption could not be found.' },
        };
      }
      const parentIdeaId = existing.idea_id || existing.ideaId;
      const validation = validateAssumption(
        { ideaId: parentIdeaId, text: input.text, risk: input.risk },
        {
          session,
          ideas: storeRef.current.ideas,
          existingAssumptions: storeRef.current.assumptions,
          editingAssumptionId: assumptionId,
        },
      );
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }

      const saveRes = updateStore((prev) =>
        updateAssumptionRecord(
          prev,
          assumptionId,
          { text: validation.data.text, risk: validation.data.risk },
          session ?? undefined,
        ),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      return { ok: true };
    },
    [session, updateStore],
  );

  const deleteAssumption = useCallback(
    (assumptionId: string) => {
      if (!session || session.role !== 'student_founder') return;
      updateStore((prev) => deleteAssumptionRecord(prev, assumptionId, session));
    },
    [session, updateStore],
  );

  const createInterviewQuestion = useCallback(
    (input: InterviewQuestionFormInput): ActionResult<InterviewFieldKey> => {
      const validation = validateInterview(input, {
        session,
        ideas: storeRef.current.ideas,
        existingQuestions: storeRef.current.interviewQuestions,
      });
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
          warning: validation.warning,
        };
      }

      const saveRes = updateStore((prev) =>
        createInterviewQuestionRecord(prev, validation.data, session ?? undefined),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      return { ok: true, warning: validation.warning };
    },
    [session, updateStore],
  );

  const updateInterviewQuestion = useCallback(
    (
      questionId: string,
      input: {
        question: string;
        category: InterviewQuestionCategory;
        sequence: number;
      },
    ): ActionResult<InterviewFieldKey> => {
      const existing = storeRef.current.interviewQuestions.find((q) => q.id === questionId);
      if (!existing) {
        return {
          ok: false,
          error: 'The selected interview question could not be found.',
          errors: { form: 'The selected interview question could not be found.' },
        };
      }
      const parentIdeaId = existing.idea_id || existing.ideaId;
      const validation = validateInterview(
        {
          ideaId: parentIdeaId,
          question: input.question,
          category: input.category,
          sequence: input.sequence,
        },
        {
          session,
          ideas: storeRef.current.ideas,
          existingQuestions: storeRef.current.interviewQuestions,
          editingQuestionId: questionId,
        },
      );
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
          warning: validation.warning,
        };
      }

      const saveRes = updateStore((prev) =>
        updateInterviewQuestionRecord(
          prev,
          questionId,
          {
            question: validation.data.question,
            category: validation.data.category,
            sequence: validation.data.sequence,
          },
          session ?? undefined,
        ),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      return { ok: true, warning: validation.warning };
    },
    [session, updateStore],
  );

  const toggleInterviewQuestionStatus = useCallback(
    (questionId: string, nextStatus?: InterviewQuestionStatus) => {
      if (!session || session.role !== 'student_founder') return;
      updateStore((prev) =>
        toggleInterviewQuestionStatusRecord(prev, questionId, nextStatus, session),
      );
    },
    [session, updateStore],
  );

  const reorderInterviewQuestion = useCallback(
    (questionId: string, direction: 'up' | 'down') => {
      if (!session || session.role !== 'student_founder') return;
      updateStore((prev) =>
        reorderInterviewQuestionRecord(prev, questionId, direction, session),
      );
    },
    [session, updateStore],
  );

  const deleteInterviewQuestion = useCallback(
    (questionId: string) => {
      if (!session || session.role !== 'student_founder') return;
      updateStore((prev) => deleteInterviewQuestionRecord(prev, questionId, session));
    },
    [session, updateStore],
  );

  const createExperiment = useCallback(
    (input: ExperimentFormInput): ActionResult<ExperimentFieldKey> => {
      const validation = validateExperiment(input, {
        session,
        ideas: storeRef.current.ideas,
        assumptions: storeRef.current.assumptions,
      });
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }

      const saveRes = updateStore((prev) =>
        createExperimentRecord(prev, validation.data, session ?? undefined),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      return { ok: true };
    },
    [session, updateStore],
  );

  const updateExperiment = useCallback(
    (
      experimentId: string,
      input: ExperimentUpdateInput,
    ): ActionResult<ExperimentFieldKey> => {
      const existing = storeRef.current.experiments.find((e) => e.id === experimentId);
      if (!existing) {
        return {
          ok: false,
          error: 'The selected experiment could not be found.',
          errors: { form: 'The selected experiment could not be found.' },
        };
      }
      const parentIdeaId = existing.idea_id || existing.ideaId;
      const validation = validateExperiment(
        {
          ideaId: parentIdeaId,
          title: input.title,
          hypothesis: input.hypothesis,
          method: input.method,
          assumption_id: input.assumption_id,
          result: input.result,
          learnings: input.learnings,
          outcomeAssessment: input.outcomeAssessment,
          status: input.status,
        },
        {
          session,
          ideas: storeRef.current.ideas,
          assumptions: storeRef.current.assumptions,
        },
      );
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }

      const saveRes = updateStore((prev) =>
        updateExperimentRecord(
          prev,
          experimentId,
          {
            title: validation.data.title,
            hypothesis: validation.data.hypothesis,
            method: validation.data.method,
            assumption_id: validation.data.assumption_id,
            result: validation.data.result ?? '',
            learnings: validation.data.learnings,
            outcomeAssessment: validation.data.outcomeAssessment,
            status: validation.data.status ?? input.status,
          },
          session ?? undefined,
        ),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      return { ok: true };
    },
    [session, updateStore],
  );

  const updateExperimentStatus = useCallback(
    (experimentId: string, status: ExperimentStatus) => {
      if (!session || session.role !== 'student_founder') return;
      updateStore((prev) => updateExperimentStatusRecord(prev, experimentId, status, session));
    },
    [session, updateStore],
  );

  const deleteExperiment = useCallback(
    (experimentId: string) => {
      if (!session || session.role !== 'student_founder') return;
      updateStore((prev) => deleteExperimentRecord(prev, experimentId, session));
    },
    [session, updateStore],
  );

  const createMentorFeedback = useCallback(
    (input: MentorFeedbackFormInput): ActionResult<MentorFeedbackFieldKey> => {
      const validation = validateMentorFeedback(input, {
        session,
        ideas: storeRef.current.ideas,
      });
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }
      if (!session) {
        return {
          ok: false,
          error: 'Only Entrepreneurship Mentors can submit feedback.',
          errors: { form: 'Only Entrepreneurship Mentors can submit feedback.' },
        };
      }

      const saveRes = updateStore((prev) =>
        createMentorFeedbackRecord(prev, session, validation.data),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      return { ok: true };
    },
    [session, updateStore],
  );

  const updateMentorFeedback = useCallback(
    (
      feedbackId: string,
      input: {
        title: string;
        category: MentorFeedbackCategory;
        message: string;
      },
    ): ActionResult<MentorFeedbackFieldKey> => {
      const existing = storeRef.current.feedbacks.find((f) => f.id === feedbackId);
      if (!existing || !session || existing.mentor_id !== session.id) {
        return {
          ok: false,
          error: 'You can only edit mentor feedback entries that you created.',
          errors: { form: 'You can only edit mentor feedback entries that you created.' },
        };
      }

      const validation = validateMentorFeedback(
        {
          idea_id: existing.idea_id,
          title: input.title,
          category: input.category,
          message: input.message,
        },
        {
          session,
          ideas: storeRef.current.ideas,
        },
      );
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }

      const saveRes = updateStore((prev) =>
        updateMentorFeedbackRecord(prev, session, feedbackId, {
          title: validation.data.title,
          category: validation.data.category,
          message: validation.data.message,
        }),
      );
      if (!saveRes.ok) {
        return {
          ok: false,
          error: saveRes.error,
          errors: { form: saveRes.error },
        };
      }
      return { ok: true };
    },
    [session, updateStore],
  );

  const deleteMentorFeedback = useCallback(
    (feedbackId: string) => {
      if (!session || session.role !== 'entrepreneurship_mentor') return;
      updateStore((prev) => deleteMentorFeedbackRecord(prev, session, feedbackId));
    },
    [session, updateStore],
  );

  const toggleIdeaReviewStatus = useCallback(
    (ideaId: string) => {
      if (!session || session.role !== 'entrepreneurship_mentor') return;
      updateStore((prev) => {
        const target = prev.ideas.find(
          (idea) =>
            idea.id === ideaId &&
            Boolean(idea.shared_with_mentors || idea.sharedWithMentor),
        );
        if (!target) return prev;

        const now = new Date().toISOString();
        const nextStatus: 'pending_review' | 'reviewed' =
          target.mentorReviewStatus === 'reviewed' ? 'pending_review' : 'reviewed';

        const nextIdeas = prev.ideas.map((idea) =>
          idea.id === ideaId
            ? {
                ...idea,
                mentorReviewStatus: nextStatus,
                updatedAt: now,
              }
            : idea,
        );

        const notification: ActivityNotification = {
          id: generateId('notif'),
          message: `Marked "${target.title}" as ${
            nextStatus === 'reviewed' ? 'Reviewed' : 'Pending Review'
          }.`,
          createdAt: now,
          read: false,
          ideaId,
        };

        return {
          ...prev,
          ideas: nextIdeas,
          notifications: [notification, ...prev.notifications].slice(0, 20),
        };
      });
    },
    [updateStore],
  );

  const submitSupportRequest = useCallback(
    (
      input: SupportRequestFormInput,
    ): ActionResult<SupportFieldKey> & { request?: SupportRequest } => {
      const validation = validateSupportRequest(input, { session });
      if (!validation.ok) {
        return {
          ok: false,
          error: validation.message,
          errors: validation.errors,
        };
      }
      if (!session) {
        return {
          ok: false,
          error: 'You must be signed in to submit a support request.',
          errors: { form: 'You must be signed in to submit a support request.' },
        };
      }

      let createdRequest: SupportRequest | undefined;
      const saveRes = updateStore((prev) => {
        const result = createSupportRequestRecord(prev, session, validation.data);
        createdRequest = result.request ?? undefined;
        return result.store;
      });
      if (!saveRes.ok || !createdRequest) {
        return {
          ok: false,
          error: !saveRes.ok ? saveRes.error : 'Could not save support request.',
          errors: {
            form: !saveRes.ok ? saveRes.error : 'Could not save support request.',
          },
        };
      }

      return { ok: true, request: createdRequest };
    },
    [session, updateStore],
  );

  const markAllNotificationsRead = useCallback(() => {
    updateStore((prev) => {
      if (!prev.notifications.some((n) => !n.read)) return prev;
      return {
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      };
    });
  }, [updateStore]);

  const registerAccount = useCallback(
    (input: {
      name: string;
      email: string;
      password: string;
      confirmPassword: string;
      role: UserRole;
    }): { ok: boolean; error?: string; errors?: Partial<Record<SignupFieldKey, string>> } => {
      const loadRes = loadStoreForAccountTypeWithStatus('registered');
      if (loadRes.corrupted) {
        return { ok: false, error: loadRes.error ?? 'Saved storage could not be read.' };
      }

      const result = registerUserRecord(loadRes.store, input);
      if (!result.ok) {
        return { ok: false, error: result.error, errors: result.errors };
      }

      const saveRes = saveStoreForAccountTypeWithStatus(result.store, 'registered');
      if (!saveRes.ok) {
        return { ok: false, error: saveRes.error };
      }

      resetTransientWorkspaceState();
      storeRef.current = result.store;
      setStore(result.store);
      updateSession(result.session);
      setAuthNotice(null);
      setAccessNotice(null);
      setActiveRoute('dashboard');
      syncUrl('dashboard', null, true);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return { ok: true };
    },
    [resetTransientWorkspaceState, updateSession, syncUrl],
  );

  const loginAccount = useCallback(
    (input: {
      email: string;
      password: string;
      role: UserRole;
    }): { ok: boolean; error?: string; errors?: Partial<Record<LoginFieldKey, string>> } => {
      const loadRes = loadStoreForAccountTypeWithStatus('registered');
      if (loadRes.error) {
        return { ok: false, error: loadRes.error };
      }

      const result = loginUserRecord(loadRes.store, input);
      if (!result.ok) {
        return { ok: false, error: result.error, errors: result.errors };
      }

      resetTransientWorkspaceState();
      storeRef.current = loadRes.store;
      setStore(loadRes.store);
      updateSession(result.session);
      setAuthNotice(null);
      setAccessNotice(null);
      setActiveRoute('dashboard');
      syncUrl('dashboard', null, true);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return { ok: true };
    },
    [resetTransientWorkspaceState, updateSession, syncUrl],
  );

  const continueAsGuest = useCallback(
    (role: UserRole) => {
      const guestSession = createGuestSession(role);
      const guestLoad = loadStoreForAccountTypeWithStatus('guest');
      resetTransientWorkspaceState();
      storeRef.current = guestLoad.store;
      setStore(guestLoad.store);
      if (guestLoad.error) {
        setWorkspaceNotice({ type: 'error', message: guestLoad.error });
      }
      updateSession(guestSession);
      setAuthNotice(null);
      setAccessNotice(null);
      setActiveRoute('dashboard');
      syncUrl('dashboard', null, true);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [resetTransientWorkspaceState, updateSession, syncUrl],
  );

  const switchDemoRole = useCallback(
    (role: UserRole) => {
      updateSession(
        role === 'student_founder' ? DEFAULT_FOUNDER_SESSION : DEFAULT_MENTOR_SESSION,
      );
      resetTransientWorkspaceState();
      const loadRes = loadStoreForAccountTypeWithStatus('registered');
      storeRef.current = loadRes.store;
      setStore(loadRes.store);
      if (loadRes.error) {
        setWorkspaceNotice({ type: 'error', message: loadRes.error });
      }
      setActiveRoute('dashboard');
      syncUrl('dashboard', null, true);
    },
    [resetTransientWorkspaceState, updateSession, syncUrl],
  );

  const signInDemoUser = useCallback(
    (name: string, role: UserRole) => {
      const trimmed = name.trim();
      if (role === 'student_founder') {
        updateSession({
          ...DEFAULT_FOUNDER_SESSION,
          name: trimmed || DEFAULT_FOUNDER_SESSION.name,
        });
      } else {
        updateSession({
          ...DEFAULT_MENTOR_SESSION,
          name: trimmed || DEFAULT_MENTOR_SESSION.name,
        });
      }
      const loadRes = loadStoreForAccountTypeWithStatus('registered');
      storeRef.current = loadRes.store;
      setStore(loadRes.store);
      if (loadRes.error) {
        setWorkspaceNotice({ type: 'error', message: loadRes.error });
      }
      setActiveRoute('dashboard');
      syncUrl('dashboard', null, true);
    },
    [updateSession, syncUrl],
  );

  const logout = useCallback(() => {
    if (session?.accountType === 'guest') {
      clearGuestStore();
    }
    updateSession(null);
    resetTransientWorkspaceState();
    const loadRes = loadStoreForAccountTypeWithStatus('registered');
    storeRef.current = loadRes.store;
    setStore(loadRes.store);
    setAuthNotice(null);
    setAccessNotice(null);
    setActiveRoute('dashboard');
    syncUrl('auth', null, true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [session?.accountType, resetTransientWorkspaceState, updateSession, syncUrl]);

  const founderIdeas = useMemo(() => {
    if (!session) return [];
    return getFounderIdeasWithCounts(store, session.id);
  }, [store, session]);

  const mentorSharedIdeas = useMemo(() => {
    return getSharedIdeasForMentor(store);
  }, [store]);

  const founderStats = useMemo(() => {
    if (!session) {
      return {
        totalIdeas: 0,
        totalAssumptions: 0,
        totalInterviewQuestions: 0,
        totalExperiments: 0,
      };
    }
    return calculateFounderStats(store, session.id);
  }, [store, session]);

  const mentorStats = useMemo(
    () => calculateMentorStats(store, session?.id),
    [store, session?.id],
  );

  const updateProfileDetails = useCallback(
    (input: {
      name: string;
      avatarPreset: AvatarPresetId;
      customAvatarDataUrl?: string;
      bio: string;
      areaOfInterest: string;
      organization: string;
    }): { ok: boolean; error?: string } => {
      if (!session) {
        return { ok: false, error: 'You must be signed in to update your profile.' };
      }

      const trimmedName = input.name.trim();
      if (!trimmedName || trimmedName.length < 2) {
        return { ok: false, error: 'Full name must be at least 2 characters long.' };
      }

      const nextProfile: UserProfileData = {
        ...userProfile,
        userId: session.id,
        avatarPreset: input.avatarPreset,
        customAvatarDataUrl: input.customAvatarDataUrl,
        bio: input.bio.trim(),
        areaOfInterest: input.areaOfInterest.trim(),
        organization: input.organization.trim(),
        updatedAt: new Date().toISOString(),
      };

      saveUserProfile(nextProfile, session.accountType);
      setUserProfile(nextProfile);

      if (trimmedName !== session.name) {
        const updatedSession: UserSession = { ...session, name: trimmedName };
        saveSession(updatedSession);
        setSession(updatedSession);
        updateStore((prev) => updateRegisteredUserNameRecord(prev, session.id, trimmedName));
      }

      return { ok: true };
    },
    [session, userProfile, updateStore],
  );

  const updateProfileInterests = useCallback(
    (interests: string[]) => {
      if (!session) return;
      const cleaned = Array.from(
        new Set(interests.map((item) => item.trim()).filter(Boolean)),
      );
      const nextProfile: UserProfileData = {
        ...userProfile,
        userId: session.id,
        interests: cleaned,
        updatedAt: new Date().toISOString(),
      };
      saveUserProfile(nextProfile, session.accountType);
      setUserProfile(nextProfile);
    },
    [session, userProfile],
  );

  const updateProfileGoals = useCallback(
    (goals: string) => {
      if (!session) return;
      const nextProfile: UserProfileData = {
        ...userProfile,
        userId: session.id,
        goals: goals.trim(),
        updatedAt: new Date().toISOString(),
      };
      saveUserProfile(nextProfile, session.accountType);
      setUserProfile(nextProfile);
    },
    [session, userProfile],
  );

  const updateNotificationPreferences = useCallback(
    (prefs: ProfileNotificationPreferences) => {
      if (!session) return;
      const nextProfile: UserProfileData = {
        ...userProfile,
        userId: session.id,
        notificationPrefs: prefs,
        updatedAt: new Date().toISOString(),
      };
      saveUserProfile(nextProfile, session.accountType);
      setUserProfile(nextProfile);
    },
    [session, userProfile],
  );

  const changeAccountPassword = useCallback(
    (input: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }): { ok: boolean; error?: string } => {
      if (!session || session.accountType !== 'registered') {
        return {
          ok: false,
          error: 'Password management is only available for registered accounts.',
        };
      }
      const loadRes = loadStoreForAccountTypeWithStatus('registered');
      if (loadRes.error) {
        return { ok: false, error: loadRes.error };
      }
      const result = changeRegisteredUserPasswordRecord(loadRes.store, session.id, input);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      const saveRes = saveStoreForAccountTypeWithStatus(result.store, 'registered');
      if (!saveRes.ok) {
        return { ok: false, error: saveRes.error };
      }
      storeRef.current = result.store;
      setStore(result.store);
      return { ok: true };
    },
    [session],
  );

  const userJoinDate = useMemo(() => {
    if (!session || session.accountType === 'guest') return null;
    const matched = store.users.find((u) => u.id === session.id);
    return matched?.createdAt ?? null;
  }, [session, store.users]);

  const supportRequests = useMemo(() => {
    if (!session) return [];
    return getSupportRequestsForUser(store, session.id);
  }, [store, session]);

  const unreadNotificationsCount = useMemo(
    () => store.notifications.filter((n) => !n.read).length,
    [store.notifications],
  );

  const value: VentureContextValue = {
    store,
    session,
    activeRoute,
    selectedIdeaId,
    founderIdeas,
    mentorSharedIdeas,
    founderStats,
    mentorStats,
    supportRequests,
    unreadNotificationsCount,
    isCreateModalOpen,
    editingIdea,
    viewingIdeaId,
    deletingIdea,
    isCanvasFormOpen,
    canvasEditingIdea,
    authNotice,
    accessNotice,
    workspaceNotice,
    initialAuthMode,
    clearAuthNotice,
    clearAccessNotice,
    clearWorkspaceNotice,
    registerAccount,
    loginAccount,
    continueAsGuest,
    navigateTo,
    selectIdea,
    openCreateIdeaModal,
    closeCreateIdeaModal,
    openCreateIdeaOnCanvas,
    openEditIdeaOnCanvas,
    closeCanvasForm,
    openEditIdeaModal,
    closeEditIdeaModal,
    openViewIdeaModal,
    openIdeaDetailsPage,
    openMentorIdeaReview,
    closeViewIdeaModal,
    openDeleteConfirmModal,
    closeDeleteConfirmModal,
    createIdea,
    updateIdea,
    toggleIdeaSharing,
    deleteIdea,
    createAssumption,
    updateAssumption,
    deleteAssumption,
    createInterviewQuestion,
    updateInterviewQuestion,
    toggleInterviewQuestionStatus,
    reorderInterviewQuestion,
    deleteInterviewQuestion,
    createExperiment,
    updateExperiment,
    updateExperimentStatus,
    deleteExperiment,
    createMentorFeedback,
    updateMentorFeedback,
    deleteMentorFeedback,
    toggleIdeaReviewStatus,
    submitSupportRequest,
    markAllNotificationsRead,
    userProfile,
    userJoinDate,
    updateProfileDetails,
    updateProfileInterests,
    updateProfileGoals,
    updateNotificationPreferences,
    changeAccountPassword,
    switchDemoRole,
    signInDemoUser,
    logout,
  };

  return <VentureContext.Provider value={value}>{children}</VentureContext.Provider>;
}

export function useVenture(): VentureContextValue {
  const ctx = useContext(VentureContext);
  if (!ctx) {
    throw new Error('useVenture must be used within a VentureProvider');
  }
  return ctx;
}

export { NAVIGATION_ITEMS, MENTOR_NAVIGATION_ITEMS };
