import {
  AppRouteId,
  Assumption,
  AssumptionRiskLevel,
  Experiment,
  InterviewQuestion,
  InterviewQuestionCategory,
  MentorFeedback,
  StartupIdea,
} from '../types/venture';

export interface IdeaGuidanceContext {
  idea: StartupIdea;
  assumptions: Assumption[];
  interviewQuestions: InterviewQuestion[];
  experiments: Experiment[];
  feedbacks: MentorFeedback[];
}

export interface IdeaProfileSignals {
  audienceLabel: string;
  problemSnippet: string;
  solutionSnippet: string;
  isAudienceBroad: boolean;
  isProblemBrief: boolean;
  isSolutionBrief: boolean;
  isMarketplace: boolean;
  hasPricingOrFee: boolean;
  isStudentFocused: boolean;
  isSoftwareOrApp: boolean;
  isServiceOrOperations: boolean;
  isHardwareOrPhysical: boolean;
  isEdTechOrLearning: boolean;
  isFoodOrLocalCommerce: boolean;
  missingInfoNotes: string[];
}

export interface NextStepRecommendation {
  id: string;
  priorityLabel: string;
  title: string;
  description: string;
  actionLabel: string;
  targetRoute: AppRouteId;
}

export interface JourneyStage {
  stepNumber: number;
  label: string;
  completed: boolean;
  statusText: string;
  route: AppRouteId;
}

export interface RecommendedNextStep {
  title: string;
  whyUseful: string;
  actionLabel: string;
  targetRoute: AppRouteId;
}

export interface ValidationJourneySummary {
  stages: JourneyStage[];
  completedCount: number;
  totalStages: number;
  percentage: number;
  recommendedNextStep: RecommendedNextStep;
}

export type SmartAssumptionCategory =
  | 'Customer Problem'
  | 'Target Audience'
  | 'Market Demand'
  | 'Proposed Solution'
  | 'Pricing and Business Model'
  | 'User Behaviour';

export interface SmartAssumptionSuggestion {
  id: string;
  category: SmartAssumptionCategory;
  statement: string;
  whyItMatters: string;
  risk: AssumptionRiskLevel;
  howToValidate: string;
}

export interface SmartInterviewQuestionSuggestion {
  id: string;
  question: string;
  category: InterviewQuestionCategory;
  whyUseful: string;
  linkedAssumptionText?: string;
}

export interface SmartExperimentSuggestion {
  id: string;
  title: string;
  testsAssumption: string;
  assumptionId: string;
  hypothesis: string;
  method: string;
  whatToObserve: string;
  supportOrChallenge: string;
}

export interface IdeaQaResponse {
  answerSummary: string;
  observedFacts: string[];
  guidancePoints: string[];
  suggestedRoute?: {
    label: string;
    route: AppRouteId;
  };
  disclaimer: string;
}

function cleanText(raw: string | undefined): string {
  return (raw ?? '').replace(/\s+/g, ' ').trim();
}

