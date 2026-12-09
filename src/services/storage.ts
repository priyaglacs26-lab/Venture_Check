import {
  AccountType,
  ActivityNotification,
  AppRouteId,
  Assumption,
  AssumptionFormInput,
  AssumptionRiskLevel,
  AvatarPresetId,
  DashboardStats,
  Experiment,
  ExperimentFormInput,
  ExperimentOutcomeAssessment,
  ExperimentStatus,
  ExperimentUpdateInput,
  IdeaFormInput,
  IdeaWithCounts,
  InterviewQuestion,
  InterviewQuestionCategory,
  InterviewQuestionFormInput,
  InterviewQuestionStatus,
  MentorDashboardStats,
  MentorFeedback,
  MentorFeedbackCategory,
  MentorFeedbackFormInput,
  NavigationItem,
  ProfileNotificationPreferences,
  RegisteredUser,
  StartupIdea,
  SupportIssueCategory,
  SupportRequest,
  SupportRequestFormInput,
  SupportRequestStatus,
  UserProfileData,
  UserRole,
  UserSession,
  VentureCheckStore,
} from '../types/venture';
import {
  isIdeaOwnedBySession,
  LoginFieldKey,
  SignupFieldKey,
  VALID_SUPPORT_CATEGORIES,
  VALID_SUPPORT_STATUSES,
  validateAssumption,
  validateExperiment,
  validateIdea,
  validateInterview,
  validateLogin,
  validateMentorFeedback,
  validateSignup,
  validateSupportRequest,
} from './validation';

export const STORE_KEY = 'venturecheck_store_v1';
export const GUEST_STORE_KEY = 'venturecheck_guest_store_v1';
export const PROFILE_STORE_KEY = 'venturecheck_profiles_v1';
export const GUEST_PROFILE_STORE_KEY = 'venturecheck_guest_profiles_v1';
export const SESSION_KEY = 'venturecheck_session_v1';

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Overview of your startup ideas, key assumptions, interviews, and experiments.',
    isReady: true,
  },
  {
    id: 'my-ideas',
    label: 'My Ideas',
    description: 'Browse, search, share, and track validation progress across all your startup ideas.',
    isReady: true,
  },
  {
    id: 'idea-canvas',
    label: 'Idea Canvas',
    description: 'Turn your thoughts into structured startup opportunities.',
    isReady: true,
  },
  {
    id: 'assumptions',
    label: 'Assumptions',
    description: 'Identify what you believe, uncover potential risks, and discover what needs to be tested.',
    isReady: true,
  },
  {
    id: 'interview-plan',
    label: 'Interview Plan',
    description: 'Ask better questions, understand your customers, and discover what really matters.',
    isReady: true,
  },
  {
    id: 'experiments',
    label: 'Experiments',
    description: 'Turn your assumptions into small experiments and learn from real-world results.',
    isReady: true,
  },
  {
    id: 'profile',
    label: 'Profile',
    description: 'View your account details, current role, and session status.',
    isReady: true,
  },
  {
    id: 'help',
    label: 'Help & Support',
    description: 'Guides, FAQs, and support desk for Student Founders and Mentors.',
    isReady: true,
  },
];

export const MENTOR_NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Mentor Dashboard',
    description: 'Explore student startup ideas, review their validation progress, and help founders make better decisions.',
    isReady: true,
  },
  {
    id: 'shared-ideas',
    label: 'Shared Ideas',
    description: 'Browse startup ideas shared by student founders for mentorship review.',
    isReady: true,
  },
  {
    id: 'feedback',
    label: 'Feedback',
    description: 'Review and manage all constructive feedback you have submitted across shared ideas.',
    isReady: true,
  },
  {
    id: 'profile',
    label: 'Profile',
    description: 'View your mentor account details, current role, and session status.',
    isReady: true,
  },
  {
    id: 'help',
    label: 'Help & Support',
    description: 'Guides, FAQs, and support desk for reviewing ideas and sharing feedback.',
    isReady: true,
  },
];

export const DEFAULT_FOUNDER_SESSION: UserSession = {
  id: 'demo-founder-1',
  name: 'Priya Sharma',
  email: 'priya.founder@campus.edu',
  role: 'student_founder',
  accountType: 'registered',
};

export const DEFAULT_MENTOR_SESSION: UserSession = {
  id: 'demo-mentor-1',
  name: 'Dr. Arjun Mehta',
  email: 'arjun.mentor@campus.edu',
  role: 'entrepreneurship_mentor',
  accountType: 'registered',
};

export function createEmptyStore(): VentureCheckStore {
  return {
    users: [],
    ideas: [],
    assumptions: [],
    interviewQuestions: [],
    experiments: [],
    feedbacks: [],
    notifications: [],
    supportRequests: [],
  };
}

export function generateId(prefix = 'vc'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface StorageLoadResult {
  store: VentureCheckStore;
  error: string | null;
  corrupted: boolean;
}

export type StorageSaveResult = { ok: true } | { ok: false; error: string };

function buildStableRecordId(prefix: string, ideaId: string, signature: string): string {
  let hash = 0;
  const source = `${ideaId}::${signature}`;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) >>> 0;
  }
  return `${prefix}_${ideaId || 'none'}_${hash.toString(36)}`;
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

function getStorageBackend(preferSessionStorage: boolean): Storage {
  if (preferSessionStorage && typeof sessionStorage !== 'undefined') {
    return sessionStorage;
  }
  return localStorage;
}

