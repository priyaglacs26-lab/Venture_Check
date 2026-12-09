import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type AiActorRole = 'student_founder' | 'entrepreneurship_mentor';

export interface AiActorPayload {
  id: string;
  role: AiActorRole;
}

export interface AiIdeaPayload {
  id: string;
  owner_id: string;
  title: string;
  audience: string;
  problem: string;
  solution: string;
  shared_with_mentors?: boolean;
}

export interface AiAssumptionPayload {
  id: string;
  idea_id: string;
  text: string;
  risk: 'high' | 'medium' | 'low';
  status?: string;
}

export interface AiInterviewPayload {
  idea_id: string;
  question: string;
  category?: string;
  status?: string;
}

export interface AiExperimentPayload {
  id?: string;
  idea_id: string;
  title?: string;
  hypothesis: string;
  method: string;
  result: string;
  status?: string;
  outcomeAssessment?: string;
  learnings?: string;
  assumption_id?: string;
}

export interface AiIdeaContextPayload {
  actor: AiActorPayload;
  idea: AiIdeaPayload;
  assumptions: AiAssumptionPayload[];
  interviews: AiInterviewPayload[];
  experiments: AiExperimentPayload[];
}

export interface AiChatTurn {
  role: 'user' | 'model';
  text: string;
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
  targetRoute: 'idea-canvas' | 'assumptions' | 'interview-plan' | 'experiments' | 'idea-details';
}

export interface AiAssumptionSuggestionItem {
  id: string;
  category:
    | 'Customer Problem'
    | 'Target Audience'
    | 'Market Demand'
    | 'Proposed Solution'
    | 'User Behaviour'
    | 'Pricing and Business Model';
  statement: string;
  whyItMatters: string;
  risk: 'high' | 'medium' | 'low';
  howToValidate: string;
}