function truncatePhrase(text: string, maxLen = 78): string {
  const cleaned = cleanText(text).replace(/[.!?]+$/, '');
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

function lowerFirst(text: string): string {
  if (!text) return '';
  if (text.length > 1 && text[0] === text[0].toUpperCase() && text[1] === text[1].toUpperCase()) {
    return text;
  }
  return text[0].toLowerCase() + text.slice(1);
}

export function extractIdeaSignals(idea: StartupIdea): IdeaProfileSignals {
  const title = cleanText(idea.title);
  const audience = cleanText(idea.targetAudience);
  const problem = cleanText(idea.problemStatement);
  const solution = cleanText(idea.proposedSolution || idea.valueProposition);

  const combined = `${title} ${audience} ${problem} ${solution}`.toLowerCase();

  const genericAudienceTerms = [
    'everyone',
    'anyone',
    'people',
    'users',
    'customers',
    'general public',
    'all',
  ];
  const isAudienceBroad =
    !audience ||
    audience.length < 12 ||
    genericAudienceTerms.some((term) => audience.toLowerCase() === term);
  const isProblemBrief = !problem || problem.length < 30;
  const isSolutionBrief = !solution || solution.length < 30;

  const isMarketplace =
    /\b(marketplace|platform|connect|vendor|vendors|restaurant|restaurants|merchant|merchants|driver|drivers|tutor|tutors|mentor|mentors|freelancer|host|hosts|seller|sellers|buyer|buyers|peer-to-peer|two-sided|booking)\b/i.test(
      combined,
    );
  const hasPricingOrFee =
    /\b(fee|price|pricing|affordable|cheap|budget|subscription|commission|pay|paid|cost|save money|discount|freemium|membership|rental|rent)\b/i.test(
      combined,
    );
  const isStudentFocused =
    /\b(student|students|college|campus|university|dorm|hostel|exam|semester|graduate|undergrad)\b/i.test(
      combined,
    );
  const isSoftwareOrApp =
    /\b(app|mobile|web|software|saas|dashboard|tool|portal|extension|tracker|bot|automation|analytics)\b/i.test(
      combined,
    );
  const isServiceOrOperations =
    /\b(delivery|pickup|logistics|cleaning|laundry|repair|scheduling|service|booking|errand|courier)\b/i.test(
      combined,
    );
  const isHardwareOrPhysical =
    /\b(device|sensor|wearable|hardware|kit|packaging|bottle|machine|smartwear|iot)\b/i.test(
      combined,
    );
  const isEdTechOrLearning =
    /\b(learn|learning|study|course|tutoring|skill|skills|flashcard|interview prep|homework|coding|notes)\b/i.test(
      combined,
    );
  const isFoodOrLocalCommerce =
    /\b(food|meal|meals|tiffin|grocery|groceries|restaurant|cafe|kitchen|snack|local shop|thrift)\b/i.test(
      combined,
    );

  const audienceLabel = audience || 'your target customers';
  const problemSnippet = problem
    ? lowerFirst(truncatePhrase(problem, 86))
    : `the core pain point for ${audienceLabel}`;
  const solutionSnippet = solution
    ? lowerFirst(truncatePhrase(solution, 86))
    : `your proposed solution for ${title || 'this startup'}`;

  const missingInfoNotes: string[] = [];
  if (isAudienceBroad) {
    missingInfoNotes.push(
      audience
        ? `Target audience ("${audience}") is fairly broad — narrowing to a specific first-adopter segment makes interviews easier.`
        : 'Target audience is missing — define a specific group of early adopters.',
    );
  }
  if (isProblemBrief) {
    missingInfoNotes.push(
      problem
        ? 'Problem statement is brief — add when this issue occurs and how people cope with it today.'
        : 'Problem statement is missing — describe the pain point clearly before testing.',
    );
  }
  if (isSolutionBrief) {
    missingInfoNotes.push(
      solution
        ? 'Proposed solution is brief — clarify the key benefit users get over current alternatives.'
        : 'Proposed solution is missing — describe how your approach resolves the problem.',
    );
  }

  return {
    audienceLabel,
    problemSnippet,
    solutionSnippet,
    isAudienceBroad,
    isProblemBrief,
    isSolutionBrief,
    isMarketplace,
    hasPricingOrFee,
    isStudentFocused,
    isSoftwareOrApp,
    isServiceOrOperations,
    isHardwareOrPhysical,
    isEdTechOrLearning,
    isFoodOrLocalCommerce,
    missingInfoNotes,
  };
}

export function getExperimentResultCount(experiments: Experiment[]): number {
  return experiments.filter(
    (exp) =>
      Boolean(cleanText(exp.result)) ||
      (exp.status === 'Completed' &&
        exp.outcomeAssessment &&
        exp.outcomeAssessment !== 'Not Evaluated'),
  ).length;
}

export function getValidationJourney(
  context: IdeaGuidanceContext,
): ValidationJourneySummary {
  const { idea, assumptions, interviewQuestions, experiments, feedbacks } = context;

  const hasIdeaCreated = Boolean(
    cleanText(idea.title) &&
      cleanText(idea.targetAudience) &&
      cleanText(idea.problemStatement) &&
      cleanText(idea.proposedSolution || idea.valueProposition),
  );
  const hasAssumptions = assumptions.length > 0;
  const hasInterviews = interviewQuestions.length > 0;
  const askedCount = interviewQuestions.filter((q) => q.status === 'Asked').length;
  const hasExperiments = experiments.length > 0;
  const resultsRecordedCount = getExperimentResultCount(experiments);
  const hasResultsRecorded = resultsRecordedCount > 0;
  const hasMentorFeedback = feedbacks.length > 0;

  const stages: JourneyStage[] = [
    {
      stepNumber: 1,
      label: 'Idea Created',
      completed: hasIdeaCreated,
      statusText: hasIdeaCreated
        ? `Defined for ${cleanText(idea.targetAudience)}`
        : 'Complete target audience, problem, and solution',
      route: 'idea-canvas',
    },
    {
      stepNumber: 2,
      label: 'Assumptions Identified',
      completed: hasAssumptions,
      statusText: hasAssumptions
        ? `${assumptions.length} ${assumptions.length === 1 ? 'assumption' : 'assumptions'} logged`
        : 'Needs attention — list unverified beliefs',
      route: 'assumptions',
    },
    {
      stepNumber: 3,
      label: 'Customer Interview Plan Created',
      completed: hasInterviews,
      statusText: hasInterviews
        ? `${interviewQuestions.length} ${interviewQuestions.length === 1 ? 'question' : 'questions'} (${askedCount} asked)`
        : 'Needs attention — prepare open-ended questions',
      route: 'interview-plan',
    },
    {
      stepNumber: 4,
      label: 'Experiments Planned',
      completed: hasExperiments,
      statusText: hasExperiments
        ? `${experiments.length} ${experiments.length === 1 ? 'experiment' : 'experiments'} created`
        : 'Needs attention — design a small test',
      route: 'experiments',
    },
    {
      stepNumber: 5,
      label: 'Results Recorded',
      completed: hasResultsRecorded,
      statusText: hasResultsRecorded
        ? `${resultsRecordedCount} ${resultsRecordedCount === 1 ? 'result' : 'results'} recorded`
        : hasExperiments
          ? 'Needs attention — run your experiment and record findings'
          : 'Waiting on an experiment to run',
      route: 'experiments',
    },
    {
      stepNumber: 6,
      label: 'Mentor Feedback Received',
      completed: hasMentorFeedback,
      statusText: hasMentorFeedback
        ? `${feedbacks.length} mentor ${feedbacks.length === 1 ? 'note' : 'notes'} received`
        : idea.shared_with_mentors || idea.sharedWithMentor
          ? 'Shared with mentors — awaiting feedback'
          : 'Not shared with mentors yet',
      route: 'idea-details',
    },
  ];

  const completedCount = stages.filter((stage) => stage.completed).length;
  const percentage = Math.round((completedCount / stages.length) * 100);
  const signals = extractIdeaSignals(idea);

  const highRiskAssumptions = assumptions.filter(
    (a) => (a.risk || a.riskLevel) === 'high',
  );
  const challengedExperiments = experiments.filter(
    (e) => e.outcomeAssessment === 'Challenges Hypothesis',
  );

  let recommendedNextStep: RecommendedNextStep;

  if (!hasIdeaCreated || signals.missingInfoNotes.length >= 2) {
    recommendedNextStep = {
      title: `Sharpen the foundation of "${idea.title}"`,
      whyUseful:
        signals.missingInfoNotes[0] ||
        'A clear target audience, problem statement, and proposed solution make your assumptions and customer questions far more specific.',
      actionLabel: 'Refine on Idea Canvas',
      targetRoute: 'idea-canvas',
    };
  } else if (!hasAssumptions) {
    recommendedNextStep = {
      title: `Identify the riskiest assumptions behind "${idea.title}"`,
      whyUseful: `Before building ${signals.solutionSnippet}, surface the biggest unverified beliefs about ${signals.audienceLabel} and whether ${signals.problemSnippet} is urgent enough to solve.`,
      actionLabel: 'Identify Assumptions',
      targetRoute: 'assumptions',
    };
  } else if (!hasInterviews) {
    const topRisk = highRiskAssumptions[0] ?? assumptions[0];
    recommendedNextStep = {
      title: `Draft customer interview questions for ${signals.audienceLabel}`,
      whyUseful: `Talking to real people in "${signals.audienceLabel}" lets you verify "${truncatePhrase(topRisk.text || topRisk.statement, 64)}" without guessing.`,
      actionLabel: 'Build Interview Plan',
      targetRoute: 'interview-plan',
    };
  } else if (!hasExperiments) {
    const topRisk = highRiskAssumptions[0] ?? assumptions[0];
    recommendedNextStep = {
      title: 'Design a small experiment for your riskiest assumption',
      whyUseful: `You have ${assumptions.length} assumptions and ${interviewQuestions.length} interview questions saved. Testing "${truncatePhrase(topRisk.text || topRisk.statement, 64)}" with a practical experiment turns opinions into observable behaviour.`,
      actionLabel: 'Plan an Experiment',
      targetRoute: 'experiments',
    };
  } else if (!hasResultsRecorded) {
    const pendingExp =
      experiments.find((e) => e.status === 'In Progress') ?? experiments[0];
    recommendedNextStep = {
      title: `Record real observations for "${truncatePhrase(pendingExp.title, 54)}"`,
      whyUseful:
        'An experiment only validates your startup once you capture what actually happened and whether the evidence supports or challenges your hypothesis.',
      actionLabel: 'Record Experiment Results',
      targetRoute: 'experiments',
    };
  } else if (challengedExperiments.length > 0) {
    const challenged = challengedExperiments[0];
    recommendedNextStep = {
      title: `Revisit the assumption challenged by "${truncatePhrase(challenged.title, 48)}"`,
      whyUseful:
        'One of your recorded outcomes challenged your original hypothesis. Adjusting your assumptions or testing a revised approach now prevents wasted effort.',
      actionLabel: 'Review Assumptions',
      targetRoute: 'assumptions',
    };
  } else if (!hasMentorFeedback) {
    const isShared = Boolean(idea.shared_with_mentors || idea.sharedWithMentor);
    recommendedNextStep = isShared
      ? {
          title: 'Continue gathering evidence while awaiting mentor feedback',
          whyUseful:
            askedCount < interviewQuestions.length
              ? `You still have ${interviewQuestions.length - askedCount} interview questions marked Not Asked. Conducting more interviews gives mentors richer evidence to review.`
              : `Run a follow-up test on any remaining ${highRiskAssumptions.length > 0 ? 'high-risk ' : ''}assumptions for "${idea.title}".`,
          actionLabel:
            askedCount < interviewQuestions.length ? 'Update Interview Plan' : 'Plan Next Experiment',
          targetRoute:
            askedCount < interviewQuestions.length ? 'interview-plan' : 'experiments',
        }
      : {
          title: `Share "${idea.title}" with Entrepreneurship Mentors for review`,
          whyUseful:
            'You have recorded initial validation progress across assumptions, interviews, and experiment outcomes. Mentor feedback can spot blind spots before you scale.',
          actionLabel: 'Open Idea Details to Share',
          targetRoute: 'idea-details',
        };
  } else {
    const latestFeedback = [...feedbacks].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )[0];
    recommendedNextStep = {
      title: `Act on mentor feedback (${latestFeedback.category}) with a follow-up test`,
      whyUseful: `Mentor ${latestFeedback.mentorName} reviewed "${idea.title}" ("${truncatePhrase(latestFeedback.title, 48)}"). Turn their guidance into an updated assumption or focused experiment.`,
      actionLabel: 'Plan Follow-Up Experiment',
      targetRoute: 'experiments',
    };
  }

  return {
    stages,
    completedCount,
    totalStages: stages.length,
    percentage,
    recommendedNextStep,
  };
}