export function loadStoreWithStatus(
  storageKey = STORE_KEY,
  useSessionStorage = false,
): StorageLoadResult {
  let raw: string | null = null;
  try {
    raw = getStorageBackend(useSessionStorage).getItem(storageKey);
  } catch {
    return {
      store: createEmptyStore(),
      error: 'Browser storage is unavailable. Saved records could not be loaded.',
      corrupted: false,
    };
  }

  if (!raw) {
    return { store: createEmptyStore(), error: null, corrupted: false };
  }

  let parsed: Partial<VentureCheckStore> | null = null;
  try {
    const decoded = JSON.parse(raw) as unknown;
    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
      return {
        store: createEmptyStore(),
        error:
          'Saved data in browser storage appears corrupted or unreadable. Existing raw storage was left untouched.',
        corrupted: true,
      };
    }
    parsed = decoded as Partial<VentureCheckStore>;
  } catch {
    return {
      store: createEmptyStore(),
      error:
        'Saved data in browser storage appears corrupted or unreadable. Existing raw storage was left untouched.',
      corrupted: true,
    };
  }

  try {
    const normalizedUsers: RegisteredUser[] = Array.isArray(parsed.users)
      ? dedupeById(
          parsed.users
            .map((u) => {
              if (!u || typeof u !== 'object') return null;
              const rawUser = u as Partial<RegisteredUser>;
              const email =
                typeof rawUser.email === 'string' ? rawUser.email.trim().toLowerCase() : '';
              const role: UserRole =
                rawUser.role === 'entrepreneurship_mentor'
                  ? 'entrepreneurship_mentor'
                  : 'student_founder';
              return {
                id:
                  typeof rawUser.id === 'string' && rawUser.id
                    ? rawUser.id
                    : generateId('usr'),
                name: typeof rawUser.name === 'string' ? rawUser.name.trim() : '',
                email,
                password: typeof rawUser.password === 'string' ? rawUser.password : '',
                role,
                createdAt:
                  typeof rawUser.createdAt === 'string' && rawUser.createdAt
                    ? rawUser.createdAt
                    : new Date().toISOString(),
              };
            })
            .filter((u): u is RegisteredUser => Boolean(u && u.id && u.email && u.name)),
        )
      : [];

    const normalizedIdeas: StartupIdea[] = Array.isArray(parsed.ideas)
      ? dedupeById(
          parsed.ideas
            .map((idea): StartupIdea | null => {
              if (!idea || typeof idea !== 'object') return null;
              const rawIdea = idea as Partial<StartupIdea>;
              const resolvedId =
                typeof rawIdea.id === 'string' && rawIdea.id.trim()
                  ? rawIdea.id.trim()
                  : '';
              const resolvedOwnerId =
                typeof rawIdea.owner_id === 'string' && rawIdea.owner_id.trim()
                  ? rawIdea.owner_id.trim()
                  : typeof rawIdea.ownerId === 'string' && rawIdea.ownerId.trim()
                    ? rawIdea.ownerId.trim()
                    : '';
              if (!resolvedId || !resolvedOwnerId) {
                return null;
              }
              const resolvedAudience =
                typeof rawIdea.targetAudience === 'string' && rawIdea.targetAudience
                  ? rawIdea.targetAudience
                  : typeof rawIdea.audience === 'string'
                    ? rawIdea.audience
                    : '';
              const resolvedProblem =
                typeof rawIdea.problemStatement === 'string' && rawIdea.problemStatement
                  ? rawIdea.problemStatement
                  : typeof rawIdea.problem === 'string'
                    ? rawIdea.problem
                    : '';
              const resolvedSolution =
                typeof rawIdea.proposedSolution === 'string' && rawIdea.proposedSolution
                  ? rawIdea.proposedSolution
                  : typeof rawIdea.solution === 'string' && rawIdea.solution
                    ? rawIdea.solution
                    : typeof rawIdea.valueProposition === 'string'
                      ? rawIdea.valueProposition
                      : '';
              const isShared = Boolean(rawIdea.shared_with_mentors ?? rawIdea.sharedWithMentor);
              const now = new Date().toISOString();
              return {
                ...(rawIdea as StartupIdea),
                id: resolvedId,
                ownerId: resolvedOwnerId,
                owner_id: resolvedOwnerId,
                ownerName:
                  typeof rawIdea.ownerName === 'string' && rawIdea.ownerName
                    ? rawIdea.ownerName
                    : 'Student Founder',
                title: typeof rawIdea.title === 'string' ? rawIdea.title : '',
                targetAudience: resolvedAudience,
                audience: resolvedAudience,
                problemStatement: resolvedProblem,
                problem: resolvedProblem,
                proposedSolution: resolvedSolution,
                solution: resolvedSolution,
                valueProposition: resolvedSolution,
                sharedWithMentor: isShared,
                shared_with_mentors: isShared,
                mentorReviewStatus:
                  rawIdea.mentorReviewStatus === 'reviewed' ||
                  rawIdea.mentorReviewStatus === 'pending_review' ||
                  rawIdea.mentorReviewStatus === 'not_shared'
                    ? rawIdea.mentorReviewStatus
                    : isShared
                      ? 'pending_review'
                      : 'not_shared',
                createdAt:
                  typeof rawIdea.createdAt === 'string' && rawIdea.createdAt
                    ? rawIdea.createdAt
                    : now,
                updatedAt:
                  typeof rawIdea.updatedAt === 'string' && rawIdea.updatedAt
                    ? rawIdea.updatedAt
                    : now,
              };
            })
            .filter((item): item is StartupIdea => item !== null),
        )
      : [];

    const normalizedAssumptions: Assumption[] = Array.isArray(parsed.assumptions)
      ? dedupeById(
          parsed.assumptions
            .map((assumption) => {
              if (!assumption || typeof assumption !== 'object') return null;
              const rawAssumption = assumption as Partial<Assumption>;
              const resolvedIdeaId =
                typeof rawAssumption.idea_id === 'string' && rawAssumption.idea_id
                  ? rawAssumption.idea_id
                  : typeof rawAssumption.ideaId === 'string'
                    ? rawAssumption.ideaId
                    : '';
              if (!resolvedIdeaId) return null;
              const resolvedText =
                typeof rawAssumption.text === 'string' && rawAssumption.text
                  ? rawAssumption.text
                  : typeof rawAssumption.statement === 'string'
                    ? rawAssumption.statement
                    : '';
              const rawRisk = rawAssumption.risk ?? rawAssumption.riskLevel;
              const resolvedRisk: AssumptionRiskLevel =
                rawRisk === 'high' || rawRisk === 'medium' || rawRisk === 'low'
                  ? rawRisk
                  : 'medium';

              return {
                id:
                  typeof rawAssumption.id === 'string' && rawAssumption.id
                    ? rawAssumption.id
                    : generateId('assump'),
                ideaId: resolvedIdeaId,
                idea_id: resolvedIdeaId,
                statement: resolvedText,
                text: resolvedText,
                category:
                  rawAssumption.category === 'desirability' ||
                  rawAssumption.category === 'viability' ||
                  rawAssumption.category === 'feasibility'
                    ? rawAssumption.category
                    : 'desirability',
                riskLevel: resolvedRisk,
                risk: resolvedRisk,
                status:
                  rawAssumption.status === 'untested' ||
                  rawAssumption.status === 'validated' ||
                  rawAssumption.status === 'invalidated'
                    ? rawAssumption.status
                    : 'untested',
                createdAt:
                  typeof rawAssumption.createdAt === 'string' && rawAssumption.createdAt
                    ? rawAssumption.createdAt
                    : new Date().toISOString(),
                updatedAt:
                  typeof rawAssumption.updatedAt === 'string'
                    ? rawAssumption.updatedAt
                    : undefined,
              } as Assumption;
            })
            .filter((item): item is Assumption => item !== null),
        )
      : [];

    const validCategories: InterviewQuestionCategory[] = [
      'Problem Understanding',
      'Current Behaviour',
      'Existing Alternatives',
      'Customer Needs',
      'Solution Feedback',
    ];

    const normalizedQuestions: InterviewQuestion[] = Array.isArray(parsed.interviewQuestions)
      ? dedupeById(
          parsed.interviewQuestions
            .map((questionItem, index) => {
              if (!questionItem || typeof questionItem !== 'object') return null;
              const rawQuestion = questionItem as Partial<InterviewQuestion>;
              const resolvedIdeaId =
                typeof rawQuestion.idea_id === 'string' && rawQuestion.idea_id
                  ? rawQuestion.idea_id
                  : typeof rawQuestion.ideaId === 'string'
                    ? rawQuestion.ideaId
                    : '';
              if (!resolvedIdeaId) return null;
              const resolvedQuestion =
                typeof rawQuestion.question === 'string' ? rawQuestion.question : '';
              const resolvedCategory: InterviewQuestionCategory =
                rawQuestion.category && validCategories.includes(rawQuestion.category)
                  ? rawQuestion.category
                  : 'Problem Understanding';
              const resolvedSequence =
                typeof rawQuestion.sequence === 'number' &&
                Number.isFinite(rawQuestion.sequence) &&
                rawQuestion.sequence >= 1
                  ? Math.floor(rawQuestion.sequence)
                  : index + 1;
              const resolvedStatus: InterviewQuestionStatus =
                rawQuestion.status === 'Asked' ? 'Asked' : 'Not Asked';

              return {
                id:
                  typeof rawQuestion.id === 'string' && rawQuestion.id
                    ? rawQuestion.id
                    : buildStableRecordId(
                        'iq',
                        resolvedIdeaId,
                        `${index}:${resolvedQuestion}`,
                      ),
                ideaId: resolvedIdeaId,
                idea_id: resolvedIdeaId,
                question: resolvedQuestion,
                category: resolvedCategory,
                sequence: resolvedSequence,
                status: resolvedStatus,
                targetSegment:
                  typeof rawQuestion.targetSegment === 'string'
                    ? rawQuestion.targetSegment
                    : undefined,
                purpose:
                  typeof rawQuestion.purpose === 'string' ? rawQuestion.purpose : undefined,
                createdAt:
                  typeof rawQuestion.createdAt === 'string' && rawQuestion.createdAt
                    ? rawQuestion.createdAt
                    : new Date().toISOString(),
                updatedAt:
                  typeof rawQuestion.updatedAt === 'string'
                    ? rawQuestion.updatedAt
                    : undefined,
              } as InterviewQuestion;
            })
            .filter((item): item is InterviewQuestion => item !== null),
        )
      : [];

    const normalizeExperimentStatus = (rawStatus: unknown): ExperimentStatus => {
      if (rawStatus === 'Completed' || rawStatus === 'completed') return 'Completed';
      if (
        rawStatus === 'In Progress' ||
        rawStatus === 'in progress' ||
        rawStatus === 'running'
      ) {
        return 'In Progress';
      }
      return 'Planned';
    };

    const validAssessments: ExperimentOutcomeAssessment[] = [
      'Not Evaluated',
      'Supports Hypothesis',
      'Challenges Hypothesis',
      'Inconclusive',
    ];

    const normalizedExperiments: Experiment[] = Array.isArray(parsed.experiments)
      ? dedupeById(
          parsed.experiments
            .map((experimentItem, index) => {
              if (!experimentItem || typeof experimentItem !== 'object') return null;
              const rawExperiment = experimentItem as Partial<Experiment>;
              const resolvedIdeaId =
                typeof rawExperiment.idea_id === 'string' && rawExperiment.idea_id
                  ? rawExperiment.idea_id
                  : typeof rawExperiment.ideaId === 'string'
                    ? rawExperiment.ideaId
                    : '';
              if (!resolvedIdeaId) return null;
              const resolvedHypothesis =
                typeof rawExperiment.hypothesis === 'string' ? rawExperiment.hypothesis : '';
              const resolvedMethod =
                typeof rawExperiment.method === 'string' ? rawExperiment.method : '';

              return {
                id:
                  typeof rawExperiment.id === 'string' && rawExperiment.id
                    ? rawExperiment.id
                    : buildStableRecordId(
                        'exp',
                        resolvedIdeaId,
                        `${index}:${resolvedHypothesis}:${resolvedMethod}`,
                      ),
                ideaId: resolvedIdeaId,
                idea_id: resolvedIdeaId,
                title: typeof rawExperiment.title === 'string' ? rawExperiment.title : '',
                hypothesis: resolvedHypothesis,
                method: resolvedMethod,
                result: typeof rawExperiment.result === 'string' ? rawExperiment.result : '',
                assumption_id:
                  typeof rawExperiment.assumption_id === 'string'
                    ? rawExperiment.assumption_id
                    : '',
                status: normalizeExperimentStatus(rawExperiment.status),
                learnings:
                  typeof rawExperiment.learnings === 'string' ? rawExperiment.learnings : '',
                outcomeAssessment:
                  rawExperiment.outcomeAssessment &&
                  validAssessments.includes(rawExperiment.outcomeAssessment)
                    ? rawExperiment.outcomeAssessment
                    : 'Not Evaluated',
                successMetric:
                  typeof rawExperiment.successMetric === 'string'
                    ? rawExperiment.successMetric
                    : undefined,
                createdAt:
                  typeof rawExperiment.createdAt === 'string' && rawExperiment.createdAt
                    ? rawExperiment.createdAt
                    : new Date().toISOString(),
                updatedAt:
                  typeof rawExperiment.updatedAt === 'string'
                    ? rawExperiment.updatedAt
                    : undefined,
              } as Experiment;
            })
            .filter((item): item is Experiment => item !== null),
        )
      : [];

    const validFeedbackCategories: MentorFeedbackCategory[] = [
      'Problem Validation',
      'Target Audience',
      'Proposed Solution',
      'Assumptions',
      'Customer Interviews',
      'Experiments',
      'General Suggestions',
    ];

    const normalizedFeedbacks: MentorFeedback[] = Array.isArray(parsed.feedbacks)
      ? dedupeById(
          parsed.feedbacks
            .map((fbItem) => {
              if (!fbItem || typeof fbItem !== 'object') return null;
              const rawFeedback = fbItem as Partial<MentorFeedback>;
              if (typeof rawFeedback.idea_id !== 'string' || !rawFeedback.idea_id) {
                return null;
              }
              const resolvedCategory: MentorFeedbackCategory =
                rawFeedback.category && validFeedbackCategories.includes(rawFeedback.category)
                  ? rawFeedback.category
                  : 'General Suggestions';

              return {
                id:
                  typeof rawFeedback.id === 'string' && rawFeedback.id
                    ? rawFeedback.id
                    : generateId('fb'),
                idea_id: rawFeedback.idea_id,
                mentor_id:
                  typeof rawFeedback.mentor_id === 'string' ? rawFeedback.mentor_id : '',
                mentorName:
                  typeof rawFeedback.mentorName === 'string' && rawFeedback.mentorName
                    ? rawFeedback.mentorName
                    : 'Entrepreneurship Mentor',
                title: typeof rawFeedback.title === 'string' ? rawFeedback.title : '',
                category: resolvedCategory,
                message: typeof rawFeedback.message === 'string' ? rawFeedback.message : '',
                created_at:
                  typeof rawFeedback.created_at === 'string' && rawFeedback.created_at
                    ? rawFeedback.created_at
                    : new Date().toISOString(),
                updated_at:
                  typeof rawFeedback.updated_at === 'string'
                    ? rawFeedback.updated_at
                    : undefined,
              } as MentorFeedback;
            })
            .filter((item): item is MentorFeedback => item !== null),
        )
      : [];

    const normalizedSupportRequests: SupportRequest[] = Array.isArray(parsed.supportRequests)
      ? dedupeById(
          parsed.supportRequests
            .map((reqItem) => {
              if (!reqItem || typeof reqItem !== 'object') return null;
              const rawReq = reqItem as Partial<SupportRequest>;
              if (
                typeof rawReq.id !== 'string' ||
                !rawReq.id.trim() ||
                typeof rawReq.owner_id !== 'string' ||
                !rawReq.owner_id.trim()
              ) {
                return null;
              }
              const resolvedCategory: SupportIssueCategory =
                rawReq.category && VALID_SUPPORT_CATEGORIES.includes(rawReq.category)
                  ? rawReq.category
                  : 'Other';
              const resolvedStatus: SupportRequestStatus =
                rawReq.status && VALID_SUPPORT_STATUSES.includes(rawReq.status)
                  ? rawReq.status
                  : 'Submitted';
              const resolvedRole: UserRole =
                rawReq.userRole === 'entrepreneurship_mentor'
                  ? 'entrepreneurship_mentor'
                  : 'student_founder';

              return {
                id: rawReq.id.trim(),
                owner_id: rawReq.owner_id.trim(),
                referenceNumber:
                  typeof rawReq.referenceNumber === 'string' && rawReq.referenceNumber.trim()
                    ? rawReq.referenceNumber.trim()
                    : `VC-SUP-${rawReq.id.slice(-6).toUpperCase()}`,
                fullName: typeof rawReq.fullName === 'string' ? rawReq.fullName : '',
                email: typeof rawReq.email === 'string' ? rawReq.email : '',
                userRole: resolvedRole,
                category: resolvedCategory,
                subject: typeof rawReq.subject === 'string' ? rawReq.subject : '',
                description: typeof rawReq.description === 'string' ? rawReq.description : '',
                status: resolvedStatus,
                created_at:
                  typeof rawReq.created_at === 'string' && rawReq.created_at
                    ? rawReq.created_at
                    : new Date().toISOString(),
              } as SupportRequest;
            })
            .filter((item): item is SupportRequest => item !== null),
        )
      : [];

    return {
      store: {
        users: normalizedUsers,
        ideas: normalizedIdeas,
        assumptions: normalizedAssumptions,
        interviewQuestions: normalizedQuestions,
        experiments: normalizedExperiments,
        feedbacks: normalizedFeedbacks,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        supportRequests: normalizedSupportRequests,
      },
      error: null,
      corrupted: false,
    };
  } catch {
    return {
      store: createEmptyStore(),
      error:
        'Saved data in browser storage could not be restored cleanly. Existing raw storage was left untouched.',
      corrupted: true,
    };
  }
}

