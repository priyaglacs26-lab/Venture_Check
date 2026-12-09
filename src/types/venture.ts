export type UserRole = 'student_founder' | 'entrepreneurship_mentor';
export type AccountType = 'registered' | 'guest';

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  password: string; // Stored locally for demo authentication only
  role: UserRole;
  createdAt: string;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  accountType: AccountType;
}

export type AvatarPresetId =
  | 'indigo_compass'
  | 'coral_spark'
  | 'emerald_growth'
  | 'violet_craft'
  | 'amber_mentor'
  | 'navy_rocket';

export interface ProfileNotificationPreferences {
  ideaUpdates: boolean;
  mentorFeedbackAlerts: boolean;
  validationReminders: boolean;
}

export interface UserProfileData {
  userId: string;
  avatarPreset: AvatarPresetId;
  customAvatarDataUrl?: string;
  bio: string;
  areaOfInterest: string;
  organization: string;
  interests: string[];
  goals: string;
  notificationPrefs: ProfileNotificationPreferences;
  updatedAt: string;
}

export type AppRouteId =
  | 'dashboard'
  | 'my-ideas'
  | 'idea-details'
  | 'idea-canvas'
  | 'assumptions'
  | 'interview-plan'
  | 'experiments'
  | 'shared-ideas'
  | 'mentor-review'
  | 'feedback'
  | 'profile'
  | 'help';

export interface NavigationItem {
  id: AppRouteId;
  label: string;
  description: string;
  isReady: boolean;
}

export interface StartupIdea {
  id: string;
  ownerId: string;
  owner_id: string;
  ownerName: string;
  title: string;
  targetAudience: string;
  audience: string;
  problemStatement: string;
  problem: string;
  proposedSolution: string;
  solution: string;
  valueProposition?: string;
  sharedWithMentor: boolean;
  shared_with_mentors: boolean;
  mentorReviewStatus: 'not_shared' | 'pending_review' | 'reviewed';
  createdAt: string;
  updatedAt: string;
}

export type AssumptionRiskLevel = 'high' | 'medium' | 'low';

export interface Assumption {
  id: string;
  ideaId: string;
  idea_id: string;
  statement: string;
  text: string;
  category: 'desirability' | 'viability' | 'feasibility';
  riskLevel: AssumptionRiskLevel;
  risk: AssumptionRiskLevel;
  status: 'untested' | 'validated' | 'invalidated';
  createdAt: string;
  updatedAt?: string;
}

export interface AssumptionFormInput {
  ideaId: string;
  text: string;
  risk: AssumptionRiskLevel;
}

export type InterviewQuestionCategory =
  | 'Problem Understanding'
  | 'Current Behaviour'
  | 'Existing Alternatives'
  | 'Customer Needs'
  | 'Solution Feedback';

export type InterviewQuestionStatus = 'Not Asked' | 'Asked';

export interface InterviewQuestion {
  id: string;
  ideaId: string;
  idea_id: string;
  question: string;
  category: InterviewQuestionCategory;
  sequence: number;
  status: InterviewQuestionStatus;
  targetSegment?: string;
  purpose?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface InterviewQuestionFormInput {
  ideaId: string;
  question: string;
  category: InterviewQuestionCategory;
  sequence: number;
}

export type ExperimentStatus = 'Planned' | 'In Progress' | 'Completed';

export type ExperimentOutcomeAssessment =
  | 'Not Evaluated'
  | 'Supports Hypothesis'
  | 'Challenges Hypothesis'
  | 'Inconclusive';

export interface Experiment {
  id: string;
  ideaId: string;
  idea_id: string;
  title: string;
  hypothesis: string;
  method: string;
  result: string;
  assumption_id: string;
  status: ExperimentStatus;
  learnings?: string;
  outcomeAssessment?: ExperimentOutcomeAssessment;
  successMetric?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ExperimentFormInput {
  ideaId: string;
  title: string;
  hypothesis: string;
  method: string;
  assumption_id: string;
  result: string;
}

export interface ExperimentUpdateInput {
  title: string;
  hypothesis: string;
  method: string;
  assumption_id: string;
  result: string;
  learnings?: string;
  outcomeAssessment?: ExperimentOutcomeAssessment;
  status: ExperimentStatus;
}

export type MentorFeedbackCategory =
  | 'Problem Validation'
  | 'Target Audience'
  | 'Proposed Solution'
  | 'Assumptions'
  | 'Customer Interviews'
  | 'Experiments'
  | 'General Suggestions';

export interface MentorFeedback {
  id: string;
  idea_id: string;
  mentor_id: string;
  mentorName: string;
  title: string;
  category: MentorFeedbackCategory;
  message: string;
  created_at: string;
  updated_at?: string;
}

export interface MentorFeedbackFormInput {
  idea_id: string;
  title: string;
  category: MentorFeedbackCategory;
  message: string;
}

export interface ActivityNotification {
  id: string;
  message: string;
  createdAt: string;
  read: boolean;
  ideaId?: string;
  userId?: string;
}

export interface IdeaWithCounts extends StartupIdea {
  assumptionsCount: number;
  interviewQuestionsCount: number;
  experimentsCount: number;
  feedbackCount: number;
}

export interface DashboardStats {
  totalIdeas: number;
  totalAssumptions: number;
  totalInterviewQuestions: number;
  totalExperiments: number;
}

export interface MentorDashboardStats {
  sharedIdeasCount: number;
  pendingReviewCount: number;
  reviewedCount: number;
  feedbackProvidedCount: number;
  sharedExperimentsCount: number;
}

export interface IdeaFormInput {
  title: string;
  targetAudience: string;
  problemStatement: string;
  proposedSolution: string;
  sharedWithMentor: boolean;
}

export type SupportIssueCategory =
  | 'Account/Login Issue'
  | 'Idea Management'
  | 'Assumptions'
  | 'Interview Plan'
  | 'Experiments'
  | 'AI Assistance'
  | 'Mentor Feedback'
  | 'Technical Issue'
  | 'Other';

export type SupportRequestStatus = 'Submitted' | 'In Progress' | 'Resolved';

export interface SupportRequest {
  id: string;
  owner_id: string;
  referenceNumber: string;
  fullName: string;
  email: string;
  userRole: UserRole;
  category: SupportIssueCategory;
  subject: string;
  description: string;
  status: SupportRequestStatus;
  created_at: string;
}

export interface SupportRequestFormInput {
  fullName: string;
  email: string;
  userRole: UserRole;
  category: SupportIssueCategory;
  subject: string;
  description: string;
}

export interface VentureCheckStore {
  users: RegisteredUser[];
  ideas: StartupIdea[];
  assumptions: Assumption[];
  interviewQuestions: InterviewQuestion[];
  experiments: Experiment[];
  feedbacks: MentorFeedback[];
  notifications: ActivityNotification[];
  supportRequests: SupportRequest[];
}