export function getNextStepRecommendations(
  context: IdeaGuidanceContext,
): NextStepRecommendation[] {
  const { idea, assumptions, interviewQuestions, experiments, feedbacks } = context;
  const signals = extractIdeaSignals(idea);
  const recs: NextStepRecommendation[] = [];

  const highRisk = assumptions.filter((a) => (a.risk || a.riskLevel) === 'high');
  const askedCount = interviewQuestions.filter((q) => q.status === 'Asked').length;
  const unaskedCount = interviewQuestions.length - askedCount;
  const resultsCount = getExperimentResultCount(experiments);
  const unlinkedAssumptions = assumptions.filter(
    (a) => !experiments.some((e) => e.assumption_id === a.id),
  );
  const challengedExp = experiments.find(
    (e) => e.outcomeAssessment === 'Challenges Hypothesis',
  );
  const supportedExp = experiments.find(
    (e) => e.outcomeAssessment === 'Supports Hypothesis',
  );

  // Case 1: Only basic idea entered (no assumptions, interviews, or experiments)
  if (
    assumptions.length === 0 &&
    interviewQuestions.length === 0 &&
    experiments.length === 0
  ) {
    if (signals.isAudienceBroad || signals.isProblemBrief) {
      recs.push({
        id: 'clarify-concept',
        priorityLabel: 'Step 1 · Clarify Core Details',
        title: `Sharpen who "${signals.audienceLabel}" is and their core pain`,
        description: signals.isAudienceBroad
          ? `Right now "${signals.audienceLabel}" is broad. Narrowing to one concrete early-adopter group for "${idea.title}" makes interviews and experiments realistic.`
          : `Expand on how ${signals.audienceLabel} currently experience ${signals.problemSnippet} and what triggers the frustration.`,
        actionLabel: 'Edit on Idea Canvas',
        targetRoute: 'idea-canvas',
      });
    } else {
      recs.push({
        id: 'identify-core-assumptions',
        priorityLabel: 'Step 1 · Surface Key Risks',
        title: `List risky assumptions behind "${idea.title}"`,
        description: `Write down the beliefs that must hold true for ${signals.audienceLabel} to care about ${signals.solutionSnippet}${signals.hasPricingOrFee ? ' and pay for it' : ''}.`,
        actionLabel: 'Add Assumptions',
        targetRoute: 'assumptions',
      });
    }

    recs.push({
      id: 'prepare-interviews-early',
      priorityLabel: 'Step 2 · Customer Discovery',
      title: `Prepare interview questions for ${signals.audienceLabel}`,
      description: `Draft open-ended questions to check how ${signals.audienceLabel} currently handle ${signals.problemSnippet} before building ${signals.solutionSnippet}.`,
      actionLabel: 'Open Interview Plan',
      targetRoute: 'interview-plan',
    });

    if (recs.length < 3) {
      recs.push({
        id: 'spot-first-risk',
        priorityLabel: 'Step 3 · Plan First Test',
        title: signals.isMarketplace
          ? 'Check both sides of your marketplace'
          : 'Identify who to speak with first',
        description: signals.isMarketplace
          ? `Because "${idea.title}" involves multiple sides, verify both ${signals.audienceLabel} demand and partner/supplier willingness.`
          : `Decide where to reach 5–10 people in "${signals.audienceLabel}" this week to validate that ${signals.problemSnippet} is an active pain point.`,
        actionLabel: recs[0]?.targetRoute === 'assumptions' ? 'Plan Experiments' : 'Add Assumptions',
        targetRoute: recs[0]?.targetRoute === 'assumptions' ? 'experiments' : 'assumptions',
      });
    }

    return recs.slice(0, 3);
  }

  // Case 2: Assumptions exist, interviews or experiments missing
  if (assumptions.length > 0 && experiments.length === 0) {
    const riskiest = highRisk[0] ?? assumptions[0];
    const riskLabel = (riskiest.risk || riskiest.riskLevel).toUpperCase();

    recs.push({
      id: 'test-riskiest-assumption',
      priorityLabel: `Priority · ${riskLabel} Risk`,
      title: `Test "${truncatePhrase(riskiest.text || riskiest.statement, 58)}"`,
      description: `This is one of your ${assumptions.length} saved assumptions for "${idea.title}". Design a quick experiment with clear pass/fail observations to test it directly.`,
      actionLabel: 'Create Experiment',
      targetRoute: 'experiments',
    });

    if (interviewQuestions.length === 0) {
      recs.push({
        id: 'draft-assumption-questions',
        priorityLabel: 'Customer Discovery',
        title: `Turn your ${assumptions.length} assumptions into interview questions`,
        description: `Ask ${signals.audienceLabel} about past behaviour around ${signals.problemSnippet} without pitching "${idea.title}" too early.`,
        actionLabel: 'Prepare Interview Plan',
        targetRoute: 'interview-plan',
      });
    } else if (unaskedCount > 0) {
      recs.push({
        id: 'conduct-drafted-interviews',
        priorityLabel: 'Field Work',
        title: `Conduct your ${unaskedCount} unasked customer interviews first`,
        description: `You have ${interviewQuestions.length} questions prepared for ${signals.audienceLabel}. Run conversations and mark them Asked before changing ${signals.solutionSnippet}.`,
        actionLabel: 'Open Interview Plan',
        targetRoute: 'interview-plan',
      });
    }

    if (recs.length < 3) {
      recs.push({
        id: 'broaden-risk-coverage',
        priorityLabel: 'Risk Check',
        title:
          highRisk.length === 0
            ? 'Double-check if any assumptions carry High Risk'
            : 'Review pricing, demand, and adoption risks',
        description:
          highRisk.length === 0
            ? `None of your ${assumptions.length} assumptions are marked High Risk yet. Flag the belief that would break "${idea.title}" if false.`
            : `Ensure your assumptions cover customer problem urgency, willingness to switch from current habits, and feasibility for ${signals.audienceLabel}.`,
        actionLabel: 'Review Assumptions',
        targetRoute: 'assumptions',
      });
    }

    return recs.slice(0, 3);
  }

  // Case 3: Experiments exist, but few or no results recorded yet
  if (experiments.length > 0 && resultsCount === 0) {
    const activeExp =
      experiments.find((e) => e.status === 'In Progress') ?? experiments[0];

    recs.push({
      id: 'record-first-outcome',
      priorityLabel: 'Priority · Capture Evidence',
      title: `Record observations from "${truncatePhrase(activeExp.title, 54)}"`,
      description: `Log what actually happened when you ran "${activeExp.method ? truncatePhrase(activeExp.method, 58) : 'your test'}" and select whether it supported or challenged the hypothesis.`,
      actionLabel: 'Update Experiment Result',
      targetRoute: 'experiments',
    });

    if (unaskedCount > 0 || interviewQuestions.length === 0) {
      recs.push({
        id: 'pair-interviews-with-experiment',
        priorityLabel: 'Customer Context',
        title:
          interviewQuestions.length === 0
            ? `Add interview questions for ${signals.audienceLabel}`
            : `Ask the remaining ${unaskedCount} interview ${unaskedCount === 1 ? 'question' : 'questions'}`,
        description: `Combining quantitative experiment responses with open-ended feedback from ${signals.audienceLabel} explains why users behave the way they do.`,
        actionLabel: 'Open Interview Plan',
        targetRoute: 'interview-plan',
      });
    }

    if (unlinkedAssumptions.length > 0) {
      const targetAssump =
        unlinkedAssumptions.find((a) => (a.risk || a.riskLevel) === 'high') ??
        unlinkedAssumptions[0];
      recs.push({
        id: 'cover-unlinked-assumption',
        priorityLabel: 'Coverage Gap',
        title: `Plan a test for "${truncatePhrase(targetAssump.text || targetAssump.statement, 54)}"`,
        description: `${unlinkedAssumptions.length} saved ${unlinkedAssumptions.length === 1 ? 'assumption has' : 'assumptions have'} no experiment linked yet.`,
        actionLabel: 'Add Experiment',
        targetRoute: 'experiments',
      });
    } else if (recs.length < 3) {
      recs.push({
        id: 'check-solution-scope',
        priorityLabel: 'Validation Discipline',
        title: 'Wait for test results before heavy building',
        description: `Hold off on expanding ${signals.solutionSnippet} until "${truncatePhrase(activeExp.title, 44)}" produces real behavioural evidence.`,
        actionLabel: 'Inspect Idea Overview',
        targetRoute: 'idea-details',
      });
    }

    return recs.slice(0, 3);
  }

  // Case 4: Results recorded (rich validation activity!)
  if (challengedExp) {
    recs.push({
      id: 'address-challenged-hypothesis',
      priorityLabel: 'Evidence Signal · Challenged',
      title: `Adjust after challenged test "${truncatePhrase(challengedExp.title, 50)}"`,
      description: `Recorded evidence challenged this hypothesis. Review your problem statement or target audience ("${signals.audienceLabel}") and test a refined assumption.`,
      actionLabel: 'Update Assumptions',
      targetRoute: 'assumptions',
    });
  } else if (supportedExp) {
    recs.push({
      id: 'build-on-supported-hypothesis',
      priorityLabel: 'Evidence Summary',
      title: `Build on validated signal from "${truncatePhrase(supportedExp.title, 50)}"`,
      description: `${resultsCount} of ${experiments.length} experiments have recorded outcomes. Now shift focus to remaining unverified assumptions before committing to full development.`,
      actionLabel: 'View Experiments',
      targetRoute: 'experiments',
    });
  }

  if (unlinkedAssumptions.length > 0) {
    const nextUnlinked =
      unlinkedAssumptions.find((a) => (a.risk || a.riskLevel) === 'high') ??
      unlinkedAssumptions[0];
    recs.push({
      id: 'test-remaining-uncertainty',
      priorityLabel: 'Remaining Uncertainty',
      title: `Test unverified assumption: "${truncatePhrase(nextUnlinked.text || nextUnlinked.statement, 50)}"`,
      description: `You still have ${unlinkedAssumptions.length} saved ${unlinkedAssumptions.length === 1 ? 'assumption' : 'assumptions'} without an experiment attached.`,
      actionLabel: 'Plan Next Experiment',
      targetRoute: 'experiments',
    });
  }

  if (feedbacks.length > 0) {
    const latestFb = [...feedbacks].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )[0];
    recs.push({
      id: 'incorporate-mentor-feedback',
      priorityLabel: 'Mentor Guidance',
      title: `Address mentor feedback on ${latestFb.category}`,
      description: `${latestFb.mentorName} wrote "${truncatePhrase(latestFb.title, 54)}". Turn key questions or concerns into a follow-up customer interview or experiment.`,
      actionLabel: 'View Feedback on Idea Details',
      targetRoute: 'idea-details',
    });
  } else if (!(idea.shared_with_mentors || idea.sharedWithMentor)) {
    recs.push({
      id: 'share-with-mentors',
      priorityLabel: 'Mentor Review',
      title: `Share "${idea.title}" with Entrepreneurship Mentors`,
      description: `With ${assumptions.length} assumptions, ${interviewQuestions.length} questions, and ${resultsCount} recorded experiment outcomes, a mentor can give targeted feedback.`,
      actionLabel: 'Share on Idea Details',
      targetRoute: 'idea-details',
    });
  }

  if (recs.length < 3 && unaskedCount > 0) {
    recs.push({
      id: 'finish-interview-plan',
      priorityLabel: 'Customer Discovery',
      title: `Complete your ${unaskedCount} remaining interview questions`,
      description: `Follow up with ${signals.audienceLabel} to collect direct quotes backing up your experiment outcomes.`,
      actionLabel: 'Open Interview Plan',
      targetRoute: 'interview-plan',
    });
  }

  return recs.slice(0, 3);
}