export function loadStore(
  storageKey = STORE_KEY,
  useSessionStorage = false,
): VentureCheckStore {
  return loadStoreWithStatus(storageKey, useSessionStorage).store;
}

export function saveStoreWithStatus(
  store: VentureCheckStore,
  storageKey = STORE_KEY,
  useSessionStorage = false,
): StorageSaveResult {
  try {
    getStorageBackend(useSessionStorage).setItem(storageKey, JSON.stringify(store));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Unable to save records to browser storage (storage quota may be full or browser storage is restricted).',
    };
  }
}

export function saveStore(
  store: VentureCheckStore,
  storageKey = STORE_KEY,
  useSessionStorage = false,
): void {
  saveStoreWithStatus(store, storageKey, useSessionStorage);
}

export function loadStoreForAccountTypeWithStatus(
  accountType: AccountType,
): StorageLoadResult {
  if (accountType === 'guest') {
    return loadStoreWithStatus(GUEST_STORE_KEY, true);
  }
  return loadStoreWithStatus(STORE_KEY, false);
}

export function loadStoreForAccountType(accountType: AccountType): VentureCheckStore {
  return loadStoreForAccountTypeWithStatus(accountType).store;
}

export function saveStoreForAccountTypeWithStatus(
  store: VentureCheckStore,
  accountType: AccountType,
): StorageSaveResult {
  if (accountType === 'guest') {
    return saveStoreWithStatus(store, GUEST_STORE_KEY, true);
  }
  return saveStoreWithStatus(store, STORE_KEY, false);
}

