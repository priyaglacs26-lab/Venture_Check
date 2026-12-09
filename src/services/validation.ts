import {
  Assumption,
  AssumptionFormInput,
  AssumptionRiskLevel,
  ExperimentFormInput,
  ExperimentOutcomeAssessment,
  ExperimentStatus,
  ExperimentUpdateInput,
  IdeaFormInput,
  InterviewQuestion,
  InterviewQuestionCategory,
  InterviewQuestionFormInput,
  MentorFeedbackCategory,
  MentorFeedbackFormInput,
  RegisteredUser,
  StartupIdea,
  SupportIssueCategory,
  SupportRequestFormInput,
  SupportRequestStatus,
  UserRole,
  UserSession,
} from '../types/venture';

export const FIELD_LIMITS = {
  IDEA_TITLE_MAX: 100,
  TARGET_AUDIENCE_MAX: 150,
  PROBLEM_STATEMENT_MAX: 1200,
  PROPOSED_SOLUTION_MAX: 1200,
  ASSUMPTION_TEXT_MAX: 500,
  INTERVIEW_QUESTION_MAX: 400,
  EXPERIMENT_TITLE_MAX: 120,
  EXPERIMENT_HYPOTHESIS_MAX: 600,
  EXPERIMENT_METHOD_MAX: 600,
  EXPERIMENT_RESULT_MAX: 1200,
  EXPERIMENT_LEARNINGS_MAX: 800,
  AUTH_NAME_MIN: 2,
  AUTH_NAME_MAX: 80,
  AUTH_EMAIL_MAX: 120,
  AUTH_PASSWORD_MIN: 6,
  AUTH_PASSWORD_MAX: 100,
  FEEDBACK_TITLE_MAX: 120,
  FEEDBACK_MESSAGE_MAX: 1500,
  SUPPORT_NAME_MIN: 2,
  SUPPORT_NAME_MAX: 80,
  SUPPORT_EMAIL_MAX: 120,
  SUPPORT_SUBJECT_MIN: 4,
  SUPPORT_SUBJECT_MAX: 140,
  SUPPORT_DESCRIPTION_MIN: 15,
  SUPPORT_DESCRIPTION_MAX: 2000,
} as const;

export type ValidationResult<T, K extends string = string> =
  | {
      ok: true;
      data: T;
      warning?: string;
    }
  | {
      ok: false;
      errors: Partial<Record<K, string>>;
      message: string;
      warning?: string;
    };

export const VALID_ASSUMPTION_RISKS: readonly AssumptionRiskLevel[] = [
  'low',
  'medium',
  'high',
];

export const VALID_INTERVIEW_CATEGORIES: readonly InterviewQuestionCategory[] = [
  'Problem Understanding',
  'Current Behaviour',
  'Existing Alternatives',
  'Customer Needs',
  'Solution Feedback',
];

export const VALID_EXPERIMENT_STATUSES: readonly ExperimentStatus[] = [
  'Planned',
  'In Progress',
  'Completed',
];

export const VALID_OUTCOME_ASSESSMENTS: readonly ExperimentOutcomeAssessment[] = [
  'Not Evaluated',
  'Supports Hypothesis',
  'Challenges Hypothesis',
  'Inconclusive',
];

export const VALID_FEEDBACK_CATEGORIES: readonly MentorFeedbackCategory[] = [
  'Problem Validation',
  'Target Audience',
  'Proposed Solution',
  'Assumptions',
  'Customer Interviews',
  'Experiments',
  'General Suggestions',
];

export const VALID_SUPPORT_CATEGORIES: readonly SupportIssueCategory[] = [
  'Account/Login Issue',
  'Idea Management',
  'Assumptions',
  'Interview Plan',
  'Experiments',
  'AI Assistance',
  'Mentor Feedback',
  'Technical Issue',
  'Other',
];

export const VALID_SUPPORT_STATUSES: readonly SupportRequestStatus[] = [
  'Submitted',
  'In Progress',
  'Resolved',
];