export interface AiInterviewSuggestionItem {
  id: string;
  question: string;
  category:
    | 'Problem Understanding'
    | 'Current Behaviour'
    | 'Existing Alternatives'
    | 'Customer Needs'
    | 'Solution Feedback';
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

export interface AiChatResult {
  answerSummary: string;
  observedFacts: string[];
  guidancePoints: string[];
  suggestedRoute?: {
    label: string;
    route: 'idea-canvas' | 'assumptions' | 'interview-plan' | 'experiments' | 'idea-details';
  };
  disclaimer: string;
}

export class AiServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = 'AI_SERVICE_ERROR') {
    super(message);
    this.name = 'AiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

const AI_MODEL = 'gemini-4-hydrogen';

export function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

export function isAiConfigured(): boolean {
  return Boolean(getConfiguredApiKey());
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    throw new AiServiceError(
      'Gemini AI is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
      503,
      'AI_NOT_CONFIGURED',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function cleanStr(val: unknown, maxLen = 1000): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function validateAndSanitizeContext(
  raw: unknown,
  options?: { allowMentor?: boolean },
): AiIdeaContextPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AiServiceError('Invalid request payload.', 400, 'INVALID_PAYLOAD');
  }

  const body = raw as Record<string, unknown>;
  const rawActor = body.actor as Record<string, unknown> | undefined;
  const rawIdea = body.idea as Record<string, unknown> | undefined;

  if (!rawActor || typeof rawActor !== 'object') {
    throw new AiServiceError('User session context is required.', 401, 'UNAUTHORIZED');
  }

  const actorId = cleanStr(rawActor.id, 120);
  const actorRole = rawActor.role;
  if (
    !actorId ||
    (actorRole !== 'student_founder' && actorRole !== 'entrepreneurship_mentor')
  ) {
    throw new AiServiceError('Valid authenticated user role is required.', 401, 'UNAUTHORIZED');
  }

  if (!rawIdea || typeof rawIdea !== 'object') {
    throw new AiServiceError('Selected startup idea context is required.', 400, 'MISSING_IDEA');
  }

  const ideaId = cleanStr(rawIdea.id, 120);
  const ideaOwnerId = cleanStr(rawIdea.owner_id, 120);
  const title = cleanStr(rawIdea.title, 200);
  const audience = cleanStr(rawIdea.audience, 300);
  const problem = cleanStr(rawIdea.problem, 1200);
  const solution = cleanStr(rawIdea.solution, 1200);
  const sharedWithMentors = Boolean(rawIdea.shared_with_mentors);

  if (!ideaId || !ideaOwnerId || !title) {
    throw new AiServiceError(
      'Selected idea must include a valid ID, owner, and title.',
      400,
      'INVALID_IDEA',
    );
  }

  if (actorRole === 'student_founder' && ideaOwnerId !== actorId) {
    throw new AiServiceError(
      'Access denied: you can only request AI guidance for your own startup ideas.',
      403,
      'FORBIDDEN_IDEA_ACCESS',
    );
  }

  if (actorRole === 'entrepreneurship_mentor') {
    if (options?.allowMentor === false) {
      throw new AiServiceError(
        'Access denied: founder-only generation action is restricted for mentors.',
        403,
        'FORBIDDEN_ROLE_ACTION',
      );
    }
    if (!sharedWithMentors) {
      throw new AiServiceError(
        'Access denied: mentors can only analyze startup ideas shared by founders.',
        403,
        'FORBIDDEN_PRIVATE_IDEA',
      );
    }
  }

  const rawAssumptions = Array.isArray(body.assumptions) ? body.assumptions : [];
  const assumptions: AiAssumptionPayload[] = rawAssumptions
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: cleanStr(item.id, 120),
      idea_id: cleanStr(item.idea_id, 120) || ideaId,
      text: cleanStr(item.text, 400),
      risk: (
        item.risk === 'high' || item.risk === 'medium' || item.risk === 'low'
          ? item.risk
          : 'medium'
      ) as 'high' | 'medium' | 'low',
      status: cleanStr(item.status, 40),
    }))
    .filter((item) => item.idea_id === ideaId && Boolean(item.text))
    .slice(0, 40);

  const rawInterviews = Array.isArray(body.interviews) ? body.interviews : [];
  const interviews: AiInterviewPayload[] = rawInterviews
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      idea_id: cleanStr(item.idea_id, 120) || ideaId,
      question: cleanStr(item.question, 400),
      category: cleanStr(item.category, 80),
      status: cleanStr(item.status, 40),
    }))
    .filter((item) => item.idea_id === ideaId && Boolean(item.question))
    .slice(0, 50);

  const rawExperiments = Array.isArray(body.experiments) ? body.experiments : [];
  const experiments: AiExperimentPayload[] = rawExperiments
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: cleanStr(item.id, 120),
      idea_id: cleanStr(item.idea_id, 120) || ideaId,
      title: cleanStr(item.title, 200),
      hypothesis: cleanStr(item.hypothesis, 500),
      method: cleanStr(item.method, 600),
      result: cleanStr(item.result, 800),
      status: cleanStr(item.status, 40),
      outcomeAssessment: cleanStr(item.outcomeAssessment, 60),
      learnings: cleanStr(item.learnings, 600),
      assumption_id: cleanStr(item.assumption_id, 120),
    }))
    .filter((item) => item.idea_id === ideaId && (Boolean(item.hypothesis) || Boolean(item.method)))
    .slice(0, 40);

  return {
    actor: { id: actorId, role: actorRole },
    idea: {
      id: ideaId,
      owner_id: ideaOwnerId,
      title,
      audience,
      problem,
      solution,
      shared_with_mentors: sharedWithMentors,
    },
    assumptions,
    interviews,
    experiments,
  };
}

function buildIdeaContextPromptBlock(ctx: AiIdeaContextPayload): string {
  const assumptionsLines =
    ctx.assumptions.length === 0
      ? 'None saved yet.'
      : ctx.assumptions
          .map(
            (a, idx) =>
              `${idx + 1}. [id=${a.id}] (${a.risk.toUpperCase()} risk) ${a.text}`,
          )
          .join('\n');

  const interviewLines =
    ctx.interviews.length === 0
      ? 'None saved yet.'
      : ctx.interviews
          .map(
            (q, idx) =>
              `${idx + 1}. [${q.category || 'General'} | ${q.status || 'Not Asked'}] ${q.question}`,
          )
          .join('\n');

  const experimentLines =
    ctx.experiments.length === 0
      ? 'None saved yet.'
      : ctx.experiments
          .map((e, idx) => {
            const parts = [
              `${idx + 1}. Title: ${e.title || 'Untitled Experiment'} (Status: ${e.status || 'Planned'})`,
              `   Hypothesis: ${e.hypothesis}`,
              `   Method: ${e.method}`,
              `   Recorded Result: ${e.result ? e.result : '[No result recorded yet]'}`,
            ];
            if (e.outcomeAssessment && e.outcomeAssessment !== 'Not Evaluated') {
              parts.push(`   Founder Assessment: ${e.outcomeAssessment}`);
            }
            if (e.learnings) {
              parts.push(`   Recorded Learnings: ${e.learnings}`);
            }
            return parts.join('\n');
          })
          .join('\n');

  return [
    '=== SELECTED STARTUP IDEA CONTEXT (USE ONLY THIS DATA) ===',
    `Title: ${ctx.idea.title}`,
    `Target Audience: ${ctx.idea.audience || '[Not provided]'}`,
    `Problem Statement: ${ctx.idea.problem || '[Not provided]'}`,
    `Proposed Solution: ${ctx.idea.solution || '[Not provided]'}`,
    '',
    'Saved Assumptions:',
    assumptionsLines,
    '',
    'Saved Interview Questions:',
    interviewLines,
    '',
    'Saved Experiments & Results:',
    experimentLines,
  ].join('\n');
}