export function generateSmartAssumptionSuggestions(
  idea: StartupIdea,
  existingAssumptions: Assumption[],
): SmartAssumptionSuggestion[] {
  const signals = extractIdeaSignals(idea);
  const audience = signals.audienceLabel;
  const title = cleanText(idea.title) || 'this startup';

  const pool: SmartAssumptionSuggestion[] = [
    {
      id: 'assump-problem-frequency',
      category: 'Customer Problem',
      statement: `${audience} experience ${signals.problemSnippet} frequently enough to actively look for a better alternative.`,
      whyItMatters: `If the problem is only a minor inconvenience for ${audience}, they will ignore ${title} even if the product works smoothly.`,
      risk: 'high',
      howToValidate: `Interview 5–8 people in "${audience}" about the last time this problem happened and what it cost them in time, money, or stress.`,
    },
    {
      id: 'assump-audience-reachability',
      category: 'Target Audience',
      statement: `Early adopters within "${audience}" are easy to identify and reach directly without high marketing spend.`,
      whyItMatters: `A great idea stalls if you cannot reliably find and talk to your first 20 potential users in "${audience}".`,
      risk: signals.isAudienceBroad ? 'high' : 'medium',
      howToValidate: `List 3 real communities, campuses, or channels where ${audience} gather and try booking 5 discovery calls within 7 days.`,
    },
    {
      id: 'assump-market-demand',
      category: 'Market Demand',
      statement: `Enough people in "${audience}" already spend time or money trying to work around ${signals.problemSnippet}.`,
      whyItMatters: `Existing workarounds are one of the strongest indicators of real demand — zero current effort often means low urgency.`,
      risk: 'high',
      howToValidate: `Ask interviewees what tools, manual habits, or paid alternatives they used in the past 30 days to handle this problem.`,
    },
    {
      id: 'assump-proposed-solution',
      category: 'Proposed Solution',
      statement: `${title}'s approach (${signals.solutionSnippet}) solves the root problem noticeably better than how ${audience} cope today.`,
      whyItMatters: `Users rarely switch unless your proposed solution saves clear effort, cost, or frustration over their current routine.`,
      risk: 'medium',
      howToValidate: `Walk 5 target users through a simple paper sketch or 1-page description and observe whether they ask when they can use it.`,
    },
    {
      id: 'assump-pricing-model',
      category: 'Pricing and Business Model',
      statement: signals.hasPricingOrFee
        ? `${audience} are willing to pay enough for ${title} to cover delivery and operating costs.`
        : `${audience} (or a paying sponsor/partner) value solving ${signals.problemSnippet} enough to pay sustainably.`,
      whyItMatters: `Interest without willingness to pay leaves ${title} as a free project rather than a viable venture.`,
      risk: signals.hasPricingOrFee ? 'high' : 'medium',
      howToValidate: `Test a realistic price or fee option on a simple signup page or during pilot sign-ups and measure real commitment, not polite compliments.`,
    },
    {
      id: 'assump-user-behaviour',
      category: 'User Behaviour',
      statement: signals.isMarketplace
        ? `Both ${audience} and participating partners/providers will trust and repeat-use ${title} after trying it once.`
        : `${audience} are willing to change their current habit and adopt ${title} as part of their regular workflow.`,
      whyItMatters: `Even useful products fail when onboarding friction or trust barriers stop people from coming back a second time.`,
      risk: signals.isMarketplace ? 'high' : 'medium',
      howToValidate: signals.isMarketplace
        ? `Run a small manual concierge pilot matching a handful of ${audience} with 2–3 real providers and track repeat requests.`
        : `Observe a small test group trying a lightweight manual version of the workflow for one week and track repeat usage.`,
    },
  ];

  // Add a domain-specific extra assumption if marketplace/student/edtech
  if (signals.isMarketplace) {
    pool.splice(2, 0, {
      id: 'assump-supply-side',
      category: 'Market Demand',
      statement: `Local partners or suppliers needed for ${title} are willing to join and fulfill requests for ${audience}.`,
      whyItMatters: `A two-sided idea collapses if supply partners have low margins or too little incentive to participate.`,
      risk: 'high',
      howToValidate: `Speak directly with 5 potential partners/vendors and ask what minimum order volume or payout makes participation worthwhile.`,
    });
  } else if (signals.isEdTechOrLearning) {
    pool.splice(5, 0, {
      id: 'assump-learning-retention',
      category: 'User Behaviour',
      statement: `${audience} stick with ${title} beyond the first week when motivation drops.`,
      whyItMatters: `Learning tools often get initial sign-ups before exams or deadlines, then see steep drop-offs.`,
      risk: 'medium',
      howToValidate: `Run a 7-day manual study challenge with 5–10 students in "${audience}" and measure day-7 completion.`,
    });
  }

  const savedNormalized = new Set(
    existingAssumptions.map((a) => cleanText(a.text || a.statement).toLowerCase()),
  );

  // Put unsaved suggestions first while keeping deterministic structure
  return pool.sort((a, b) => {
    const aSaved = savedNormalized.has(cleanText(a.statement).toLowerCase()) ? 1 : 0;
    const bSaved = savedNormalized.has(cleanText(b.statement).toLowerCase()) ? 1 : 0;
    return aSaved - bSaved;
  });
}