export function saveStoreForAccountType(
  store: VentureCheckStore,
  accountType: AccountType,
): void {
  saveStoreForAccountTypeWithStatus(store, accountType);
}

export function clearGuestStore(): void {
  try {
    getStorageBackend(true).removeItem(GUEST_STORE_KEY);
    getStorageBackend(true).removeItem(GUEST_PROFILE_STORE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}

const VALID_AVATAR_PRESETS = new Set<AvatarPresetId>([
  'indigo_compass',
  'coral_spark',
  'emerald_growth',
  'violet_craft',
  'amber_mentor',
  'navy_rocket',
]);

export function createDefaultUserProfile(
  userId: string,
  role?: UserRole,
): UserProfileData {
  return {
    userId,
    avatarPreset:
      role === 'entrepreneurship_mentor' ? 'amber_mentor' : 'indigo_compass',
    customAvatarDataUrl: undefined,
    bio: '',
    areaOfInterest: '',
    organization: '',
    interests: [],
    goals: '',
    notificationPrefs: {
      ideaUpdates: true,
      mentorFeedbackAlerts: true,
      validationReminders: true,
    },
    updatedAt: '',
  };
}

function loadProfileMap(accountType: AccountType): Record<string, UserProfileData> {
  const key = accountType === 'guest' ? GUEST_PROFILE_STORE_KEY : PROFILE_STORE_KEY;
  const backend = getStorageBackend(accountType === 'guest');
  try {
    const raw = backend.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<UserProfileData>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const normalized: Record<string, UserProfileData> = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== 'object') continue;
      const preset: AvatarPresetId =
        entry.avatarPreset && VALID_AVATAR_PRESETS.has(entry.avatarPreset)
          ? entry.avatarPreset
          : 'indigo_compass';
      const prefs: Partial<ProfileNotificationPreferences> =
        entry.notificationPrefs && typeof entry.notificationPrefs === 'object'
          ? entry.notificationPrefs
          : {};
      normalized[id] = {
        userId: id,
        avatarPreset: preset,
        customAvatarDataUrl:
          typeof entry.customAvatarDataUrl === 'string' &&
          entry.customAvatarDataUrl.startsWith('data:image/')
            ? entry.customAvatarDataUrl
            : undefined,
        bio: typeof entry.bio === 'string' ? entry.bio : '',
        areaOfInterest:
          typeof entry.areaOfInterest === 'string' ? entry.areaOfInterest : '',
        organization:
          typeof entry.organization === 'string' ? entry.organization : '',
        interests: Array.isArray(entry.interests)
          ? entry.interests.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
          : [],
        goals: typeof entry.goals === 'string' ? entry.goals : '',
        notificationPrefs: {
          ideaUpdates: prefs.ideaUpdates !== false,
          mentorFeedbackAlerts: prefs.mentorFeedbackAlerts !== false,
          validationReminders: prefs.validationReminders !== false,
        },
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
      };
    }
    return normalized;
  } catch {
    return {};
  }
}

export function loadUserProfile(
  userId: string,
  accountType: AccountType,
  role?: UserRole,
): UserProfileData {
  if (!userId) return createDefaultUserProfile('', role);
  const map = loadProfileMap(accountType);
  return map[userId] ?? createDefaultUserProfile(userId, role);
}