const BASE_MENTOR_SYSTEM_INSTRUCTION = `You are VentureCheck's practical startup validation mentor for student founders.
Follow these strict rules in every response:
1. Use simple, plain, encouraging language. Avoid dense corporate jargon or MBA buzzwords.
2. Be deeply specific to the founder's actual idea, target audience, problem, solution, assumptions, interview questions, and experiment results provided. Never give generic advice that could apply to any startup.
3. Prioritize practical, low-cost validation steps over long theory.
4. Clearly separate observed facts from the founder's saved records versus unverified suggestions or hypotheses.
5. Explicitly acknowledge uncertainty. NEVER claim the idea is guaranteed to succeed.
6. NEVER invent market statistics, percentages of real-world demand, fake customer quotes, or fabricated research/experiment results.
7. Use only the provided idea context.`;

function mapGeminiError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) return err;

  const message = err instanceof Error ? err.message : String(err);
  const status =
    typeof (err as { status?: unknown })?.status === 'number'
      ? ((err as { status: number }).status)
      : undefined;

  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(message) || status === 400 || status === 403) {
    return new AiServiceError(
      'Your Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      403,
      'AI_KEY_INVALID',
    );
  }

  if (/RESOURCE_EXHAUSTED|quota|429/i.test(message) || status === 429) {
    return new AiServiceError(
      'Gemini AI rate limit or quota was reached. Please wait a moment and try again, or check billing in Settings > Secrets.',
      429,
      'AI_QUOTA_EXCEEDED',
    );
  }

  if (/NOT_FOUND|404/i.test(message) || status === 404) {
    return new AiServiceError(
      'The configured Gemini model could not be found. Please check the model configuration.',
      502,
      'AI_MODEL_NOT_FOUND',
    );
  }

  return new AiServiceError(
    `Unable to reach the Gemini AI service right now (${message.slice(0, 140)}). Please try again.`,
    502,
    'AI_UPSTREAM_ERROR',
  );
}

async function generateStructuredJson<T>(
  prompt: string,
  responseSchema: Record<string, unknown>,
  extraInstruction?: string,
): Promise<T> {
  const ai = createGeminiClient();
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: AI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: extraInstruction
            ? `${BASE_MENTOR_SYSTEM_INSTRUCTION}\n\n${extraInstruction}`
            : BASE_MENTOR_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError(
          'Gemini AI returned an empty response. Please try again.',
          502,
          'AI_EMPTY_RESPONSE',
        );
      }
      return JSON.parse(rawText) as T;
    } catch (err) {
      lastError = err;
      const mapped = mapGeminiError(err);
      if (
        mapped.code === 'AI_NOT_CONFIGURED' ||
        mapped.code === 'AI_KEY_INVALID' ||
        mapped.code === 'AI_MODEL_NOT_FOUND' ||
        attempt === maxAttempts
      ) {
        throw mapped;
      }
      await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
    }
  }

  throw mapGeminiError(lastError);
}