export function generateSmartInterviewSuggestions(
  idea: StartupIdea,
  assumptions: Assumption[],
  variantSeed = 0,
): SmartInterviewQuestionSuggestion[] {
  const signals = extractIdeaSignals(idea);
  const audience = signals.audienceLabel;
  const highOrMediumAssumption =
    assumptions.find((a) => (a.risk || a.riskLevel) === 'high') ?? assumptions[0];

  const baseSets: SmartInterviewQuestionSuggestion[][] = [
    [
      {
        id: 'iq-prob-1',
        category: 'Problem Understanding',
        question: `Tell me about the last time you ran into ${signals.problemSnippet} — what were you trying to get done?`,
        whyUseful:
          'Anchors the conversation in a real past event instead of hypothetical opinions.',
      },
      {
        id: 'iq-behav-1',
        category: 'Current Behaviour',
        question: `As someone in ${audience}, what steps do you currently take when this comes up?`,
        whyUseful:
          'Reveals actual habits and whether the problem is important enough for them to take action today.',
      },
      {
        id: 'iq-alt-1',
        category: 'Existing Alternatives',
        question: `What tools, services, or workarounds have you tried before, and what felt frustrating about them?`,
        whyUseful:
          'Uncovers real competitors and gaps without leading the interviewee toward your solution.',
      },
      {
        id: 'iq-needs-1',
        category: 'Customer Needs',
        question: signals.hasPricingOrFee
          ? `How much time or money do you currently spend dealing with this issue each week or month?`
          : `If you could fix one specific bottleneck in how you handle this today, what would make the biggest difference?`,
        whyUseful:
          'Helps gauge pain severity and what value metric matters most before pitching.',
      },
      {
        id: 'iq-sol-1',
        category: 'Solution Feedback',
        question: `Thinking about your normal routine, what would stop you from switching to a new way of handling this (${signals.solutionSnippet})?`,
        whyUseful:
          'Invites honest objections and switching barriers instead of polite "yes, I would use it" answers.',
      },
    ],
    [
      {
        id: 'iq-prob-2',
        category: 'Problem Understanding',
        question: `Which part of ${signals.problemSnippet} wastes the most time or causes the most stress for you?`,
        whyUseful: 'Pinpoints the sharpest pain point so your solution focuses on what hurts most.',
      },
      {
        id: 'iq-behav-2',
        category: 'Current Behaviour',
        question: `Walk me through a typical week — how often does this issue affect you?`,
        whyUseful: 'Measures problem frequency cleanly without leading the user.',
      },
      {
        id: 'iq-alt-2',
        category: 'Existing Alternatives',
        question: `When your current workaround fails or feels inconvenient, what do you usually do instead?`,
        whyUseful: 'Highlights fallback options and when urgency peaks.',
      },
      {
        id: 'iq-needs-2',
        category: 'Customer Needs',
        question: signals.isMarketplace
          ? `What makes you trust a platform or service provider enough to use them for the first time?`
          : `What does a "good enough" outcome look like for you when dealing with this task?`,
        whyUseful: 'Surfaces trust, quality, and reliability thresholds required by early users.',
      },
      {
        id: 'iq-sol-2',
        category: 'Solution Feedback',
        question: `If you tried a simple version of ${signals.solutionSnippet} tomorrow, what would confuse you or feel unnecessary?`,
        whyUseful: 'Tests clarity and helps trim non-essential features early.',
      },
    ],
  ];

  const chosen = baseSets[Math.abs(variantSeed) % baseSets.length].map((item) => ({ ...item }));

  // Tie an extra relevant question explicitly to user's riskiest saved assumption if available,
  // while preserving coverage across all 5 categories.
  if (highOrMediumAssumption) {
    const assumptionText = cleanText(
      highOrMediumAssumption.text || highOrMediumAssumption.statement,
    );
    chosen.unshift({
      id: `iq-assump-${highOrMediumAssumption.id}-${variantSeed}`,
      category: 'Customer Needs',
      question: `Looking at your actual habits, what happened the last time you had to decide around "${lowerFirst(truncatePhrase(assumptionText, 72))}"?`,
      whyUseful:
        'Tests your saved high-priority assumption through concrete past experience rather than a yes/no pitch.',
      linkedAssumptionText: assumptionText,
    });
  }

  return chosen;
}

