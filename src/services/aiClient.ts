import {
  AppRouteId,
  Assumption,
  AssumptionRiskLevel,
  Experiment,
  InterviewQuestion,
  InterviewQuestionCategory,
  StartupIdea,
  UserSession,
  VentureCheckStore,
} from '../types/venture';

export interface AiStatusResponse {
  ok: boolean;
  configured: boolean;
  provider: string;
  model: string;
  message: string;
}

export interface AiIdeaAnalysisResult {
  ideaUnderstanding: string;
  problemClarity: string;
  audienceSuitability: string;
  verifiedFacts: string[];
  possibleStrengths: string[];
  potentialWeaknesses: string[];
  missingInformation: string[];
  importantRisks: string[];
  areasNeedingValidation: string[];
  disclaimer: string;
}

export interface AiNextMoveItem {
  id: string;
  priorityLabel: string;
  title: string;
  whatToDo: string;
  whyItMatters: string;
  supportingEvidence: string;
  actionLabel: string;
  targetRoute: AppRouteId;
}

export type AiAssumptionCategory =
  | 'Customer Problem'
  | 'Target Audience'
  | 'Market Demand'
  | 'Proposed Solution'
  | 'User Behaviour'
  | 'Pricing and Business Model';

export interface AiAssumptionSuggestionItem {
  id: string;
  category: AiAssumptionCategory;
  statement: string;
  whyItMatters: string;
  risk: AssumptionRiskLevel;
  howToValidate: string;
}

export interface AiInterviewSuggestionItem {
  id: string;
  question: string;
  category: InterviewQuestionCategory;
  whyUseful: string;
  linkedAssumptionText?: string;
}

export interface AiExperimentSuggestionItem {
  id: string;
  title: string;
  testsAssumption: string;
  assumptionId: string;
  hypothesis: string;
  method: string;
  whatToObserve: string;
  supportOrChallenge: string;
}

export interface AiChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface AiChatResult {
  answerSummary: string;
  observedFacts: string[];
  guidancePoints: string[];
  suggestedRoute?: {
    label: string;
    route: AppRouteId;
  };
  disclaimer: string;
}

export class AiClientError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = 'AI_REQUEST_FAILED') {
    super(message);
    this.name = 'AiClientError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface SanitizedIdeaAiPayload {
  actor: {
    id: string;
    role: UserSession['role'];
  };
  idea: {
    id: string;
    owner_id: string;
    title: string;
    audience: string;
    problem: string;
    solution: string;
    shared_with_mentors: boolean;
  };
  assumptions: Array<{
    id: string;
    idea_id: string;
    text: string;
    risk: AssumptionRiskLevel;
    status: string;
  }>;
  interviews: Array<{
    idea_id: string;
    question: string;
    category: string;
    status: string;
  }>;
  experiments: Array<{
    id: string;
    idea_id: string;
    title: string;
    hypothesis: string;
    method: string;
    result: string;
    status: string;
    outcomeAssessment: string;
    learnings: string;
    assumption_id: string;
  }>;
}

export function buildSanitizedIdeaContextPayload(
  session: UserSession | null,
  idea: StartupIdea | null,
  store: VentureCheckStore,
  options?: { allowMentor?: boolean },
): SanitizedIdeaAiPayload {
  if (!session) {
    throw new AiClientError(
      'Please sign in before requesting AI guidance.',
      401,
      'UNAUTHORIZED',
    );
  }
  if (!idea) {
    throw new AiClientError(
      'Please select a startup idea first.',
      400,
      'MISSING_IDEA',
    );
  }

  const ownerId = idea.owner_id || idea.ownerId;
  const isShared = Boolean(idea.shared_with_mentors || idea.sharedWithMentor);

  if (session.role === 'student_founder' && ownerId !== session.id) {
    throw new AiClientError(
      'Access denied: you can only run AI guidance on your own startup ideas.',
      403,
      'FORBIDDEN_IDEA_ACCESS',
    );
  }

  if (session.role === 'entrepreneurship_mentor') {
    if (options?.allowMentor === false) {
      throw new AiClientError(
        'Only Student Founders can generate assumptions, interview questions, or experiments.',
        403,
        'FORBIDDEN_ROLE_ACTION',
      );
    }
    if (!isShared) {
      throw new AiClientError(
        'Access denied: mentors can only review ideas explicitly shared by founders.',
        403,
        'FORBIDDEN_PRIVATE_IDEA',
      );
    }
  }

  const assumptions = store.assumptions
    .filter((a) => (a.idea_id || a.ideaId) === idea.id)
    .map((a) => ({
      id: a.id,
      idea_id: idea.id,
      text: a.text || a.statement,
      risk: a.risk || a.riskLevel,
      status: a.status,
    }));

  const interviews = store.interviewQuestions
    .filter((q) => (q.idea_id || q.ideaId) === idea.id)
    .map((q) => ({
      idea_id: idea.id,
      question: q.question,
      category: q.category,
      status: q.status,
    }));

  const experiments = store.experiments
    .filter((e) => (e.idea_id || e.ideaId) === idea.id)
    .map((e) => ({
      id: e.id,
      idea_id: idea.id,
      title: e.title,
      hypothesis: e.hypothesis,
      method: e.method,
      result: e.result ?? '',
      status: e.status,
      outcomeAssessment: e.outcomeAssessment ?? 'Not Evaluated',
      learnings: e.learnings ?? '',
      assumption_id: e.assumption_id ?? '',
    }));

  return {
    actor: {
      id: session.id,
      role: session.role,
    },
    idea: {
      id: idea.id,
      owner_id: ownerId,
      title: idea.title,
      audience: idea.audience || idea.targetAudience,
      problem: idea.problem || idea.problemStatement,
      solution: idea.solution || idea.proposedSolution || idea.valueProposition || '',
      shared_with_mentors: isShared,
    },
    assumptions,
    interviews,
    experiments,
  };
}