export async function generateIdeaAnalysis(
  ctx: AiIdeaContextPayload,
): Promise<AiIdeaAnalysisResult> {
  const prompt = `${buildIdeaContextPromptBlock(ctx)}

Analyze this startup idea and its current saved validation records.
Return concise, practical, idea-specific guidance clearly distinguishing verified facts saved in VentureCheck from suggestions that still need real-world testing.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      ideaUnderstanding: {
        type: Type.STRING,
        description: 'Plain-language summary of what this idea does and who it serves.',
      },
      problemClarity: {
        type: Type.STRING,
        description: 'Assessment of how clear and concrete the problem statement is.',
      },
      audienceSuitability: {
        type: Type.STRING,
        description: 'Assessment of whether the target audience is specific and reachable.',
      },
      verifiedFacts: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2-4 objective facts strictly observed in the saved records (never invent external data).',
      },
      possibleStrengths: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2-3 potential strengths framed cautiously as unverified hypotheses.',
      },
      potentialWeaknesses: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2-3 potential weaknesses or friction points specific to this idea.',
      },
      missingInformation: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2-3 concrete missing details in the concept or validation progress.',
      },
      importantRisks: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2-3 key risks that could cause this startup to struggle if false.',
      },
      areasNeedingValidation: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2-3 specific things the founder should verify next with real users.',
      },
      disclaimer: {
        type: Type.STRING,
        description: 'One short reminder distinguishing AI suggestions from verified market evidence.',
      },
    },
    required: [
      'ideaUnderstanding',
      'problemClarity',
      'audienceSuitability',
      'verifiedFacts',
      'possibleStrengths',
      'potentialWeaknesses',
      'missingInformation',
      'importantRisks',
      'areasNeedingValidation',
      'disclaimer',
    ],
  };

  return generateStructuredJson<AiIdeaAnalysisResult>(prompt, schema);
}

export async function generateNextMoves(
  ctx: AiIdeaContextPayload,
): Promise<AiNextMoveItem[]> {
  const prompt = `${buildIdeaContextPromptBlock(ctx)}

Recommend the 3 most useful next actions ("Your Next Best Move") for this founder right now based strictly on their current validation stage and saved records.
Allowed targetRoute values: "idea-canvas", "assumptions", "interview-plan", "experiments", "idea-details".`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      moves: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            priorityLabel: {
              type: Type.STRING,
              description: 'Short label like "Move 1 · Highest Priority".',
            },
            title: {
              type: Type.STRING,
              description: 'Short actionable headline.',
            },
            whatToDo: {
              type: Type.STRING,
              description: 'Clear 1-2 sentence action specific to this idea.',
            },
            whyItMatters: {
              type: Type.STRING,
              description: 'Why doing this move right now prevents wasted effort.',
            },
            supportingEvidence: {
              type: Type.STRING,
              description: 'Which saved record or missing step in the context supports this recommendation.',
            },
            actionLabel: {
              type: Type.STRING,
              description: 'Short button label like "Open Assumptions" or "Add Experiment".',
            },
            targetRoute: {
              type: Type.STRING,
              description: 'One of: idea-canvas, assumptions, interview-plan, experiments, idea-details.',
            },
          },
          required: [
            'id',
            'priorityLabel',
            'title',
            'whatToDo',
            'whyItMatters',
            'supportingEvidence',
            'actionLabel',
            'targetRoute',
          ],
        },
      },
    },
    required: ['moves'],
  };

  const result = await generateStructuredJson<{ moves: AiNextMoveItem[] }>(prompt, schema);
  const validRoutes = new Set([
    'idea-canvas',
    'assumptions',
    'interview-plan',
    'experiments',
    'idea-details',
  ]);

  return (result.moves ?? []).slice(0, 3).map((m, idx) => ({
    ...m,
    id: cleanStr(m.id, 60) || `move-${idx + 1}`,
    targetRoute: validRoutes.has(m.targetRoute) ? m.targetRoute : 'idea-details',
  }));
}

export async function generateAssumptionSuggestions(
  ctx: AiIdeaContextPayload,
): Promise<AiAssumptionSuggestionItem[]> {
  const existingText =
    ctx.assumptions.length > 0
      ? `Avoid duplicating these already-saved assumptions:\n${ctx.assumptions.map((a) => `- ${a.text}`).join('\n')}`
      : 'No assumptions saved yet.';

  const prompt = `${buildIdeaContextPromptBlock(ctx)}

${existingText}

Generate 6 practical, unverified assumptions that must be true for "${ctx.idea.title}" to work — one for each of these exact categories:
1. "Customer Problem"
2. "Target Audience"
3. "Market Demand"
4. "Proposed Solution"
5. "User Behaviour"
6. "Pricing and Business Model"

Keep each assumption statement concise (under 220 characters) and specific to ${ctx.idea.title}.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      assumptions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            category: {
              type: Type.STRING,
              description:
                'Must be one of: Customer Problem, Target Audience, Market Demand, Proposed Solution, User Behaviour, Pricing and Business Model.',
            },
            statement: {
              type: Type.STRING,
              description: 'Clear testable belief statement under 220 characters.',
            },
            whyItMatters: {
              type: Type.STRING,
              description: 'Why this belief could make or break the startup.',
            },
            risk: {
              type: Type.STRING,
              description: 'Must be exactly "high", "medium", or "low".',
            },
            howToValidate: {
              type: Type.STRING,
              description: 'Practical low-cost validation approach.',
            },
          },
          required: ['id', 'category', 'statement', 'whyItMatters', 'risk', 'howToValidate'],
        },
      },
    },
    required: ['assumptions'],
  };

  const validCategories = new Set([
    'Customer Problem',
    'Target Audience',
    'Market Demand',
    'Proposed Solution',
    'User Behaviour',
    'Pricing and Business Model',
  ]);

  const result = await generateStructuredJson<{ assumptions: AiAssumptionSuggestionItem[] }>(
    prompt,
    schema,
  );

  return (result.assumptions ?? []).slice(0, 6).map((item, idx) => ({
    id: cleanStr(item.id, 60) || `ai-assump-${idx + 1}`,
    category: validCategories.has(item.category)
      ? item.category
      : 'Customer Problem',
    statement: cleanStr(item.statement, 280),
    whyItMatters: cleanStr(item.whyItMatters, 300),
    risk:
      item.risk === 'high' || item.risk === 'medium' || item.risk === 'low'
        ? item.risk
        : 'medium',
    howToValidate: cleanStr(item.howToValidate, 300),
  }));
}