export function generateSmartExperimentSuggestions(
  idea: StartupIdea,
  assumptions: Assumption[],
  variantSeed = 0,
): SmartExperimentSuggestion[] {
  const signals = extractIdeaSignals(idea);
  const audience = signals.audienceLabel;
  const title = cleanText(idea.title) || 'this idea';

  const sortedAssumptions = [...assumptions].sort((a, b) => {
    const order: Record<AssumptionRiskLevel, number> = { high: 0, medium: 1, low: 2 };
    return (
      order[a.risk || a.riskLevel] - order[b.risk || b.riskLevel]
    );
  });

  const primaryAssumption = sortedAssumptions[0];
  const secondaryAssumption = sortedAssumptions[1];

  const suggestions: SmartExperimentSuggestion[] = [];

  if (primaryAssumption) {
    const text = cleanText(primaryAssumption.text || primaryAssumption.statement);
    suggestions.push({
      id: `exp-assump-${primaryAssumption.id}`,
      title: `Smoke Test: ${truncatePhrase(text, 44)}`,
      testsAssumption: text,
      assumptionId: primaryAssumption.id,
      hypothesis: `If ${truncatePhrase(text, 90)}, then at least 30% of reached "${audience}" will take a concrete action (join a waitlist, book a slot, or request access) when presented with ${title}.`,
      method: `Share a simple 1-page signup form or message describing the core promise of ${title} with 20–30 people in "${audience}" via campus groups or direct outreach.`,
      whatToObserve:
        'Number of people reached, percentage who click/read, and how many complete a real signup or reply with their specific need.',
      supportOrChallenge:
        'Supports hypothesis if ≥30% commit their email/time or request a follow-up; challenges hypothesis if fewer than 10% engage despite understanding the offer.',
    });
  } else {
    suggestions.push({
      id: 'exp-problem-demand',
      title: `Problem & Interest Check for ${truncatePhrase(title, 34)}`,
      testsAssumption: `${audience} actively want a better way to handle ${signals.problemSnippet}.`,
      assumptionId: '',
      hypothesis: `At least 6 out of 10 people reached in "${audience}" can recall a recent frustration with ${signals.problemSnippet} and express interest in trying a simpler alternative.`,
      method: `Run structured 10-minute discovery conversations with 10 people in "${audience}" using your Interview Plan questions without pitching features upfront.`,
      whatToObserve:
        'How many interviewees already tried workarounds, specific pain stories shared, and how many ask to test an early prototype.',
      supportOrChallenge:
        'Supports hypothesis if ≥6/10 report active pain and recent workarounds; challenges hypothesis if most say they rarely notice the problem.',
    });
  }

  suggestions.push({
    id: 'exp-concierge-pilot',
    title: signals.isMarketplace
      ? `Manual Concierge Match Pilot (${truncatePhrase(title, 28)})`
      : `Manual Concierge Trial with 5 Early Users`,
    testsAssumption: secondaryAssumption
      ? cleanText(secondaryAssumption.text || secondaryAssumption.statement)
      : `${audience} get real value from ${signals.solutionSnippet} even without automated software.`,
    assumptionId: secondaryAssumption?.id ?? '',
    hypothesis: `By delivering ${signals.solutionSnippet} manually for 5–8 people in "${audience}" over 5 days, at least 3 users will complete the flow and ask to use it again.`,
    method: `Use WhatsApp, Google Forms, or spreadsheets to manually deliver the core outcome of ${title} to 5–8 early participants before writing production code.`,
    whatToObserve:
      'Drop-off points during onboarding, manual time required per user, and whether users return for a second session unprompted.',
    supportOrChallenge:
      'Supports hypothesis if ≥50% complete the workflow and ask for repeat use; challenges hypothesis if participants drop off or stop replying mid-trial.',
  });

  suggestions.push({
    id: 'exp-commitment-pricing',
    title: signals.hasPricingOrFee
      ? 'Willingness-to-Pay & Fee Threshold Test'
      : 'Prototype Walkthrough & Commitment Test',
    testsAssumption: signals.hasPricingOrFee
      ? `${audience} are willing to pay the proposed price/fee for ${title}.`
      : `${audience} understand and prefer ${signals.solutionSnippet} over their current alternative.`,
    assumptionId: '',
    hypothesis: signals.hasPricingOrFee
      ? `When shown a realistic price/fee alongside ${title}'s core benefit, at least 25% of target users still choose to sign up or pre-order.`
      : `At least 60% of tested "${audience}" participants can explain ${title}'s main benefit without help and choose it over their current workaround.`,
    method: signals.hasPricingOrFee
      ? `Present two simple test tiers or fee options on a mock checkout/signup page to 15–20 prospects in "${audience}" and track click-through intent.`
      : `Show a 3-screen clickable or paper mockup of ${title} to 6–8 people in "${audience}" and ask them to talk aloud while completing the key task.`,
    whatToObserve:
      'Price objections, hesitation points, questions asked before clicking "Sign Up", and where users get stuck or lose interest.',
    supportOrChallenge:
      'Supports hypothesis if users convert or request pilot access at the test price/workflow; challenges hypothesis if price or workflow confusion causes >75% drop-off.',
  });

  if (variantSeed % 2 === 1) {
    return [...suggestions.slice(1), suggestions[0]];
  }
  return suggestions;
}