export function buildIdeaContextSignature(
  idea: StartupIdea,
  assumptions: Assumption[],
  interviewQuestions: InterviewQuestion[],
  experiments: Experiment[],
): string {
  return JSON.stringify({
    id: idea.id,
    t: idea.title,
    a: idea.audience || idea.targetAudience,
    p: idea.problem || idea.problemStatement,
    s: idea.solution || idea.proposedSolution || idea.valueProposition || '',
    assump: assumptions.map((item) => `${item.id}:${item.risk || item.riskLevel}:${item.text || item.statement}`),
    iq: interviewQuestions.map((item) => `${item.id}:${item.status}:${item.question}`),
    exp: experiments.map((item) => `${item.id}:${item.status}:${item.result}:${item.hypothesis}:${item.method}`),
  });
}

async function postAiEndpoint<T>(
  endpoint: string,
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  let response: globalThis.Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new AiClientError(
      'Unable to reach the VentureCheck AI server. Please check your connection and try again.',
      503,
      'NETWORK_ERROR',
    );
  }

  let data: Record<string, unknown> | null = null;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new AiClientError(
      `AI service returned an invalid response (HTTP ${response.status}).`,
      response.status,
      'INVALID_JSON',
    );
  }

  if (!response.ok || data?.ok === false) {
    const errorMsg =
      typeof data?.error === 'string' && data.error
        ? data.error
        : `AI request failed with status ${response.status}.`;
    const code =
      typeof data?.code === 'string' && data.code
        ? data.code
        : 'AI_REQUEST_FAILED';
    throw new AiClientError(errorMsg, response.status, code);
  }

  return data as unknown as T;
}

export async function checkAiServiceStatus(
  signal?: AbortSignal,
): Promise<AiStatusResponse> {
  const response = await fetch('/api/ai/status', { signal });
  if (!response.ok) {
    throw new AiClientError(
      'Unable to check AI service status.',
      response.status,
      'STATUS_CHECK_FAILED',
    );
  }
  return (await response.json()) as AiStatusResponse;
}

export async function requestIdeaAnalysis(
  session: UserSession | null,
  idea: StartupIdea | null,
  store: VentureCheckStore,
  signal?: AbortSignal,
): Promise<AiIdeaAnalysisResult> {
  const payload = buildSanitizedIdeaContextPayload(session, idea, store, {
    allowMentor: true,
  });
  const res = await postAiEndpoint<{ ok: true; analysis: AiIdeaAnalysisResult }>(
    '/api/ai/analyze',
    payload as unknown as Record<string, unknown>,
    signal,
  );
  return res.analysis;
}

export async function requestNextBestMoves(
  session: UserSession | null,
  idea: StartupIdea | null,
  store: VentureCheckStore,
  signal?: AbortSignal,
): Promise<AiNextMoveItem[]> {
  const payload = buildSanitizedIdeaContextPayload(session, idea, store, {
    allowMentor: true,
  });
  const res = await postAiEndpoint<{ ok: true; moves: AiNextMoveItem[] }>(
    '/api/ai/next-moves',
    payload as unknown as Record<string, unknown>,
    signal,
  );
  return res.moves;
}

export async function requestAiAssumptions(
  session: UserSession | null,
  idea: StartupIdea | null,
  store: VentureCheckStore,
  signal?: AbortSignal,
): Promise<AiAssumptionSuggestionItem[]> {
  const payload = buildSanitizedIdeaContextPayload(session, idea, store, {
    allowMentor: false,
  });
  const res = await postAiEndpoint<{ ok: true; assumptions: AiAssumptionSuggestionItem[] }>(
    '/api/ai/assumptions',
    payload as unknown as Record<string, unknown>,
    signal,
  );
  return res.assumptions;
}

export async function requestAiInterviewQuestions(
  session: UserSession | null,
  idea: StartupIdea | null,
  store: VentureCheckStore,
  variantNote?: string,
  signal?: AbortSignal,
): Promise<AiInterviewSuggestionItem[]> {
  const payload = buildSanitizedIdeaContextPayload(session, idea, store, {
    allowMentor: false,
  });
  const res = await postAiEndpoint<{ ok: true; questions: AiInterviewSuggestionItem[] }>(
    '/api/ai/interviews',
    {
      ...(payload as unknown as Record<string, unknown>),
      variantNote,
    },
    signal,
  );
  return res.questions;
}

export async function requestAiExperiments(
  session: UserSession | null,
  idea: StartupIdea | null,
  store: VentureCheckStore,
  signal?: AbortSignal,
): Promise<AiExperimentSuggestionItem[]> {
  const payload = buildSanitizedIdeaContextPayload(session, idea, store, {
    allowMentor: false,
  });
  const res = await postAiEndpoint<{ ok: true; experiments: AiExperimentSuggestionItem[] }>(
    '/api/ai/experiments',
    payload as unknown as Record<string, unknown>,
    signal,
  );
  return res.experiments;
}

export async function requestAskVentureCheck(
  session: UserSession | null,
  idea: StartupIdea | null,
  store: VentureCheckStore,
  question: string,
  history: AiChatTurn[],
  signal?: AbortSignal,
): Promise<AiChatResult> {
  const payload = buildSanitizedIdeaContextPayload(session, idea, store, {
    allowMentor: true,
  });
  const res = await postAiEndpoint<{ ok: true; reply: AiChatResult }>(
    '/api/ai/chat',
    {
      ...(payload as unknown as Record<string, unknown>),
      question,
      history,
    },
    signal,
  );
  return res.reply;
}