export async function generateInterviewQuestions(
  ctx: AiIdeaContextPayload,
  variantNote?: string,
): Promise<AiInterviewSuggestionItem[]> {
  const existingText =
    ctx.interviews.length > 0
      ? `Already saved interview questions (do not repeat):\n${ctx.interviews.map((q) => `- ${q.question}`).join('\n')}`
      : 'No interview questions saved yet.';

  const prompt = `${buildIdeaContextPromptBlock(ctx)}

${existingText}
${variantNote ? `\nFresh angle request: ${variantNote}` : ''}

Generate 5–8 open-ended, non-leading customer interview questions tailored to "${ctx.idea.title}", "${ctx.idea.audience}", "${ctx.idea.problem}", and the saved assumptions, with at least one question in each of the five categories below.
Rules for questions:
- Must explore real past behaviour, current workarounds, difficulties, and customer needs before exploring reactions to the proposed solution.
- Must NOT pitch the solution, fabricate customer opinions, or assume customers will adopt the solution.
- Each category must be one of: "Problem Understanding", "Current Behaviour", "Existing Alternatives", "Customer Needs", "Solution Feedback".`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            question: { type: Type.STRING },
            category: {
              type: Type.STRING,
              description:
                'One of: Problem Understanding, Current Behaviour, Existing Alternatives, Customer Needs, Solution Feedback.',
            },
            whyUseful: { type: Type.STRING },
            linkedAssumptionText: { type: Type.STRING },
          },
          required: ['id', 'question', 'category', 'whyUseful'],
        },
      },
    },
    required: ['questions'],
  };

  const validCategories = new Set([
    'Problem Understanding',
    'Current Behaviour',
    'Existing Alternatives',
    'Customer Needs',
    'Solution Feedback',
  ]);

  const result = await generateStructuredJson<{ questions: AiInterviewSuggestionItem[] }>(
    prompt,
    schema,
  );

  return (result.questions ?? []).slice(0, 10).map((item, idx) => ({
    id: cleanStr(item.id, 60) || `ai-iq-${Date.now()}-${idx + 1}`,
    question: cleanStr(item.question, 290),
    category: validCategories.has(item.category)
      ? item.category
      : 'Problem Understanding',
    whyUseful: cleanStr(item.whyUseful, 260),
    linkedAssumptionText: cleanStr(item.linkedAssumptionText, 240) || undefined,
  }));
}