export function saveUserProfile(
  profile: UserProfileData,
  accountType: AccountType,
): void {
  if (!profile.userId) return;
  const key = accountType === 'guest' ? GUEST_PROFILE_STORE_KEY : PROFILE_STORE_KEY;
  const backend = getStorageBackend(accountType === 'guest');
  try {
    const map = loadProfileMap(accountType);
    map[profile.userId] = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    backend.setItem(key, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw || raw === 'null') {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<UserSession>;
    if (
      parsed &&
      typeof parsed.id === 'string' &&
      parsed.id &&
      typeof parsed.name === 'string' &&
      parsed.name &&
      (parsed.role === 'student_founder' || parsed.role === 'entrepreneurship_mentor')
    ) {
      return {
        id: parsed.id,
        name: parsed.name,
        email: typeof parsed.email === 'string' ? parsed.email : '',
        role: parsed.role,
        accountType: parsed.accountType === 'guest' ? 'guest' : 'registered',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession | null): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export type AuthOperationResult =
  | { ok: true; store: VentureCheckStore; session: UserSession }
  | { ok: false; error: string; errors?: Partial<Record<SignupFieldKey, string>> };

export type LoginOperationResult =
  | { ok: true; session: UserSession }
  | { ok: false; error: string; errors?: Partial<Record<LoginFieldKey, string>> };

export function registerUserRecord(
  store: VentureCheckStore,
  input: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
  },
): AuthOperationResult {
  const validation = validateSignup(input, store.users);
  if (!validation.ok) {
    return {
      ok: false,
      error: validation.message,
      errors: validation.errors,
    };
  }

  const now = new Date().toISOString();
  const newUser: RegisteredUser = {
    id: generateId(validation.data.role === 'student_founder' ? 'founder' : 'mentor'),
    name: validation.data.name,
    email: validation.data.email,
    password: validation.data.password,
    role: validation.data.role,
    createdAt: now,
  };

  const nextStore: VentureCheckStore = {
    ...store,
    users: [...store.users, newUser],
  };

  const session: UserSession = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    role: newUser.role,
    accountType: 'registered',
  };

  return { ok: true, store: nextStore, session };
}

export function loginUserRecord(
  store: VentureCheckStore,
  input: {
    email: string;
    password: string;
    role: UserRole;
  },
): LoginOperationResult {
  const validation = validateLogin(input, store.users);
  if (!validation.ok) {
    return {
      ok: false,
      error: validation.message,
      errors: validation.errors,
    };
  }

  const matchedUser = validation.data.user;
  return {
    ok: true,
    session: {
      id: matchedUser.id,
      name: matchedUser.name,
      email: matchedUser.email,
      role: matchedUser.role,
      accountType: 'registered',
    },
  };
}

export function updateRegisteredUserNameRecord(
  store: VentureCheckStore,
  userId: string,
  newName: string,
): VentureCheckStore {
  const trimmed = newName.trim();
  if (!trimmed) return store;

  return {
    ...store,
    users: store.users.map((user) =>
      user.id === userId ? { ...user, name: trimmed } : user,
    ),
    ideas: store.ideas.map((idea) =>
      (idea.ownerId || idea.owner_id) === userId
        ? { ...idea, ownerName: trimmed }
        : idea,
    ),
    feedbacks: store.feedbacks.map((fb) =>
      fb.mentor_id === userId ? { ...fb, mentorName: trimmed } : fb,
    ),
  };
}

export function changeRegisteredUserPasswordRecord(
  store: VentureCheckStore,
  userId: string,
  input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  },
): { ok: true; store: VentureCheckStore } | { ok: false; error: string } {
  const targetUser = store.users.find((u) => u.id === userId);
  if (!targetUser) {
    return {
      ok: false,
      error: 'Registered user account could not be found.',
    };
  }
  if (!input.currentPassword) {
    return { ok: false, error: 'Please enter your current password.' };
  }
  if (targetUser.password !== input.currentPassword) {
    return { ok: false, error: 'Your current password is incorrect.' };
  }
  if (!input.newPassword || input.newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters long.' };
  }
  if (input.newPassword === input.currentPassword) {
    return {
      ok: false,
      error: 'New password must be different from your current password.',
    };
  }
  if (input.newPassword !== input.confirmPassword) {
    return { ok: false, error: 'New password and confirmation do not match.' };
  }

  return {
    ok: true,
    store: {
      ...store,
      users: store.users.map((u) =>
        u.id === userId ? { ...u, password: input.newPassword } : u,
      ),
    },
  };
}

export function createGuestSession(role: UserRole): UserSession {
  return {
    id: role === 'student_founder' ? 'guest-founder' : 'guest-mentor',
    name: role === 'student_founder' ? 'Guest Founder' : 'Guest Mentor',
    email:
      role === 'student_founder'
        ? 'guest.founder@venturecheck.local'
        : 'guest.mentor@venturecheck.local',
    role,
    accountType: 'guest',
  };
}

export const FOUNDER_ALLOWED_ROUTES: AppRouteId[] = [
  'dashboard',
  'my-ideas',
  'idea-details',
  'idea-canvas',
  'assumptions',
  'interview-plan',
  'experiments',
  'profile',
  'help',
];

export const MENTOR_ALLOWED_ROUTES: AppRouteId[] = [
  'dashboard',
  'shared-ideas',
  'mentor-review',
  'feedback',
  'profile',
  'help',
];

export function isRouteAllowedForRole(route: AppRouteId, role: UserRole): boolean {
  if (role === 'entrepreneurship_mentor') {
    return MENTOR_ALLOWED_ROUTES.includes(route);
  }
  return FOUNDER_ALLOWED_ROUTES.includes(route);
}

const VALID_ROUTE_SET = new Set<AppRouteId>([
  'dashboard',
  'my-ideas',
  'idea-details',
  'idea-canvas',
  'assumptions',
  'interview-plan',
  'experiments',
  'shared-ideas',
  'mentor-review',
  'feedback',
  'profile',
  'help',
]);

export function parseRouteFromUrl(
  pathname: string,
  search = '',
): {
  route: AppRouteId | 'auth';
  authMode?: 'welcome' | 'login' | 'signup' | 'guest';
  ideaId?: string;
} {
  const cleanPath = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const params = new URLSearchParams(search);
  const ideaId = params.get('idea') || undefined;

  if (cleanPath === '/' || cleanPath === '/welcome' || cleanPath === '/auth') {
    return { route: 'auth', authMode: 'welcome' };
  }
  if (cleanPath === '/login') {
    return { route: 'auth', authMode: 'login' };
  }
  if (cleanPath === '/signup' || cleanPath === '/register') {
    return { route: 'auth', authMode: 'signup' };
  }
  if (cleanPath === '/guest') {
    return { route: 'auth', authMode: 'guest' };
  }

  const segment = cleanPath.replace(/^\//, '') as AppRouteId;
  if (VALID_ROUTE_SET.has(segment)) {
    return { route: segment, ideaId };
  }
  return { route: 'dashboard', ideaId };
}

export function routeToPath(route: AppRouteId | 'auth', ideaId?: string | null): string {
  if (route === 'auth') return '/';
  const base = `/${route}`;
  if (
    ideaId &&
    (route === 'idea-details' ||
      route === 'mentor-review' ||
      route === 'assumptions' ||
      route === 'interview-plan' ||
      route === 'experiments')
  ) {
    return `${base}?idea=${encodeURIComponent(ideaId)}`;
  }
  return base;
}

export function formatRoleLabel(role: UserRole): string {
  return role === 'student_founder' ? 'Student Founder' : 'Entrepreneurship Mentor';
}

export function getFounderIdeasWithCounts(
  store: VentureCheckStore,
  ownerId: string,
): IdeaWithCounts[] {
  const founderIdeas = store.ideas.filter(
    (idea) => (idea.ownerId || idea.owner_id) === ownerId,
  );
  return attachCountsToIdeas(founderIdeas, store);
}

export function getSharedIdeasForMentor(store: VentureCheckStore): IdeaWithCounts[] {
  const shared = store.ideas.filter(
    (idea) => Boolean(idea.shared_with_mentors || idea.sharedWithMentor),
  );
  return attachCountsToIdeas(shared, store);
}

export function attachCountsToIdeas(
  ideas: StartupIdea[],
  store: VentureCheckStore,
): IdeaWithCounts[] {
  return ideas
    .map((idea) => ({
      ...idea,
      assumptionsCount: store.assumptions.filter((a) => (a.idea_id || a.ideaId) === idea.id)
        .length,
      interviewQuestionsCount: store.interviewQuestions.filter(
        (q) => (q.idea_id || q.ideaId) === idea.id,
      ).length,
      experimentsCount: store.experiments.filter(
        (e) => (e.idea_id || e.ideaId) === idea.id,
      ).length,
      feedbackCount: store.feedbacks.filter((f) => f.idea_id === idea.id).length,
    }))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function calculateFounderStats(
  store: VentureCheckStore,
  ownerId: string,
): DashboardStats {
  const founderIdeas = store.ideas.filter(
    (idea) => (idea.ownerId || idea.owner_id) === ownerId,
  );
  const founderIdeaIds = new Set(founderIdeas.map((idea) => idea.id));

  return {
    totalIdeas: founderIdeas.length,
    totalAssumptions: store.assumptions.filter((a) =>
      founderIdeaIds.has(a.idea_id || a.ideaId),
    ).length,
    totalInterviewQuestions: store.interviewQuestions.filter((q) =>
      founderIdeaIds.has(q.idea_id || q.ideaId),
    ).length,
    totalExperiments: store.experiments.filter((e) =>
      founderIdeaIds.has(e.idea_id || e.ideaId),
    ).length,
  };
}

export function calculateMentorStats(
  store: VentureCheckStore,
  mentorId?: string,
): MentorDashboardStats {
  const sharedIdeas = store.ideas.filter(
    (idea) => Boolean(idea.shared_with_mentors || idea.sharedWithMentor),
  );
  const sharedIds = new Set(sharedIdeas.map((idea) => idea.id));

  return {
    sharedIdeasCount: sharedIdeas.length,
    pendingReviewCount: sharedIdeas.filter(
      (idea) => idea.mentorReviewStatus !== 'reviewed',
    ).length,
    reviewedCount: sharedIdeas.filter((idea) => idea.mentorReviewStatus === 'reviewed').length,
    feedbackProvidedCount: store.feedbacks.filter(
      (fb) =>
        sharedIds.has(fb.idea_id) && (mentorId ? fb.mentor_id === mentorId : true),
    ).length,
    sharedExperimentsCount: store.experiments.filter((e) =>
      sharedIds.has(e.idea_id || e.ideaId),
    ).length,
  };
}

export function createIdeaRecord(
  store: VentureCheckStore,
  session: UserSession,
  input: IdeaFormInput,
): VentureCheckStore {
  const validation = validateIdea(input, { session });
  if (!validation.ok) {
    return store;
  }

  const now = new Date().toISOString();
  const newIdea: StartupIdea = {
    id: generateId('idea'),
    ownerId: session.id,
    owner_id: session.id,
    ownerName: session.name,
    title: validation.data.title,
    targetAudience: validation.data.targetAudience,
    audience: validation.data.targetAudience,
    problemStatement: validation.data.problemStatement,
    problem: validation.data.problemStatement,
    proposedSolution: validation.data.proposedSolution,
    solution: validation.data.proposedSolution,
    valueProposition: validation.data.proposedSolution,
    sharedWithMentor: validation.data.sharedWithMentor,
    shared_with_mentors: validation.data.sharedWithMentor,
    mentorReviewStatus: validation.data.sharedWithMentor ? 'pending_review' : 'not_shared',
    createdAt: now,
    updatedAt: now,
  };

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Created idea "${newIdea.title}"${newIdea.sharedWithMentor ? ' and shared for mentor review' : ''}.`,
    createdAt: now,
    read: false,
    ideaId: newIdea.id,
    userId: session.id,
  };

  return {
    ...store,
    ideas: [newIdea, ...store.ideas],
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function updateIdeaRecord(
  store: VentureCheckStore,
  ideaId: string,
  input: IdeaFormInput,
  session?: UserSession,
): VentureCheckStore {
  const target = store.ideas.find((idea) => idea.id === ideaId);
  if (!target) return store;

  const validation = validateIdea(input, {
    session,
    existingIdeas: store.ideas,
    editingIdeaId: ideaId,
  });
  if (!validation.ok) {
    return store;
  }

  const now = new Date().toISOString();
  const updatedTitle = validation.data.title;

  const updatedIdeas = store.ideas.map((idea) => {
    if (idea.id !== ideaId) return idea;

    let nextReviewStatus = idea.mentorReviewStatus;
    if (!validation.data.sharedWithMentor) {
      nextReviewStatus = 'not_shared';
    } else if (idea.mentorReviewStatus === 'not_shared') {
      nextReviewStatus = 'pending_review';
    }

    return {
      ...idea,
      owner_id: idea.ownerId || idea.owner_id,
      title: updatedTitle,
      targetAudience: validation.data.targetAudience,
      audience: validation.data.targetAudience,
      problemStatement: validation.data.problemStatement,
      problem: validation.data.problemStatement,
      proposedSolution: validation.data.proposedSolution,
      solution: validation.data.proposedSolution,
      valueProposition: validation.data.proposedSolution,
      sharedWithMentor: validation.data.sharedWithMentor,
      shared_with_mentors: validation.data.sharedWithMentor,
      mentorReviewStatus: nextReviewStatus,
      updatedAt: now,
    };
  });

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Updated idea "${updatedTitle}".`,
    createdAt: now,
    read: false,
    ideaId,
    userId: target.ownerId,
  };

  return {
    ...store,
    ideas: updatedIdeas,
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function toggleIdeaSharingRecord(
  store: VentureCheckStore,
  ownerId: string,
  ideaId: string,
  session?: UserSession,
): VentureCheckStore {
  if (session && session.role !== 'student_founder') return store;
  const effectiveOwnerId = session ? session.id : ownerId;
  const target = store.ideas.find(
    (idea) =>
      idea.id === ideaId && (idea.ownerId || idea.owner_id) === effectiveOwnerId,
  );
  if (!target) return store;

  const now = new Date().toISOString();
  const nextShared = !(target.shared_with_mentors || target.sharedWithMentor);
  const nextReviewStatus: StartupIdea['mentorReviewStatus'] = nextShared
    ? target.mentorReviewStatus === 'reviewed'
      ? 'reviewed'
      : 'pending_review'
    : 'not_shared';

  const updatedIdeas = store.ideas.map((idea) =>
    idea.id === ideaId
      ? {
          ...idea,
          sharedWithMentor: nextShared,
          shared_with_mentors: nextShared,
          mentorReviewStatus: nextReviewStatus,
          updatedAt: now,
        }
      : idea,
  );

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: nextShared
      ? `Shared "${target.title}" with Entrepreneurship Mentors.`
      : `Stopped sharing "${target.title}" with Entrepreneurship Mentors.`,
    createdAt: now,
    read: false,
    ideaId,
    userId: target.ownerId,
  };

  return {
    ...store,
    ideas: updatedIdeas,
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function deleteIdeaAndRelatedRecords(
  store: VentureCheckStore,
  ideaId: string,
  session?: UserSession,
): VentureCheckStore {
  const target = store.ideas.find((idea) => idea.id === ideaId);
  if (session && !isIdeaOwnedBySession(target, session)) {
    return store;
  }
  const now = new Date().toISOString();

  const notification: ActivityNotification | null = target
    ? {
        id: generateId('notif'),
        message: `Deleted idea "${target.title}" and its linked validation records.`,
        createdAt: now,
        read: false,
        userId: target.ownerId,
      }
    : null;

  return {
    ...store,
    ideas: store.ideas.filter((idea) => idea.id !== ideaId),
    assumptions: store.assumptions.filter((a) => (a.idea_id || a.ideaId) !== ideaId),
    interviewQuestions: store.interviewQuestions.filter(
      (q) => (q.idea_id || q.ideaId) !== ideaId,
    ),
    experiments: store.experiments.filter((e) => (e.idea_id || e.ideaId) !== ideaId),
    feedbacks: store.feedbacks.filter((f) => f.idea_id !== ideaId),
    notifications: notification
      ? [notification, ...store.notifications.filter((n) => n.ideaId !== ideaId)].slice(0, 20)
      : store.notifications.filter((n) => n.ideaId !== ideaId),
  };
}

export function createAssumptionRecord(
  store: VentureCheckStore,
  input: AssumptionFormInput,
  session?: UserSession,
): VentureCheckStore {
  const validation = validateAssumption(input, {
    session,
    ideas: store.ideas,
    existingAssumptions: store.assumptions,
  });
  if (!validation.ok) {
    return store;
  }

  const targetIdea = store.ideas.find((idea) => idea.id === validation.data.ideaId);
  if (!targetIdea) {
    return store;
  }

  const now = new Date().toISOString();
  const newAssumption: Assumption = {
    id: generateId('assump'),
    ideaId: targetIdea.id,
    idea_id: targetIdea.id,
    statement: validation.data.text,
    text: validation.data.text,
    category: 'desirability',
    riskLevel: validation.data.risk,
    risk: validation.data.risk,
    status: 'untested',
    createdAt: now,
    updatedAt: now,
  };

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Added ${validation.data.risk}-risk assumption to "${targetIdea.title}".`,
    createdAt: now,
    read: false,
    ideaId: targetIdea.id,
    userId: targetIdea.ownerId,
  };

  return {
    ...store,
    assumptions: [newAssumption, ...store.assumptions],
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function updateAssumptionRecord(
  store: VentureCheckStore,
  assumptionId: string,
  input: { text: string; risk: AssumptionRiskLevel },
  session?: UserSession,
): VentureCheckStore {
  const target = store.assumptions.find((a) => a.id === assumptionId);
  if (!target) {
    return store;
  }

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (!parentIdea) {
    return store;
  }

  const validation = validateAssumption(
    { ideaId: parentIdea.id, text: input.text, risk: input.risk },
    {
      session,
      ideas: store.ideas,
      existingAssumptions: store.assumptions,
      editingAssumptionId: assumptionId,
    },
  );
  if (!validation.ok) {
    return store;
  }

  const now = new Date().toISOString();
  const updatedAssumptions = store.assumptions.map((assumption) => {
    if (assumption.id !== assumptionId) return assumption;
    return {
      ...assumption,
      statement: validation.data.text,
      text: validation.data.text,
      riskLevel: validation.data.risk,
      risk: validation.data.risk,
      updatedAt: now,
    };
  });

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Updated assumption for "${parentIdea.title}".`,
    createdAt: now,
    read: false,
    ideaId: parentIdea.id,
    userId: parentIdea.ownerId,
  };

  return {
    ...store,
    assumptions: updatedAssumptions,
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function deleteAssumptionRecord(
  store: VentureCheckStore,
  assumptionId: string,
  session?: UserSession,
): VentureCheckStore {
  const target = store.assumptions.find((a) => a.id === assumptionId);
  if (!target) return store;

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (session && !isIdeaOwnedBySession(parentIdea, session)) {
    return store;
  }

  const now = new Date().toISOString();
  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: parentIdea
      ? `Deleted an assumption from "${parentIdea.title}".`
      : 'Deleted an assumption.',
    createdAt: now,
    read: false,
    ideaId: parentIdea?.id,
    userId: parentIdea?.ownerId,
  };

  return {
    ...store,
    assumptions: store.assumptions.filter((a) => a.id !== assumptionId),
    experiments: store.experiments.map((e) =>
      e.assumption_id === assumptionId ? { ...e, assumption_id: '' } : e,
    ),
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function sortInterviewQuestions(
  questions: InterviewQuestion[],
): InterviewQuestion[] {
  return [...questions].sort((a, b) => {
    if (a.sequence !== b.sequence) {
      return a.sequence - b.sequence;
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export function findInterviewQuestionByIdeaAndText(
  store: VentureCheckStore,
  ideaId: string,
  question: string,
): InterviewQuestion | undefined {
  const normalizedTarget = question.trim().toLowerCase();
  return store.interviewQuestions.find(
    (q) =>
      (q.idea_id || q.ideaId) === ideaId &&
      q.question.trim().toLowerCase() === normalizedTarget,
  );
}

export function findExperimentByIdeaAndSignature(
  store: VentureCheckStore,
  ideaId: string,
  hypothesis: string,
  method: string,
): Experiment | undefined {
  const normHypothesis = hypothesis.trim().toLowerCase();
  const normMethod = method.trim().toLowerCase();
  return store.experiments.find(
    (e) =>
      (e.idea_id || e.ideaId) === ideaId &&
      e.hypothesis.trim().toLowerCase() === normHypothesis &&
      e.method.trim().toLowerCase() === normMethod,
  );
}

export function createInterviewQuestionRecord(
  store: VentureCheckStore,
  input: InterviewQuestionFormInput,
  session?: UserSession,
): VentureCheckStore {
  const validation = validateInterview(input, {
    session,
    ideas: store.ideas,
    existingQuestions: store.interviewQuestions,
  });
  if (!validation.ok) {
    return store;
  }

  const targetIdea = store.ideas.find((idea) => idea.id === validation.data.ideaId);
  if (!targetIdea) {
    return store;
  }

  const now = new Date().toISOString();
  const newQuestion: InterviewQuestion = {
    id: generateId('iq'),
    ideaId: targetIdea.id,
    idea_id: targetIdea.id,
    question: validation.data.question,
    category: validation.data.category,
    sequence: validation.data.sequence,
    status: 'Not Asked',
    createdAt: now,
    updatedAt: now,
  };

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Added interview question #${validation.data.sequence} to "${targetIdea.title}".`,
    createdAt: now,
    read: false,
    ideaId: targetIdea.id,
    userId: targetIdea.ownerId,
  };

  return {
    ...store,
    interviewQuestions: [...store.interviewQuestions, newQuestion],
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function updateInterviewQuestionRecord(
  store: VentureCheckStore,
  questionId: string,
  input: {
    question: string;
    category: InterviewQuestionCategory;
    sequence: number;
  },
  session?: UserSession,
): VentureCheckStore {
  const target = store.interviewQuestions.find((q) => q.id === questionId);
  if (!target) {
    return store;
  }

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (!parentIdea) {
    return store;
  }

  const validation = validateInterview(
    {
      ideaId: parentIdea.id,
      question: input.question,
      category: input.category,
      sequence: input.sequence,
    },
    {
      session,
      ideas: store.ideas,
      existingQuestions: store.interviewQuestions,
      editingQuestionId: questionId,
    },
  );
  if (!validation.ok) {
    return store;
  }

  const now = new Date().toISOString();
  const updatedQuestions = store.interviewQuestions.map((q) => {
    if (q.id !== questionId) return q;
    return {
      ...q,
      question: validation.data.question,
      category: validation.data.category,
      sequence: validation.data.sequence,
      updatedAt: now,
    };
  });

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Updated interview question for "${parentIdea.title}".`,
    createdAt: now,
    read: false,
    ideaId: parentIdea.id,
    userId: parentIdea.ownerId,
  };

  return {
    ...store,
    interviewQuestions: updatedQuestions,
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function toggleInterviewQuestionStatusRecord(
  store: VentureCheckStore,
  questionId: string,
  nextStatus?: InterviewQuestionStatus,
  session?: UserSession,
): VentureCheckStore {
  const target = store.interviewQuestions.find((q) => q.id === questionId);
  if (!target) return store;

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (session && !isIdeaOwnedBySession(parentIdea, session)) {
    return store;
  }

  const resolvedStatus: InterviewQuestionStatus =
    nextStatus ?? (target.status === 'Asked' ? 'Not Asked' : 'Asked');
  if (resolvedStatus === target.status) return store;

  const now = new Date().toISOString();
  const updatedQuestions = store.interviewQuestions.map((q) =>
    q.id === questionId ? { ...q, status: resolvedStatus, updatedAt: now } : q,
  );

  return {
    ...store,
    interviewQuestions: updatedQuestions,
  };
}

export function reorderInterviewQuestionRecord(
  store: VentureCheckStore,
  questionId: string,
  direction: 'up' | 'down',
  session?: UserSession,
): VentureCheckStore {
  const target = store.interviewQuestions.find((q) => q.id === questionId);
  if (!target) return store;

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (session && !isIdeaOwnedBySession(parentIdea, session)) {
    return store;
  }

  const ideaQuestions = sortInterviewQuestions(
    store.interviewQuestions.filter((q) => (q.idea_id || q.ideaId) === parentIdeaId),
  );

  const currentIndex = ideaQuestions.findIndex((q) => q.id === questionId);
  if (currentIndex === -1) return store;

  const swapIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  if (swapIndex < 0 || swapIndex >= ideaQuestions.length) {
    return store;
  }

  const reordered = [...ideaQuestions];
  const [moved] = reordered.splice(currentIndex, 1);
  reordered.splice(swapIndex, 0, moved);

  const now = new Date().toISOString();
  const sequenceById = new Map<string, number>();
  reordered.forEach((item, index) => {
    sequenceById.set(item.id, index + 1);
  });

  const updatedQuestions = store.interviewQuestions.map((q) => {
    const nextSeq = sequenceById.get(q.id);
    if (nextSeq === undefined) return q;
    return {
      ...q,
      sequence: nextSeq,
      updatedAt: q.id === questionId || q.id === ideaQuestions[swapIndex].id ? now : q.updatedAt,
    };
  });

  return {
    ...store,
    interviewQuestions: updatedQuestions,
  };
}

export function deleteInterviewQuestionRecord(
  store: VentureCheckStore,
  questionId: string,
  session?: UserSession,
): VentureCheckStore {
  const target = store.interviewQuestions.find((q) => q.id === questionId);
  if (!target) return store;

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (session && !isIdeaOwnedBySession(parentIdea, session)) {
    return store;
  }

  const now = new Date().toISOString();
  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: parentIdea
      ? `Deleted an interview question from "${parentIdea.title}".`
      : 'Deleted an interview question.',
    createdAt: now,
    read: false,
    ideaId: parentIdea?.id,
    userId: parentIdea?.ownerId,
  };

  return {
    ...store,
    interviewQuestions: store.interviewQuestions.filter((q) => q.id !== questionId),
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function createExperimentRecord(
  store: VentureCheckStore,
  input: ExperimentFormInput,
  session?: UserSession,
): VentureCheckStore {
  const validation = validateExperiment(input, {
    session,
    ideas: store.ideas,
    assumptions: store.assumptions,
  });
  if (!validation.ok) {
    return store;
  }

  const targetIdea = store.ideas.find((idea) => idea.id === validation.data.ideaId);
  if (!targetIdea) {
    return store;
  }

  const now = new Date().toISOString();
  const newExperiment: Experiment = {
    id: generateId('exp'),
    ideaId: targetIdea.id,
    idea_id: targetIdea.id,
    title: validation.data.title,
    hypothesis: validation.data.hypothesis,
    method: validation.data.method,
    result: validation.data.result,
    assumption_id: validation.data.assumption_id,
    status: 'Planned',
    learnings: '',
    outcomeAssessment: 'Not Evaluated',
    createdAt: now,
    updatedAt: now,
  };

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Planned experiment "${validation.data.title}" for "${targetIdea.title}".`,
    createdAt: now,
    read: false,
    ideaId: targetIdea.id,
    userId: targetIdea.ownerId,
  };

  return {
    ...store,
    experiments: [newExperiment, ...store.experiments],
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function updateExperimentRecord(
  store: VentureCheckStore,
  experimentId: string,
  input: ExperimentUpdateInput,
  session?: UserSession,
): VentureCheckStore {
  const target = store.experiments.find((e) => e.id === experimentId);
  if (!target) {
    return store;
  }

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (!parentIdea) {
    return store;
  }

  const validation = validateExperiment(
    {
      ideaId: parentIdea.id,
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
      ideas: store.ideas,
      assumptions: store.assumptions,
    },
  );
  if (!validation.ok) {
    return store;
  }

  const now = new Date().toISOString();
  const updatedExperiments = store.experiments.map((exp) => {
    if (exp.id !== experimentId) return exp;
    return {
      ...exp,
      title: validation.data.title,
      hypothesis: validation.data.hypothesis,
      method: validation.data.method,
      assumption_id: validation.data.assumption_id,
      result: validation.data.result,
      learnings:
        input.learnings !== undefined
          ? (validation.data.learnings ?? '')
          : exp.learnings ?? '',
      outcomeAssessment:
        input.outcomeAssessment ?? exp.outcomeAssessment ?? 'Not Evaluated',
      status: validation.data.status ?? input.status,
      updatedAt: now,
    };
  });

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Updated experiment "${validation.data.title}" for "${parentIdea.title}".`,
    createdAt: now,
    read: false,
    ideaId: parentIdea.id,
    userId: parentIdea.ownerId,
  };

  return {
    ...store,
    experiments: updatedExperiments,
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function updateExperimentStatusRecord(
  store: VentureCheckStore,
  experimentId: string,
  status: ExperimentStatus,
  session?: UserSession,
): VentureCheckStore {
  const target = store.experiments.find((e) => e.id === experimentId);
  if (!target || target.status === status) return store;

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (session && !isIdeaOwnedBySession(parentIdea, session)) {
    return store;
  }

  const now = new Date().toISOString();
  const updatedExperiments = store.experiments.map((exp) =>
    exp.id === experimentId ? { ...exp, status, updatedAt: now } : exp,
  );

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Marked experiment "${target.title}" as ${status}.`,
    createdAt: now,
    read: false,
    ideaId: parentIdeaId,
    userId: parentIdea?.ownerId,
  };

  return {
    ...store,
    experiments: updatedExperiments,
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function deleteExperimentRecord(
  store: VentureCheckStore,
  experimentId: string,
  session?: UserSession,
): VentureCheckStore {
  const target = store.experiments.find((e) => e.id === experimentId);
  if (!target) return store;

  const parentIdeaId = target.idea_id || target.ideaId;
  const parentIdea = store.ideas.find((idea) => idea.id === parentIdeaId);
  if (session && !isIdeaOwnedBySession(parentIdea, session)) {
    return store;
  }

  const now = new Date().toISOString();
  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: parentIdea
      ? `Deleted experiment "${target.title}" from "${parentIdea.title}".`
      : `Deleted experiment "${target.title}".`,
    createdAt: now,
    read: false,
    ideaId: parentIdea?.id,
    userId: parentIdea?.ownerId,
  };

  return {
    ...store,
    experiments: store.experiments.filter((e) => e.id !== experimentId),
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function createMentorFeedbackRecord(
  store: VentureCheckStore,
  session: UserSession,
  input: MentorFeedbackFormInput,
): VentureCheckStore {
  const validation = validateMentorFeedback(input, {
    session,
    ideas: store.ideas,
  });
  if (!validation.ok) {
    return store;
  }

  const targetIdea = store.ideas.find((idea) => idea.id === validation.data.idea_id);
  if (!targetIdea) {
    return store;
  }

  const now = new Date().toISOString();
  const newFeedback: MentorFeedback = {
    id: generateId('fb'),
    idea_id: targetIdea.id,
    mentor_id: session.id,
    mentorName: session.name,
    title: validation.data.title,
    category: validation.data.category,
    message: validation.data.message,
    created_at: now,
    updated_at: now,
  };

  // Submitting mentor feedback marks the idea reviewed if it was pending review
  const updatedIdeas = store.ideas.map((idea) =>
    idea.id === targetIdea.id
      ? {
          ...idea,
          mentorReviewStatus: 'reviewed' as const,
          updatedAt: now,
        }
      : idea,
  );

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `${session.name} submitted mentor feedback "${validation.data.title}" on "${targetIdea.title}".`,
    createdAt: now,
    read: false,
    ideaId: targetIdea.id,
  };

  return {
    ...store,
    ideas: updatedIdeas,
    feedbacks: [newFeedback, ...store.feedbacks],
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function updateMentorFeedbackRecord(
  store: VentureCheckStore,
  session: UserSession,
  feedbackId: string,
  input: {
    title: string;
    category: MentorFeedbackCategory;
    message: string;
  },
): VentureCheckStore {
  const target = store.feedbacks.find((f) => f.id === feedbackId);
  if (!target || target.mentor_id !== session.id) {
    return store;
  }

  const validation = validateMentorFeedback(
    {
      idea_id: target.idea_id,
      title: input.title,
      category: input.category,
      message: input.message,
    },
    {
      session,
      ideas: store.ideas,
    },
  );
  if (!validation.ok) {
    return store;
  }

  const targetIdea = store.ideas.find((idea) => idea.id === target.idea_id);
  if (!targetIdea) {
    return store;
  }

  const now = new Date().toISOString();
  const updatedFeedbacks = store.feedbacks.map((fb) =>
    fb.id === feedbackId
      ? {
          ...fb,
          title: validation.data.title,
          category: validation.data.category,
          message: validation.data.message,
          updated_at: now,
        }
      : fb,
  );

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Updated mentor feedback "${validation.data.title}" on "${targetIdea.title}".`,
    createdAt: now,
    read: false,
    ideaId: targetIdea.id,
  };

  return {
    ...store,
    feedbacks: updatedFeedbacks,
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function deleteMentorFeedbackRecord(
  store: VentureCheckStore,
  session: UserSession,
  feedbackId: string,
): VentureCheckStore {
  if (session.role !== 'entrepreneurship_mentor') {
    return store;
  }

  const target = store.feedbacks.find((f) => f.id === feedbackId);
  if (!target || target.mentor_id !== session.id) {
    return store;
  }

  const targetIdea = store.ideas.find((idea) => idea.id === target.idea_id);
  const now = new Date().toISOString();

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: targetIdea
      ? `Removed mentor feedback "${target.title}" from "${targetIdea.title}".`
      : `Removed mentor feedback "${target.title}".`,
    createdAt: now,
    read: false,
    ideaId: targetIdea?.id,
  };

  return {
    ...store,
    feedbacks: store.feedbacks.filter((f) => f.id !== feedbackId),
    notifications: [notification, ...store.notifications].slice(0, 20),
  };
}

export function generateSupportReferenceNumber(existing: SupportRequest[]): string {
  const existingRefs = new Set(existing.map((r) => r.referenceNumber));
  const year = new Date().getFullYear().toString().slice(-2);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const candidate = `VC-${year}-${code}`;
    if (!existingRefs.has(candidate)) {
      return candidate;
    }
  }
  return `VC-${year}-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

export function getSupportRequestsForUser(
  store: VentureCheckStore,
  ownerId: string,
): SupportRequest[] {
  if (!ownerId) return [];
  return store.supportRequests
    .filter((req) => req.owner_id === ownerId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function createSupportRequestRecord(
  store: VentureCheckStore,
  session: UserSession,
  input: SupportRequestFormInput,
): { store: VentureCheckStore; request: SupportRequest | null } {
  const validation = validateSupportRequest(input, { session });
  if (!validation.ok) {
    return { store, request: null };
  }

  const now = new Date().toISOString();
  const referenceNumber = generateSupportReferenceNumber(store.supportRequests);
  const newRequest: SupportRequest = {
    id: generateId('sup'),
    owner_id: session.id,
    referenceNumber,
    fullName: validation.data.fullName,
    email: validation.data.email,
    userRole: validation.data.userRole,
    category: validation.data.category,
    subject: validation.data.subject,
    description: validation.data.description,
    status: 'Submitted',
    created_at: now,
  };

  const notification: ActivityNotification = {
    id: generateId('notif'),
    message: `Saved support request ${referenceNumber}: "${validation.data.subject}".`,
    createdAt: now,
    read: false,
    userId: session.id,
  };

  return {
    store: {
      ...store,
      supportRequests: [newRequest, ...store.supportRequests],
      notifications: [notification, ...store.notifications].slice(0, 20),
    },
    request: newRequest,
  };
}