export function answerIdeaQuestion(
  rawQuestion: string,
  context: IdeaGuidanceContext,
): IdeaQaResponse {
  const { idea, assumptions, interviewQuestions, experiments, feedbacks } = context;
  const signals = extractIdeaSignals(idea);
  const q = cleanText(rawQuestion).toLowerCase();
  const askedCount = interviewQuestions.filter((item) => item.status === 'Asked').length;
  const resultsCount = getExperimentResultCount(experiments);
  const highRisks = assumptions.filter((a) => (a.risk || a.riskLevel) === 'high');

  const baseFacts: string[] = [
    `Idea: "${idea.title}" targeting ${signals.audienceLabel}.`,
    `Saved records: ${assumptions.length} assumptions (${highRisks.length} high risk), ${interviewQuestions.length} interview questions (${askedCount} asked), ${experiments.length} experiments (${resultsCount} with recorded results), ${feedbacks.length} mentor feedback entries.`,
  ];

  const disclaimer =
    'Guidance is generated from your saved VentureCheck records using rule-based validation checks — not external market research or verified demand.';

  // 1. Biggest risk
  if (
    /\b(risk|riskiest|fail|weakness|concern|danger|threat|problem with my idea)\b/.test(q)
  ) {
    if (highRisks.length > 0) {
      const top = highRisks[0];
      const hasLinkedExp = experiments.some((e) => e.assumption_id === top.id);
      return {
        answerSummary: `Your biggest recorded risk right now is the High Risk assumption: "${cleanText(top.text || top.statement)}".`,
        observedFacts: [
          ...baseFacts,
          hasLinkedExp
            ? 'You already have an experiment linked to this assumption.'
            : 'No experiment is linked to this High Risk assumption yet.',
        ],
        guidancePoints: [
          `If this belief turns out to be false, ${signals.solutionSnippet} may struggle regardless of how well it is built.`,
          hasLinkedExp
            ? 'Run that linked experiment and record real observations to confirm or challenge it.'
            : 'Design a low-effort experiment on the Experiments page to test this assumption before building.',
        ],
        suggestedRoute: {
          label: hasLinkedExp ? 'Open Experiments' : 'Test High-Risk Assumption',
          route: 'experiments',
        },
        disclaimer,
      };
    }

    if (assumptions.length > 0) {
      const first = assumptions[0];
      return {
        answerSummary: `None of your ${assumptions.length} saved assumptions are marked High Risk yet, so the primary unverified risk is whether "${cleanText(first.text || first.statement)}" holds true in real life.`,
        observedFacts: baseFacts,
        guidancePoints: [
          signals.hasPricingOrFee
            ? `Check willingness to pay and unit costs alongside customer pain for ${signals.audienceLabel}.`
            : `Verify whether ${signals.problemSnippet} happens frequently enough for ${signals.audienceLabel} to switch from current habits.`,
          'Review your Assumptions list and promote the assumption that could break the venture if wrong to High Risk.',
        ],
        suggestedRoute: { label: 'Review Assumptions', route: 'assumptions' },
        disclaimer,
      };
    }

    return {
      answerSummary: `You haven't logged any assumptions for "${idea.title}" yet. Based on your concept, the biggest unverified risk is whether ${signals.audienceLabel} experience ${signals.problemSnippet} urgently enough to adopt ${signals.solutionSnippet}.`,
      observedFacts: baseFacts,
      guidancePoints: [
        signals.isMarketplace
          ? `Because "${idea.title}" connects multiple groups, a second major risk is attracting enough supply/partners alongside ${signals.audienceLabel}.`
          : `Unverified demand and habit-switching friction are common early risks for ideas targeting ${signals.audienceLabel}.`,
        'Log 3–5 specific assumptions first so you can test the riskiest one systematically.',
      ],
      suggestedRoute: { label: 'Identify Assumptions', route: 'assumptions' },
      disclaimer,
    };
  }

  // 2. Finding first potential customers
  if (
    /\b(first|find|reach|get|customers|users|interviewees|target audience|who should i talk)\b/.test(
      q,
    )
  ) {
    const channelIdeas: string[] = [];
    if (signals.isStudentFocused) {
      channelIdeas.push(
        `Start directly on campus: student clubs, hostel/dorm group chats, library/cafeteria common spaces, and relevant university classes matching "${signals.audienceLabel}".`,
      );
    }
    if (signals.isMarketplace || signals.isFoodOrLocalCommerce) {
      channelIdeas.push(
        `Speak in person with 3–5 local vendors/providers near your target buyers in addition to interviewing ${signals.audienceLabel}.`,
      );
    }
    if (channelIdeas.length === 0) {
      channelIdeas.push(
        `Look for niche online forums, local meetups, LinkedIn/community groups, or campus networks where "${signals.audienceLabel}" already ask for help with ${signals.problemSnippet}.`,
      );
    }
    channelIdeas.push(
      'Ask every interviewee for a 10-minute conversation about how they currently handle the problem — not a sales pitch — and ask who else they know facing the same issue.',
    );
    if (signals.isAudienceBroad) {
      channelIdeas.unshift(
        `Narrow "${signals.audienceLabel}" to a tighter initial niche (for example, one campus, city neighborhood, or job role) so finding your first 10 people takes days instead of weeks.`,
      );
    }

    return {
      answerSummary: `Focus on reaching 5–10 people inside "${signals.audienceLabel}" where ${signals.problemSnippet} happens naturally.`,
      observedFacts: baseFacts,
      guidancePoints: channelIdeas,
      suggestedRoute: {
        label: 'Prepare Interview Questions',
        route: 'interview-plan',
      },
      disclaimer,
    };
  }

  // 3. Are my interview questions useful?
  if (
    /\b(interview|questions|useful|good|mom test|asking|discovery)\b/.test(q)
  ) {
    if (interviewQuestions.length === 0) {
      return {
        answerSummary: `You have not saved any interview questions for "${idea.title}" yet, so there are no saved questions to evaluate.`,
        observedFacts: baseFacts,
        guidancePoints: [
          `Start with 4–5 open-ended questions asking how ${signals.audienceLabel} currently deal with ${signals.problemSnippet}.`,
          'Avoid yes/no pitching questions like "Would you use my app?" — ask about past behaviour and existing alternatives instead.',
        ],
        suggestedRoute: { label: 'Open Interview Plan', route: 'interview-plan' },
        disclaimer,
      };
    }

    const leadingMatches = interviewQuestions.filter((item) =>
      /\b(would you|will you|do you like|do you think|would it be nice|use my|buy my|pay for my)\b/i.test(
        item.question,
      ),
    );
    const categoriesPresent = new Set(interviewQuestions.map((item) => item.category));
    const missingAngles = (
      ['Problem Understanding', 'Current Behaviour', 'Existing Alternatives'] as const
    ).filter((c) => !categoriesPresent.has(c));

    const tips: string[] = [];
    if (leadingMatches.length > 0) {
      tips.push(
        `${leadingMatches.length} saved ${leadingMatches.length === 1 ? 'question looks' : 'questions look'} potentially leading (e.g. "${truncatePhrase(leadingMatches[0].question, 62)}"). Rephrase hypothetical "would you" questions into past-behaviour prompts like "Tell me about the last time...".`,
      );
    } else {
      tips.push(
        `None of your ${interviewQuestions.length} saved questions use obvious hypothetical "would you use/buy" phrasing, which helps avoid polite false positives.`,
      );
    }

    if (missingAngles.length > 0) {
      tips.push(
        `Consider adding questions under ${missingAngles.join(' & ')} so you learn how ${signals.audienceLabel} currently solve ${signals.problemSnippet} before discussing ${signals.solutionSnippet}.`,
      );
    } else {
      tips.push(
        'Your questions cover Problem Understanding, Current Behaviour, and Existing Alternatives well.',
      );
    }

    if (askedCount === 0) {
      tips.push(
        'None of your questions are marked Asked yet — conduct 3–5 interviews and update their status as you go.',
      );
    }

    return {
      answerSummary:
        leadingMatches.length > 0
          ? `Your ${interviewQuestions.length} saved questions are a solid start, though ${leadingMatches.length} could be made less leading.`
          : `Your ${interviewQuestions.length} saved interview questions look well-structured for customer discovery.`,
      observedFacts: baseFacts,
      guidancePoints: tips,
      suggestedRoute: { label: 'Refine Interview Plan', route: 'interview-plan' },
      disclaimer,
    };
  }

  // 4. What experiment should I conduct next?
  if (/\b(experiment|test|prototype|mvp|pilot|run next)\b/.test(q)) {
    const suggestedExps = generateSmartExperimentSuggestions(idea, assumptions);
    const firstSuggestion = suggestedExps[0];
    const pendingExp = experiments.find((e) => e.status !== 'Completed');

    return {
      answerSummary: pendingExp
        ? `You already have an active experiment ("${pendingExp.title}") in "${pendingExp.status}" status — finish recording its real outcome before launching new tests.`
        : `Suggested next experiment: "${firstSuggestion.title}"`,
      observedFacts: [
        ...baseFacts,
        ...(pendingExp
          ? [`Active experiment hypothesis: "${truncatePhrase(pendingExp.hypothesis, 80)}"`]
          : []),
      ],
      guidancePoints: pendingExp
        ? [
            `Method planned: ${pendingExp.method || 'Add a concrete test method in Experiments.'}`,
            'Record what you observe and assess whether the outcome supports or challenges your hypothesis.',
          ]
        : [
            `Hypothesis to test: ${firstSuggestion.hypothesis}`,
            `Method: ${firstSuggestion.method}`,
            `What to watch for: ${firstSuggestion.supportOrChallenge}`,
          ],
      suggestedRoute: { label: 'Go to Experiments', route: 'experiments' },
      disclaimer,
    };
  }

  // 5. Mentor feedback / readiness / general "what should I validate first"
  const journey = getValidationJourney(context);
  const nextSteps = getNextStepRecommendations(context);

  if (/\b(mentor|feedback|ready|share)\b/.test(q) && feedbacks.length > 0) {
    const latest = [...feedbacks].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )[0];
    return {
      answerSummary: `You have received ${feedbacks.length} mentor feedback ${feedbacks.length === 1 ? 'entry' : 'entries'}, most recently "${latest.title}" (${latest.category}) from ${latest.mentorName}.`,
      observedFacts: [
        ...baseFacts,
        `Latest mentor note: "${truncatePhrase(latest.message, 110)}"`,
      ],
      guidancePoints: [
        nextSteps[0]?.description || journey.recommendedNextStep.whyUseful,
        'Convert mentor questions into testable assumptions or interview prompts rather than guessing.',
      ],
      suggestedRoute: {
        label: journey.recommendedNextStep.actionLabel,
        route: journey.recommendedNextStep.targetRoute,
      },
      disclaimer,
    };
  }

  // Default: What should I validate first / general contextual response
  return {
    answerSummary: journey.recommendedNextStep.title,
    observedFacts: [
      ...baseFacts,
      `Validation journey progress: ${journey.completedCount} of ${journey.totalStages} stages completed.`,
    ],
    guidancePoints: [
      journey.recommendedNextStep.whyUseful,
      ...nextSteps.slice(0, 2).map((step) => `${step.title}: ${step.description}`),
    ],
    suggestedRoute: {
      label: journey.recommendedNextStep.actionLabel,
      route: journey.recommendedNextStep.targetRoute,
    },
    disclaimer,
  };
}