export function normalizeSingleLine(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeMultiline(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim().replace(/[ \t]+/g, ' '))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidUserRole(role: unknown): role is UserRole {
  return role === 'student_founder' || role === 'entrepreneurship_mentor';
}

export function isIdeaOwnedBySession(
  idea: StartupIdea | undefined | null,
  session?: UserSession | null,
): boolean {
  if (!idea || !session) return false;
  if (!session.id || session.role !== 'student_founder') return false;
  return (idea.ownerId || idea.owner_id) === session.id;
}

export function isIdeaSharedWithMentors(
  idea: StartupIdea | undefined | null,
): boolean {
  if (!idea) return false;
  return Boolean(idea.shared_with_mentors || idea.sharedWithMentor);
}

// ---------------------------------------------------------------------------
// 1. Idea Validation
// ---------------------------------------------------------------------------
export type IdeaFieldKey =
  | 'title'
  | 'targetAudience'
  | 'problemStatement'
  | 'proposedSolution'
  | 'form';

export function validateIdea(
  input: IdeaFormInput,
  context?: {
    session?: UserSession | null;
    existingIdeas?: StartupIdea[];
    editingIdeaId?: string;
  },
): ValidationResult<IdeaFormInput, IdeaFieldKey> {
  const errors: Partial<Record<IdeaFieldKey, string>> = {};

  if (context?.session !== undefined) {
    if (!context.session || !context.session.id) {
      return {
        ok: false,
        errors: { form: 'You must be signed in with a valid owner account to save an idea.' },
        message: 'You must be signed in with a valid owner account to save an idea.',
      };
    }
    if (context.session.role !== 'student_founder') {
      return {
        ok: false,
        errors: {
          form: 'Entrepreneurship Mentors cannot create or modify founder startup ideas.',
        },
        message: 'Entrepreneurship Mentors cannot create or modify founder startup ideas.',
      };
    }
    if (context.editingIdeaId && context.existingIdeas) {
      const targetIdea = context.existingIdeas.find(
        (idea) => idea.id === context.editingIdeaId,
      );
      if (!targetIdea) {
        return {
          ok: false,
          errors: { form: 'The selected startup idea could not be found.' },
          message: 'The selected startup idea could not be found.',
        };
      }
      if ((targetIdea.ownerId || targetIdea.owner_id) !== context.session.id) {
        return {
          ok: false,
          errors: { form: 'You can only edit startup ideas belonging to your own account.' },
          message: 'You can only edit startup ideas belonging to your own account.',
        };
      }
    }
  }

  const cleanTitle = normalizeSingleLine(input.title ?? '');
  const cleanAudience = normalizeSingleLine(input.targetAudience ?? '');
  const cleanProblem = normalizeMultiline(input.problemStatement ?? '');
  const cleanSolution = normalizeMultiline(input.proposedSolution ?? '');

  if (!cleanTitle) {
    errors.title = 'Idea title is required.';
  } else if (cleanTitle.length > FIELD_LIMITS.IDEA_TITLE_MAX) {
    errors.title = `Idea title must be ${FIELD_LIMITS.IDEA_TITLE_MAX} characters or fewer.`;
  }

  if (!cleanAudience) {
    errors.targetAudience = 'Target audience is required.';
  } else if (cleanAudience.length > FIELD_LIMITS.TARGET_AUDIENCE_MAX) {
    errors.targetAudience = `Target audience must be ${FIELD_LIMITS.TARGET_AUDIENCE_MAX} characters or fewer.`;
  }

  if (!cleanProblem) {
    errors.problemStatement = 'Problem statement is required.';
  } else if (cleanProblem.length > FIELD_LIMITS.PROBLEM_STATEMENT_MAX) {
    errors.problemStatement = `Problem statement must be ${FIELD_LIMITS.PROBLEM_STATEMENT_MAX} characters or fewer.`;
  }

  if (!cleanSolution) {
    errors.proposedSolution = 'Proposed solution is required.';
  } else if (cleanSolution.length > FIELD_LIMITS.PROPOSED_SOLUTION_MAX) {
    errors.proposedSolution = `Proposed solution must be ${FIELD_LIMITS.PROPOSED_SOLUTION_MAX} characters or fewer.`;
  }

  const firstError =
    errors.title ||
    errors.targetAudience ||
    errors.problemStatement ||
    errors.proposedSolution ||
    errors.form;

  if (firstError) {
    return {
      ok: false,
      errors,
      message: firstError,
    };
  }

  return {
    ok: true,
    data: {
      title: cleanTitle,
      targetAudience: cleanAudience,
      problemStatement: cleanProblem,
      proposedSolution: cleanSolution,
      sharedWithMentor: Boolean(input.sharedWithMentor),
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Assumption Validation
// ---------------------------------------------------------------------------
export type AssumptionFieldKey = 'ideaId' | 'text' | 'risk' | 'form';

export function validateAssumption(
  input: {
    ideaId: string;
    text: string;
    risk: AssumptionRiskLevel | string;
  },
  context: {
    session?: UserSession | null;
    ideas: StartupIdea[];
    existingAssumptions: Assumption[];
    editingAssumptionId?: string;
  },
): ValidationResult<AssumptionFormInput, AssumptionFieldKey> {
  const errors: Partial<Record<AssumptionFieldKey, string>> = {};

  if (context.session !== undefined) {
    if (!context.session || !context.session.id) {
      return {
        ok: false,
        errors: { form: 'You must be signed in to manage assumptions.' },
        message: 'You must be signed in to manage assumptions.',
      };
    }
    if (context.session.role !== 'student_founder') {
      return {
        ok: false,
        errors: {
          form: 'Entrepreneurship Mentors cannot create or edit founder assumptions.',
        },
        message: 'Entrepreneurship Mentors cannot create or edit founder assumptions.',
      };
    }
  }

  const ideaId = (input.ideaId ?? '').trim();
  const targetIdea = context.ideas.find((idea) => idea.id === ideaId);

  if (!ideaId) {
    errors.ideaId = 'Please select an existing startup idea first.';
  } else if (!targetIdea) {
    errors.ideaId = 'The selected startup idea does not exist.';
  } else if (
    context.session &&
    (targetIdea.ownerId || targetIdea.owner_id) !== context.session.id
  ) {
    errors.ideaId = 'You cannot add or edit assumptions for another founder’s idea.';
  }

  const cleanText = normalizeMultiline(input.text ?? '');
  if (!cleanText) {
    errors.text = 'Assumption description is required.';
  } else if (cleanText.length > FIELD_LIMITS.ASSUMPTION_TEXT_MAX) {
    errors.text = `Assumption description must be ${FIELD_LIMITS.ASSUMPTION_TEXT_MAX} characters or fewer.`;
  }

  const normalizedRisk =
    typeof input.risk === 'string' ? (input.risk.trim().toLowerCase() as AssumptionRiskLevel) : '';
  if (!VALID_ASSUMPTION_RISKS.includes(normalizedRisk as AssumptionRiskLevel)) {
    errors.risk = 'Please select a valid risk level: Low, Medium, or High.';
  }

  // Prevent duplicate assumptions under the same startup idea
  if (!errors.ideaId && !errors.text) {
    const normalizedComparable = normalizeSingleLine(cleanText).toLowerCase();
    const hasDuplicate = context.existingAssumptions.some((item) => {
      if (context.editingAssumptionId && item.id === context.editingAssumptionId) {
        return false;
      }
      if ((item.idea_id || item.ideaId) !== ideaId) {
        return false;
      }
      const existingComparable = normalizeSingleLine(
        item.text || item.statement || '',
      ).toLowerCase();
      return existingComparable === normalizedComparable;
    });

    if (hasDuplicate) {
      errors.text = 'This assumption already exists for the selected startup idea.';
    }
  }

  const firstError = errors.ideaId || errors.text || errors.risk || errors.form;
  if (firstError) {
    return {
      ok: false,
      errors,
      message: firstError,
    };
  }

  return {
    ok: true,
    data: {
      ideaId,
      text: cleanText,
      risk: normalizedRisk as AssumptionRiskLevel,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Interview Plan Validation
// ---------------------------------------------------------------------------
export type InterviewFieldKey =
  | 'ideaId'
  | 'question'
  | 'category'
  | 'sequence'
  | 'form';

export function findDuplicateInterviewQuestion(
  ideaId: string,
  question: string,
  existingQuestions: InterviewQuestion[],
  editingQuestionId?: string,
): InterviewQuestion | null {
  const comparable = normalizeSingleLine(question).toLowerCase();
  if (!ideaId || !comparable) return null;

  return (
    existingQuestions.find((item) => {
      if (editingQuestionId && item.id === editingQuestionId) return false;
      if ((item.idea_id || item.ideaId) !== ideaId) return false;
      return normalizeSingleLine(item.question || '').toLowerCase() === comparable;
    }) ?? null
  );
}

export function validateInterview(
  input: {
    ideaId: string;
    question: string;
    category?: InterviewQuestionCategory;
    sequence?: number | string;
  },
  context: {
    session?: UserSession | null;
    ideas: StartupIdea[];
    existingQuestions: InterviewQuestion[];
    editingQuestionId?: string;
  },
): ValidationResult<InterviewQuestionFormInput, InterviewFieldKey> {
  const errors: Partial<Record<InterviewFieldKey, string>> = {};

  if (context.session !== undefined) {
    if (!context.session || !context.session.id) {
      return {
        ok: false,
        errors: { form: 'You must be signed in to manage interview questions.' },
        message: 'You must be signed in to manage interview questions.',
      };
    }
    if (context.session.role !== 'student_founder') {
      return {
        ok: false,
        errors: {
          form: 'Entrepreneurship Mentors cannot create or modify founder interview questions.',
        },
        message: 'Entrepreneurship Mentors cannot create or modify founder interview questions.',
      };
    }
  }

  const ideaId = (input.ideaId ?? '').trim();
  const targetIdea = context.ideas.find((idea) => idea.id === ideaId);

  if (!ideaId) {
    errors.ideaId = 'Please select an existing startup idea first.';
  } else if (!targetIdea) {
    errors.ideaId = 'The selected startup idea does not exist.';
  } else if (
    context.session &&
    (targetIdea.ownerId || targetIdea.owner_id) !== context.session.id
  ) {
    errors.ideaId = 'You cannot add or edit interview questions for another founder’s idea.';
  }

  const cleanQuestion = normalizeSingleLine(input.question ?? '');
  if (!cleanQuestion) {
    errors.question = 'Interview question is required.';
  } else if (cleanQuestion.length > FIELD_LIMITS.INTERVIEW_QUESTION_MAX) {
    errors.question = `Interview question must be ${FIELD_LIMITS.INTERVIEW_QUESTION_MAX} characters or fewer.`;
  }

  const resolvedCategory: InterviewQuestionCategory =
    input.category && VALID_INTERVIEW_CATEGORIES.includes(input.category)
      ? input.category
      : 'Problem Understanding';

  if (input.category !== undefined && !VALID_INTERVIEW_CATEGORIES.includes(input.category)) {
    errors.category = 'Please choose a valid interview question category.';
  }

  let parsedSequence = 1;
  if (input.sequence !== undefined) {
    const rawSeq =
      typeof input.sequence === 'string' ? input.sequence.trim() : input.sequence;
    const numericSeq = typeof rawSeq === 'string' ? Number(rawSeq) : rawSeq;
    if (
      rawSeq === '' ||
      !Number.isFinite(numericSeq) ||
      !Number.isInteger(numericSeq) ||
      numericSeq < 1
    ) {
      errors.sequence = 'Sequence must be a whole number of 1 or higher.';
    } else {
      parsedSequence = numericSeq;
    }
  }

  const duplicate =
    !errors.ideaId && cleanQuestion
      ? findDuplicateInterviewQuestion(
          ideaId,
          cleanQuestion,
          context.existingQuestions,
          context.editingQuestionId,
        )
      : null;

  if (duplicate && !errors.question) {
    errors.question = `This question already exists in this idea's interview plan (#${duplicate.sequence}). Please enter a different question.`;
  }

  const firstError =
    errors.ideaId || errors.question || errors.category || errors.sequence || errors.form;
  if (firstError) {
    return {
      ok: false,
      errors,
      message: firstError,
    };
  }

  return {
    ok: true,
    data: {
      ideaId,
      question: cleanQuestion,
      category: resolvedCategory,
      sequence: parsedSequence,
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Experiment Validation
// ---------------------------------------------------------------------------
export type ExperimentFieldKey =
  | 'ideaId'
  | 'title'
  | 'hypothesis'
  | 'method'
  | 'result'
  | 'learnings'
  | 'assumption_id'
  | 'form';

export function validateExperiment(
  input: {
    ideaId: string;
    title: string;
    hypothesis: string;
    method: string;
    assumption_id?: string;
    result?: string;
    learnings?: string;
    outcomeAssessment?: ExperimentOutcomeAssessment;
    status?: ExperimentStatus;
  },
  context: {
    session?: UserSession | null;
    ideas: StartupIdea[];
    assumptions?: Assumption[];
  },
): ValidationResult<ExperimentFormInput & Partial<ExperimentUpdateInput>, ExperimentFieldKey> {
  const errors: Partial<Record<ExperimentFieldKey, string>> = {};

  if (context.session !== undefined) {
    if (!context.session || !context.session.id) {
      return {
        ok: false,
        errors: { form: 'You must be signed in to manage experiments.' },
        message: 'You must be signed in to manage experiments.',
      };
    }
    if (context.session.role !== 'student_founder') {
      return {
        ok: false,
        errors: {
          form: 'Entrepreneurship Mentors cannot create or edit founder experiments.',
        },
        message: 'Entrepreneurship Mentors cannot create or edit founder experiments.',
      };
    }
  }

  const ideaId = (input.ideaId ?? '').trim();
  const targetIdea = context.ideas.find((idea) => idea.id === ideaId);

  if (!ideaId) {
    errors.ideaId = 'Please select an existing startup idea first.';
  } else if (!targetIdea) {
    errors.ideaId = 'The selected startup idea does not exist.';
  } else if (
    context.session &&
    (targetIdea.ownerId || targetIdea.owner_id) !== context.session.id
  ) {
    errors.ideaId = 'You cannot add or edit experiments for another founder’s idea.';
  }

  const cleanTitle = normalizeSingleLine(input.title ?? '');
  const cleanHypothesis = normalizeMultiline(input.hypothesis ?? '');
  const cleanMethod = normalizeMultiline(input.method ?? '');
  const cleanResult = normalizeMultiline(input.result ?? '');
  const cleanLearnings = normalizeMultiline(input.learnings ?? '');
  const cleanAssumptionId = (input.assumption_id ?? '').trim();

  if (!cleanTitle) {
    errors.title = 'Experiment title is required.';
  } else if (cleanTitle.length > FIELD_LIMITS.EXPERIMENT_TITLE_MAX) {
    errors.title = `Experiment title must be ${FIELD_LIMITS.EXPERIMENT_TITLE_MAX} characters or fewer.`;
  }

  if (!cleanHypothesis) {
    errors.hypothesis = 'Hypothesis is required.';
  } else if (cleanHypothesis.length > FIELD_LIMITS.EXPERIMENT_HYPOTHESIS_MAX) {
    errors.hypothesis = `Hypothesis must be ${FIELD_LIMITS.EXPERIMENT_HYPOTHESIS_MAX} characters or fewer.`;
  }

  if (!cleanMethod) {
    errors.method = 'Experiment method is required.';
  } else if (cleanMethod.length > FIELD_LIMITS.EXPERIMENT_METHOD_MAX) {
    errors.method = `Experiment method must be ${FIELD_LIMITS.EXPERIMENT_METHOD_MAX} characters or fewer.`;
  }

  // Result is optional because users may plan an experiment before running it
  if (cleanResult.length > FIELD_LIMITS.EXPERIMENT_RESULT_MAX) {
    errors.result = `Experiment result must be ${FIELD_LIMITS.EXPERIMENT_RESULT_MAX} characters or fewer.`;
  }

  if (cleanLearnings.length > FIELD_LIMITS.EXPERIMENT_LEARNINGS_MAX) {
    errors.learnings = `Learnings must be ${FIELD_LIMITS.EXPERIMENT_LEARNINGS_MAX} characters or fewer.`;
  }

  let validatedAssumptionId = '';
  if (cleanAssumptionId && context.assumptions) {
    const linked = context.assumptions.find(
      (a) => a.id === cleanAssumptionId && (a.idea_id || a.ideaId) === ideaId,
    );
    if (!linked) {
      errors.assumption_id = 'Linked assumption does not belong to the selected startup idea.';
    } else {
      validatedAssumptionId = linked.id;
    }
  } else if (cleanAssumptionId) {
    validatedAssumptionId = cleanAssumptionId;
  }

  const resolvedStatus: ExperimentStatus =
    input.status && VALID_EXPERIMENT_STATUSES.includes(input.status)
      ? input.status
      : 'Planned';

  const resolvedAssessment: ExperimentOutcomeAssessment =
    input.outcomeAssessment && VALID_OUTCOME_ASSESSMENTS.includes(input.outcomeAssessment)
      ? input.outcomeAssessment
      : 'Not Evaluated';

  const firstError =
    errors.ideaId ||
    errors.title ||
    errors.hypothesis ||
    errors.method ||
    errors.result ||
    errors.learnings ||
    errors.assumption_id ||
    errors.form;

  if (firstError) {
    return {
      ok: false,
      errors,
      message: firstError,
    };
  }

  return {
    ok: true,
    data: {
      ideaId,
      title: cleanTitle,
      hypothesis: cleanHypothesis,
      method: cleanMethod,
      assumption_id: validatedAssumptionId,
      result: cleanResult,
      learnings: cleanLearnings,
      outcomeAssessment: resolvedAssessment,
      status: resolvedStatus,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Authentication Validation (Sign Up & Login)
// ---------------------------------------------------------------------------
export type SignupFieldKey =
  | 'role'
  | 'name'
  | 'email'
  | 'password'
  | 'confirmPassword'
  | 'form';

export interface ValidatedSignupInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
}

export function validateSignup(
  input: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole | string;
  },
  existingUsers: RegisteredUser[],
): ValidationResult<ValidatedSignupInput, SignupFieldKey> {
  const errors: Partial<Record<SignupFieldKey, string>> = {};

  if (!isValidUserRole(input.role)) {
    errors.role = 'Please select a valid user role: Student Founder or Entrepreneurship Mentor.';
  }

  const cleanName = normalizeSingleLine(input.name ?? '');
  if (!cleanName) {
    errors.name = 'Full name is required.';
  } else if (cleanName.length < FIELD_LIMITS.AUTH_NAME_MIN) {
    errors.name = `Full name must be at least ${FIELD_LIMITS.AUTH_NAME_MIN} characters long.`;
  } else if (cleanName.length > FIELD_LIMITS.AUTH_NAME_MAX) {
    errors.name = `Full name must be ${FIELD_LIMITS.AUTH_NAME_MAX} characters or fewer.`;
  }

  const cleanEmail = (input.email ?? '').trim().toLowerCase();
  if (!cleanEmail) {
    errors.email = 'Email address is required.';
  } else if (cleanEmail.length > FIELD_LIMITS.AUTH_EMAIL_MAX) {
    errors.email = `Email address must be ${FIELD_LIMITS.AUTH_EMAIL_MAX} characters or fewer.`;
  } else if (!isValidEmailFormat(cleanEmail)) {
    errors.email = 'Please enter a valid email address (for example, name@university.edu).';
  } else if (
    existingUsers.some((user) => user.email.trim().toLowerCase() === cleanEmail)
  ) {
    errors.email =
      'An account with this email address is already registered. Please log in instead.';
  }

  const rawPassword = input.password ?? '';
  if (!rawPassword) {
    errors.password = 'Password is required.';
  } else if (rawPassword.length < FIELD_LIMITS.AUTH_PASSWORD_MIN) {
    errors.password = `Password must be at least ${FIELD_LIMITS.AUTH_PASSWORD_MIN} characters long.`;
  } else if (rawPassword.length > FIELD_LIMITS.AUTH_PASSWORD_MAX) {
    errors.password = `Password must be ${FIELD_LIMITS.AUTH_PASSWORD_MAX} characters or fewer.`;
  }

  const rawConfirm = input.confirmPassword ?? '';
  if (!rawConfirm) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (rawPassword !== rawConfirm) {
    errors.confirmPassword = 'Password and confirm password do not match.';
  }

  const firstError =
    errors.role ||
    errors.name ||
    errors.email ||
    errors.password ||
    errors.confirmPassword ||
    errors.form;

  if (firstError) {
    return {
      ok: false,
      errors,
      message: firstError,
    };
  }

  return {
    ok: true,
    data: {
      name: cleanName,
      email: cleanEmail,
      password: rawPassword,
      confirmPassword: rawConfirm,
      role: input.role as UserRole,
    },
  };
}

export type LoginFieldKey = 'role' | 'email' | 'password' | 'form';

export interface ValidatedLoginOutput {
  user: RegisteredUser;
  email: string;
  role: UserRole;
}

export function validateLogin(
  input: {
    email: string;
    password: string;
    role: UserRole | string;
  },
  existingUsers: RegisteredUser[],
): ValidationResult<ValidatedLoginOutput, LoginFieldKey> {
  const errors: Partial<Record<LoginFieldKey, string>> = {};

  if (!isValidUserRole(input.role)) {
    errors.role = 'Please select a valid user role before logging in.';
  }

  const cleanEmail = (input.email ?? '').trim().toLowerCase();
  if (!cleanEmail) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmailFormat(cleanEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  const rawPassword = input.password ?? '';
  if (!rawPassword) {
    errors.password = 'Password is required.';
  }

  if (errors.role || errors.email || errors.password) {
    const first = errors.role || errors.email || errors.password || 'Invalid login input.';
    return {
      ok: false,
      errors,
      message: first,
    };
  }

  const matchedUser = existingUsers.find(
    (user) => user.email.trim().toLowerCase() === cleanEmail,
  );

  if (!matchedUser || matchedUser.password !== rawPassword) {
    return {
      ok: false,
      errors: {
        form: 'Invalid email address or password.',
      },
      message: 'Invalid email address or password.',
    };
  }

  if (matchedUser.role !== input.role) {
    const registeredRoleLabel =
      matchedUser.role === 'student_founder'
        ? 'Student Founder'
        : 'Entrepreneurship Mentor';
    const message = `This account is registered as ${registeredRoleLabel}. Please select ${registeredRoleLabel} to log in.`;
    return {
      ok: false,
      errors: {
        role: message,
        form: message,
      },
      message,
    };
  }

  return {
    ok: true,
    data: {
      user: matchedUser,
      email: cleanEmail,
      role: matchedUser.role,
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Mentor Feedback Validation
// ---------------------------------------------------------------------------
export type MentorFeedbackFieldKey = 'idea_id' | 'title' | 'category' | 'message' | 'form';

export function validateMentorFeedback(
  input: MentorFeedbackFormInput,
  context: {
    session?: UserSession | null;
    ideas: StartupIdea[];
  },
): ValidationResult<MentorFeedbackFormInput, MentorFeedbackFieldKey> {
  const errors: Partial<Record<MentorFeedbackFieldKey, string>> = {};

  if (!context.session || context.session.role !== 'entrepreneurship_mentor') {
    return {
      ok: false,
      errors: {
        form: 'Only Entrepreneurship Mentors can submit or modify mentor feedback.',
      },
      message: 'Only Entrepreneurship Mentors can submit or modify mentor feedback.',
    };
  }

  const ideaId = (input.idea_id ?? '').trim();
  const targetIdea = context.ideas.find((idea) => idea.id === ideaId);

  if (!ideaId || !targetIdea) {
    errors.idea_id = 'The selected startup idea does not exist.';
  } else if (!isIdeaSharedWithMentors(targetIdea)) {
    errors.idea_id = 'This startup idea is not currently shared with mentors.';
  }

  const cleanTitle = normalizeSingleLine(input.title ?? '');
  if (!cleanTitle) {
    errors.title = 'Feedback title is required.';
  } else if (cleanTitle.length > FIELD_LIMITS.FEEDBACK_TITLE_MAX) {
    errors.title = `Feedback title must be ${FIELD_LIMITS.FEEDBACK_TITLE_MAX} characters or fewer.`;
  }

  const resolvedCategory: MentorFeedbackCategory =
    input.category && VALID_FEEDBACK_CATEGORIES.includes(input.category)
      ? input.category
      : 'General Suggestions';

  if (input.category && !VALID_FEEDBACK_CATEGORIES.includes(input.category)) {
    errors.category = 'Please select a valid feedback category.';
  }

  const cleanMessage = normalizeMultiline(input.message ?? '');
  if (!cleanMessage) {
    errors.message = 'Feedback message is required.';
  } else if (cleanMessage.length > FIELD_LIMITS.FEEDBACK_MESSAGE_MAX) {
    errors.message = `Feedback message must be ${FIELD_LIMITS.FEEDBACK_MESSAGE_MAX} characters or fewer.`;
  }

  const firstError =
    errors.idea_id || errors.title || errors.category || errors.message || errors.form;

  if (firstError) {
    return {
      ok: false,
      errors,
      message: firstError,
    };
  }

  return {
    ok: true,
    data: {
      idea_id: ideaId,
      title: cleanTitle,
      category: resolvedCategory,
      message: cleanMessage,
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Support Request Validation
// ---------------------------------------------------------------------------
export type SupportFieldKey =
  | 'fullName'
  | 'email'
  | 'userRole'
  | 'category'
  | 'subject'
  | 'description'
  | 'form';

export function validateSupportRequest(
  input: {
    fullName: string;
    email: string;
    userRole: UserRole | string;
    category: SupportIssueCategory | string;
    subject: string;
    description: string;
  },
  context?: {
    session?: UserSession | null;
  },
): ValidationResult<SupportRequestFormInput, SupportFieldKey> {
  const errors: Partial<Record<SupportFieldKey, string>> = {};

  if (context?.session !== undefined && (!context.session || !context.session.id)) {
    return {
      ok: false,
      errors: { form: 'You must be signed in to submit a support request.' },
      message: 'You must be signed in to submit a support request.',
    };
  }

  const cleanName = normalizeSingleLine(input.fullName ?? '');
  if (!cleanName) {
    errors.fullName = 'Full name is required.';
  } else if (cleanName.length < FIELD_LIMITS.SUPPORT_NAME_MIN) {
    errors.fullName = `Full name must be at least ${FIELD_LIMITS.SUPPORT_NAME_MIN} characters long.`;
  } else if (cleanName.length > FIELD_LIMITS.SUPPORT_NAME_MAX) {
    errors.fullName = `Full name must be ${FIELD_LIMITS.SUPPORT_NAME_MAX} characters or fewer.`;
  }

  const cleanEmail = (input.email ?? '').trim().toLowerCase();
  if (!cleanEmail) {
    errors.email = 'Email address is required so we know who submitted the request.';
  } else if (cleanEmail.length > FIELD_LIMITS.SUPPORT_EMAIL_MAX) {
    errors.email = `Email address must be ${FIELD_LIMITS.SUPPORT_EMAIL_MAX} characters or fewer.`;
  } else if (!isValidEmailFormat(cleanEmail)) {
    errors.email = 'Please enter a valid email address (for example, name@university.edu).';
  }

  if (!isValidUserRole(input.userRole)) {
    errors.userRole = 'Please select a valid user role.';
  }

  if (!VALID_SUPPORT_CATEGORIES.includes(input.category as SupportIssueCategory)) {
    errors.category = 'Please choose an issue category.';
  }

  const cleanSubject = normalizeSingleLine(input.subject ?? '');
  if (!cleanSubject) {
    errors.subject = 'Subject is required.';
  } else if (cleanSubject.length < FIELD_LIMITS.SUPPORT_SUBJECT_MIN) {
    errors.subject = `Subject must be at least ${FIELD_LIMITS.SUPPORT_SUBJECT_MIN} characters long.`;
  } else if (cleanSubject.length > FIELD_LIMITS.SUPPORT_SUBJECT_MAX) {
    errors.subject = `Subject must be ${FIELD_LIMITS.SUPPORT_SUBJECT_MAX} characters or fewer.`;
  }

  const cleanDescription = normalizeMultiline(input.description ?? '');
  if (!cleanDescription) {
    errors.description = 'Detailed description is required.';
  } else if (cleanDescription.length < FIELD_LIMITS.SUPPORT_DESCRIPTION_MIN) {
    errors.description = `Please provide at least ${FIELD_LIMITS.SUPPORT_DESCRIPTION_MIN} characters describing your question or issue.`;
  } else if (cleanDescription.length > FIELD_LIMITS.SUPPORT_DESCRIPTION_MAX) {
    errors.description = `Detailed description must be ${FIELD_LIMITS.SUPPORT_DESCRIPTION_MAX} characters or fewer.`;
  }

  const firstError =
    errors.fullName ||
    errors.email ||
    errors.userRole ||
    errors.category ||
    errors.subject ||
    errors.description ||
    errors.form;

  if (firstError) {
    return {
      ok: false,
      errors,
      message: firstError,
    };
  }

  return {
    ok: true,
    data: {
      fullName: cleanName,
      email: cleanEmail,
      userRole: input.userRole as UserRole,
      category: input.category as SupportIssueCategory,
      subject: cleanSubject,
      description: cleanDescription,
    },
  };
}