export async function generateExperimentSuggestions(
  ctx: AiIdeaContextPayload,
): Promise<AiExperimentSuggestionItem[]> {
  const prompt = `${buildIdeaContextPromptBlock(ctx)}

Suggest 3 small, practical validation experiments for "${ctx.idea.title}" targeting its highest-risk or unvalidated assumptions.
If matching one of the saved assumptions above, return its exact id in "assumptionId" (or empty string "" if none match).
Do NOT fabricate or predict experiment results — describe only what to observe and what evidence would support vs. challenge the hypothesis.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      experiments: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            testsAssumption: { type: Type.STRING },
            assumptionId: {
              type: Type.STRING,
              description: 'Exact saved assumption id from context if applicable, else empty string.',
            },
            hypothesis: { type: Type.STRING },
            method: { type: Type.STRING },
            whatToObserve: { type: Type.STRING },
            supportOrChallenge: { type: Type.STRING },
          },
          required: [
            'id',
            'title',
            'testsAssumption',
            'assumptionId',
            'hypothesis',
            'method',
            'whatToObserve',
            'supportOrChallenge',
          ],
        },
      },
    },
    required: ['experiments'],
  };

  const validAssumptionIds = new Set(ctx.assumptions.map((a) => a.id));
  const result = await generateStructuredJson<{ experiments: AiExperimentSuggestionItem[] }>(
    prompt,
    schema,
  );

  return (result.experiments ?? []).slice(0, 3).map((item, idx) => ({
    id: cleanStr(item.id, 60) || `ai-exp-${idx + 1}`,
    title: cleanStr(item.title, 120),
    testsAssumption: cleanStr(item.testsAssumption, 260),
    assumptionId: validAssumptionIds.has(item.assumptionId) ? item.assumptionId : '',
    hypothesis: cleanStr(item.hypothesis, 360),
    method: cleanStr(item.method, 400),
    whatToObserve: cleanStr(item.whatToObserve, 300),
    supportOrChallenge: cleanStr(item.supportOrChallenge, 300),
  }));
}

export async function generateIdeaChatResponse(
  ctx: AiIdeaContextPayload,
  question: string,
  history: AiChatTurn[],
): Promise<AiChatResult> {
  const cleanQuestion = cleanStr(question, 800);
  if (!cleanQuestion) {
    throw new AiServiceError('Please enter a question to ask VentureCheck.', 400, 'EMPTY_QUESTION');
  }

  const sanitizedHistory = (Array.isArray(history) ? history : [])
    .filter(
      (turn): turn is AiChatTurn =>
        Boolean(turn && (turn.role === 'user' || turn.role === 'model') && typeof turn.text === 'string'),
    )
    .slice(-10)
    .map((turn) => ({
      role: turn.role,
      parts: [{ text: cleanStr(turn.text, 1200) }],
    }))
    .filter((turn) => Boolean(turn.parts[0].text));

  const ai = createGeminiClient();
  const systemInstruction = `${BASE_MENTOR_SYSTEM_INSTRUCTION}

You are the conversational assistant "Ask VentureCheck".
Here is the ONLY startup idea and saved validation workspace you may reference for this conversation:
${buildIdeaContextPromptBlock(ctx)}

When responding:
- Answer the founder's latest question directly, accounting for any earlier messages in this conversation.
- Separate observed facts from saved VentureCheck records ("observedFacts") vs. mentor guidance ("guidancePoints").
- Optionally suggest the single most helpful VentureCheck page route ("idea-canvas", "assumptions", "interview-plan", "experiments", or "idea-details").`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      answerSummary: {
        type: Type.STRING,
        description: 'Clear 1-3 sentence direct answer to the user question.',
      },
      observedFacts: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Facts strictly observed in the saved idea, assumptions, interviews, or experiments.',
      },
      guidancePoints: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2-4 practical, specific recommendations or follow-up thinking points.',
      },
      suggestedRoute: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          route: { type: Type.STRING },
        },
        required: ['label', 'route'],
      },
      disclaimer: {
        type: Type.STRING,
        description: 'Short note reminding the user these are AI-assisted mentor suggestions until tested with real customers.',
      },
    },
    required: ['answerSummary', 'observedFacts', 'guidancePoints', 'disclaimer'],
  };

  const validRoutes = new Set([
    'idea-canvas',
    'assumptions',
    'interview-plan',
    'experiments',
    'idea-details',
  ]);

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const chat = ai.chats.create({
        model: AI_MODEL,
        history: sanitizedHistory,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: schema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await chat.sendMessage({ message: cleanQuestion });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError(
          'Ask VentureCheck received an empty response. Please try again.',
          502,
          'AI_EMPTY_RESPONSE',
        );
      }

      const parsed = JSON.parse(rawText) as AiChatResult;
      if (
        parsed.suggestedRoute &&
        !validRoutes.has(parsed.suggestedRoute.route)
      ) {
        parsed.suggestedRoute = undefined;
      }
      return parsed;
    } catch (err) {
      lastError = err;
      const mapped = mapGeminiError(err);
      if (
        mapped.code === 'AI_NOT_CONFIGURED' ||
        mapped.code === 'AI_KEY_INVALID' ||
        mapped.code === 'AI_MODEL_NOT_FOUND' ||
        attempt === maxAttempts
      ) {
        throw mapped;
      }
      await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
    }
  }

  throw mapGeminiError(lastError);
}
