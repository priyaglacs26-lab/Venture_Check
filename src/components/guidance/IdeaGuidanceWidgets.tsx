import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Circle,
  Compass,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageCircleQuestion,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Target,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  AiChatResult,
  AiChatTurn,
  AiClientError,
  AiIdeaAnalysisResult,
  AiNextMoveItem,
  buildIdeaContextSignature,
  requestAskVentureCheck,
  requestIdeaAnalysis,
  requestNextBestMoves,
} from '../../services/aiClient';
import {
  extractIdeaSignals,
  getValidationJourney,
  IdeaGuidanceContext,
} from '../../services/guidance';
import { AppRouteId, StartupIdea } from '../../types/venture';

const STARTER_QUESTIONS = [
  'What is the biggest risk in my idea?',
  'How can I find my first customers?',
  'What should I validate first?',
  'Are my assumptions too broad?',
  'How can I improve my interview questions?',
  'What experiment should I conduct next?',
  'What can I learn from my experiment results?',
];

export function useIdeaGuidanceContext(
  idea: StartupIdea | null,
): IdeaGuidanceContext | null {
  const { store } = useVenture();

  return useMemo(() => {
    if (!idea) return null;
    const assumptions = store.assumptions.filter(
      (a) => (a.idea_id || a.ideaId) === idea.id,
    );
    const interviewQuestions = store.interviewQuestions.filter(
      (q) => (q.idea_id || q.ideaId) === idea.id,
    );
    const experiments = store.experiments.filter(
      (e) => (e.idea_id || e.ideaId) === idea.id,
    );
    const feedbacks = store.feedbacks.filter((f) => f.idea_id === idea.id);

    return {
      idea,
      assumptions,
      interviewQuestions,
      experiments,
      feedbacks,
    };
  }, [idea, store.assumptions, store.interviewQuestions, store.experiments, store.feedbacks]);
}

interface IdeaGuidanceBlockProps {
  context: IdeaGuidanceContext;
}

export function ValidationJourneySection({ context }: IdeaGuidanceBlockProps) {
  const { session, navigateTo } = useVenture();
  const isMentor = session?.role === 'entrepreneurship_mentor';
  const journey = useMemo(() => getValidationJourney(context), [context]);

  return (
    <section
      aria-labelledby={`journey-heading-${context.idea.id}`}
      className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)]"
    >
      <div className="flex flex-col gap-3 border-b border-[#ECEAF4] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id={`journey-heading-${context.idea.id}`}
            className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
          >
            Your Idea Validation Journey
          </h2>
          <p className="mt-1 text-sm text-[#524E73]">
            Progress across saved validation activities for{' '}
            <span className="font-semibold text-[#1E1B4B]">{context.idea.title}</span>.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="font-mono text-lg font-bold text-[#4338CA] tabular-nums">
            {journey.completedCount} / {journey.totalStages} stages ({journey.percentage}%)
          </p>
          <p className="text-xs text-[#6B688A]">Based strictly on saved records</p>
        </div>
      </div>

      <div
        className="mt-5 grid grid-cols-6 gap-1.5"
        aria-label={`${journey.completedCount} of ${journey.totalStages} validation stages completed`}
      >
        {journey.stages.map((stage) => (
          <div
            key={stage.stepNumber}
            className={`h-2 rounded-full transition-colors ${
              stage.completed ? 'bg-[#4338CA]' : 'bg-[#ECEAF4]'
            }`}
          />
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {journey.stages.map((stage) => (
          <button
            key={stage.stepNumber}
            type="button"
            disabled={isMentor}
            onClick={() => !isMentor && navigateTo(stage.route, context.idea.id)}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] ${
              stage.completed
                ? 'border-[#C7D2FE] bg-[#F8F9FF]'
                : 'border-[#ECEAF4] bg-[#FAF9FD]'
            } ${isMentor ? 'cursor-default' : 'hover:bg-[#EEF2FF]'}`}
          >
            {stage.completed ? (
              <CheckCircle2
                className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#15803D]"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#9B96B8]"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#6B688A] tabular-nums">
                Stage {stage.stepNumber} · {stage.completed ? 'Completed' : 'Needs attention'}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#1E1B4B] leading-snug">
                {stage.label}
              </p>
              <p className="mt-1 text-xs leading-snug text-[#524E73]">{stage.statusText}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

export function IdeaAnalysisSection({ context }: IdeaGuidanceBlockProps) {
  const { session, store } = useVenture();
  const [analysis, setAnalysis] = useState<AiIdeaAnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analyzedSignature, setAnalyzedSignature] = useState<string | null>(null);

  const contextSignature = useMemo(
    () =>
      buildIdeaContextSignature(
        context.idea,
        context.assumptions,
        context.interviewQuestions,
        context.experiments,
      ),
    [context],
  );

  const abortRef = useRef<AbortController | null>(null);
  const activeIdeaIdRef = useRef(context.idea.id);
  activeIdeaIdRef.current = context.idea.id;

  const runAnalysis = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const targetIdeaId = context.idea.id;
    const targetSignature = contextSignature;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const result = await requestIdeaAnalysis(
        session,
        context.idea,
        store,
        controller.signal,
      );
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      setAnalysis(result);
      setAnalyzedSignature(targetSignature);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      const msg =
        err instanceof AiClientError || err instanceof Error
          ? err.message
          : 'Unable to analyze this idea right now.';
      setErrorMsg(msg);
      setAnalysis(null);
    } finally {
      if (activeIdeaIdRef.current === targetIdeaId) {
        setIsLoading(false);
      }
    }
  }, [session, context.idea, store, contextSignature]);

  useEffect(() => {
    setAnalysis(null);
    setErrorMsg(null);
    setAnalyzedSignature(null);
    void runAnalysis();
    return () => {
      abortRef.current?.abort();
    };
  }, [context.idea.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const isStale = Boolean(
    analysis && analyzedSignature && analyzedSignature !== contextSignature,
  );

  return (
    <section
      id="ai-idea-analysis-section"
      aria-labelledby={`ai-analysis-heading-${context.idea.id}`}
      className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEAF4] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id={`ai-analysis-heading-${context.idea.id}`}
              className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
            >
              AI Idea Analysis
            </h2>
            <p className="mt-0.5 text-sm text-[#524E73]">
              Live Gemini analysis of{' '}
              <span className="font-semibold text-[#1E1B4B]">{context.idea.title}</span> using
              only its saved records.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void runAnalysis()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4338CA]" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
          )}
          <span>{isLoading ? 'Analyzing...' : 'Refresh Analysis'}</span>
        </button>
      </div>

      {isStale && !isLoading && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 px-4 py-2.5 text-xs text-[#312E59]">
          <span>
            You updated saved records for this idea. Refresh to analyze the latest information.
          </span>
          <button
            type="button"
            onClick={() => void runAnalysis()}
            className="font-semibold text-[#4338CA] hover:underline"
          >
            Update Analysis Now
          </button>
        </div>
      )}

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex items-center gap-3 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] px-5 py-6 text-sm text-[#312E59]"
        >
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#4338CA]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#1E1B4B]">
              Analyzing "{context.idea.title}" with Gemini AI...
            </p>
            <p className="mt-0.5 text-xs text-[#6B688A]">
              Reviewing your idea details, {context.assumptions.length} assumptions,{' '}
              {context.interviewQuestions.length} interview questions, and{' '}
              {context.experiments.length} experiments.
            </p>
          </div>
        </div>
      )}

      {!isLoading && errorMsg && (
        <div
          role="alert"
          className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-4 py-4 text-sm text-[#9A3429] sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#D9483B]" />
            <div>
              <p className="font-semibold text-[#7F1D1D]">AI Analysis Unavailable</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9A3429]">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void runAnalysis()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F4C7BF] bg-white px-3 text-xs font-semibold text-[#9A3429] hover:bg-[#FFE8E2] self-start sm:self-center whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!isLoading && !errorMsg && analysis && (
        <div className="mt-5 space-y-5">
          {/* Understanding, Problem Clarity, Audience Suitability */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <p className="text-xs font-semibold text-[#4338CA]">Idea Understanding</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#1E1B4B]">
                {analysis.ideaUnderstanding}
              </p>
            </div>
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <p className="text-xs font-semibold text-[#4338CA]">Problem Clarity</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#312E59]">
                {analysis.problemClarity}
              </p>
            </div>
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
              <p className="text-xs font-semibold text-[#4338CA]">Audience Suitability</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#312E59]">
                {analysis.audienceSuitability}
              </p>
            </div>
          </div>

          {/* Verified Saved Facts vs AI Suggestions */}
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4]/60 p-4">
            <p className="text-xs font-semibold text-[#15803D]">
              Observed Facts from Your Saved Records (Verified)
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#166534]">
              {analysis.verifiedFacts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#ECEAF4] bg-white p-4">
              <p className="text-xs font-semibold text-[#15803D]">
                Possible Strengths (AI Suggestions)
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#312E59]">
                {analysis.possibleStrengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#ECEAF4] bg-white p-4">
              <p className="text-xs font-semibold text-[#B45309]">
                Potential Weaknesses (AI Suggestions)
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#312E59]">
                {analysis.potentialWeaknesses.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#F3D7B6] bg-[#FFF8F0]/70 p-4">
              <p className="text-xs font-semibold text-[#9A3412]">Missing Information</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#7A4414]">
                {analysis.missingInformation.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-4">
              <p className="text-xs font-semibold text-[#B91C1C]">Important Risks</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#7F1D1D]">
                {analysis.importantRisks.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-[#C7D2FE] bg-[#F8F9FF] p-4">
            <p className="text-xs font-semibold text-[#3730A3]">
              Areas Needing Customer Validation
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#312E59]">
              {analysis.areasNeedingValidation.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <p className="text-[11px] text-[#6B688A]">{analysis.disclaimer}</p>
        </div>
      )}
    </section>
  );
}

export function WhatsNextSection({
  context,
  headingSuffix,
  highlightTopMove = false,
}: IdeaGuidanceBlockProps & { headingSuffix?: string; highlightTopMove?: boolean }) {
  const { session, store, navigateTo } = useVenture();
  const isMentor = session?.role === 'entrepreneurship_mentor';
  const [moves, setMoves] = useState<AiNextMoveItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fetchedSignature, setFetchedSignature] = useState<string | null>(null);

  const signals = useMemo(() => extractIdeaSignals(context.idea), [context.idea]);
  const contextSignature = useMemo(
    () =>
      buildIdeaContextSignature(
        context.idea,
        context.assumptions,
        context.interviewQuestions,
        context.experiments,
      ),
    [context],
  );

  const abortRef = useRef<AbortController | null>(null);
  const activeIdeaIdRef = useRef(context.idea.id);
  activeIdeaIdRef.current = context.idea.id;

  const fetchNextMoves = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const targetIdeaId = context.idea.id;
    const targetSig = contextSignature;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const nextMoves = await requestNextBestMoves(
        session,
        context.idea,
        store,
        controller.signal,
      );
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      setMoves(nextMoves);
      setFetchedSignature(targetSig);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      const msg =
        err instanceof AiClientError || err instanceof Error
          ? err.message
          : 'Unable to load next-step recommendations right now.';
      setErrorMsg(msg);
      setMoves([]);
    } finally {
      if (activeIdeaIdRef.current === targetIdeaId) {
        setIsLoading(false);
      }
    }
  }, [session, context.idea, store, contextSignature]);

  useEffect(() => {
    setMoves([]);
    setErrorMsg(null);
    setFetchedSignature(null);
    void fetchNextMoves();
    return () => {
      abortRef.current?.abort();
    };
  }, [context.idea.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const isStale = Boolean(
    moves.length > 0 && fetchedSignature && fetchedSignature !== contextSignature,
  );
  const topMove = highlightTopMove && moves.length > 0 ? moves[0] : null;
  const gridMoves = topMove ? moves.slice(1) : moves;

  return (
    <section
      aria-labelledby={`whats-next-heading-${context.idea.id}`}
      className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEAF4] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
            <Target className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id={`whats-next-heading-${context.idea.id}`}
              className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
            >
              Your Next Best Move{headingSuffix ? ` ${headingSuffix}` : ''}
            </h2>
            <p className="mt-0.5 text-sm text-[#524E73]">
              AI-recommended next validation actions tailored to{' '}
              <span className="font-semibold text-[#1E1B4B]">{context.idea.title}</span> and its
              latest saved progress.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void fetchNextMoves()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4338CA]" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
          )}
          <span>{isLoading ? 'Generating...' : 'Refresh Moves'}</span>
        </button>
      </div>

      {signals.missingInfoNotes.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#F3D7B6] bg-[#FFF8F0] px-4 py-3 text-xs text-[#7A4414]">
          <p className="font-semibold text-[#5C310C]">Details worth clarifying:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {signals.missingInfoNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {isStale && !isLoading && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 px-4 py-2.5 text-xs text-[#312E59]">
          <span>
            Saved progress changed since these moves were generated. Refresh to see updated
            recommendations.
          </span>
          <button
            type="button"
            onClick={() => void fetchNextMoves()}
            className="font-semibold text-[#4338CA] hover:underline"
          >
            Refresh Now
          </button>
        </div>
      )}

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex items-center gap-3 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] px-5 py-6 text-sm text-[#312E59]"
        >
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#4338CA]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#1E1B4B]">
              Generating Your Next Best Moves for "{context.idea.title}"...
            </p>
            <p className="mt-0.5 text-xs text-[#6B688A]">
              Evaluating your saved assumptions, interviews, and experiment outcomes.
            </p>
          </div>
        </div>
      )}

      {!isLoading && errorMsg && (
        <div
          role="alert"
          className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-4 py-4 text-sm text-[#9A3429] sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#D9483B]" />
            <div>
              <p className="font-semibold text-[#7F1D1D]">
                Could Not Load AI Recommendations
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9A3429]">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void fetchNextMoves()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F4C7BF] bg-white px-3 text-xs font-semibold text-[#9A3429] hover:bg-[#FFE8E2] self-start sm:self-center whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!isLoading && !errorMsg && topMove && (
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold text-[#3730A3]">{topMove.priorityLabel}</p>
            <h3 className="font-display text-lg font-bold text-[#1E1B4B]">{topMove.title}</h3>
            <p className="text-sm leading-relaxed text-[#312E59]">{topMove.whatToDo}</p>
            <p className="text-xs leading-relaxed text-[#524E73]">
              <strong className="text-[#1E1B4B]">Why it matters:</strong> {topMove.whyItMatters}
            </p>
            <p className="text-xs leading-relaxed text-[#524E73]">
              <strong className="text-[#1E1B4B]">Based on your records:</strong>{' '}
              {topMove.supportingEvidence}
            </p>
          </div>
          {!isMentor && (
            <button
              type="button"
              onClick={() => navigateTo(topMove.targetRoute, context.idea.id)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all hover:bg-[#3730A3] whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <span>{topMove.actionLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {!isLoading && !errorMsg && gridMoves.length > 0 && (
        <div
          className={`mt-5 grid grid-cols-1 gap-4 ${
            gridMoves.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
          }`}
        >
          {gridMoves.map((rec) => (
            <article
              key={rec.id}
              className="flex flex-col justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 transition-colors hover:border-[#C7D2FE] hover:bg-white"
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#4338CA]">{rec.priorityLabel}</p>
                <h3 className="font-display text-base font-bold leading-snug text-[#1E1B4B]">
                  {rec.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#312E59]">{rec.whatToDo}</p>
                <p className="text-xs leading-relaxed text-[#524E73]">
                  <span className="font-semibold text-[#1E1B4B]">Why it matters: </span>
                  {rec.whyItMatters}
                </p>
                <p className="text-xs leading-relaxed text-[#524E73]">
                  <span className="font-semibold text-[#1E1B4B]">Supporting context: </span>
                  {rec.supportingEvidence}
                </p>
              </div>

              {!isMentor && (
                <button
                  type="button"
                  onClick={() => navigateTo(rec.targetRoute, context.idea.id)}
                  className="mt-4 inline-flex h-10 w-full items-center justify-between rounded-xl border border-[#DFDCEB] bg-white px-3.5 text-xs font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                >
                  <span>{rec.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

interface QaTurn {
  id: string;
  question: string;
  response: AiChatResult;
}

export function AskAboutIdeaSection({ context }: IdeaGuidanceBlockProps) {
  const { session, store, navigateTo } = useVenture();
  const isMentor = session?.role === 'entrepreneurship_mentor';
  const [questionInput, setQuestionInput] = useState('');
  const [threadsByIdeaId, setThreadsByIdeaId] = useState<Record<string, QaTurn[]>>({});
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const activeIdeaIdRef = useRef(context.idea.id);
  activeIdeaIdRef.current = context.idea.id;

  useEffect(() => {
    setChatError(null);
    setIsSending(false);
    setQuestionInput('');
    return () => {
      abortRef.current?.abort();
    };
  }, [context.idea.id]);

  const currentThread = threadsByIdeaId[context.idea.id] ?? [];

  const submitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isSending) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const targetIdeaId = context.idea.id;
    const priorHistory: AiChatTurn[] = (threadsByIdeaId[targetIdeaId] ?? [])
      .slice()
      .reverse()
      .flatMap((turn) => [
        { role: 'user' as const, text: turn.question },
        {
          role: 'model' as const,
          text: `${turn.response.answerSummary} ${turn.response.guidancePoints.join(' ')}`,
        },
      ]);

    setIsSending(true);
    setChatError(null);

    try {
      const reply = await requestAskVentureCheck(
        session,
        context.idea,
        store,
        trimmed,
        priorHistory,
        controller.signal,
      );
      if (activeIdeaIdRef.current !== targetIdeaId) return;

      const turn: QaTurn = {
        id: `qa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        question: trimmed,
        response: reply,
      };

      setThreadsByIdeaId((prev) => ({
        ...prev,
        [targetIdeaId]: [turn, ...(prev[targetIdeaId] ?? [])].slice(0, 12),
      }));
      setQuestionInput('');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      const msg =
        err instanceof AiClientError || err instanceof Error
          ? err.message
          : 'Unable to get an AI response right now.';
      setChatError(msg);
    } finally {
      if (activeIdeaIdRef.current === targetIdeaId) {
        setIsSending(false);
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuestion(questionInput);
  };

  const handleNewConversation = () => {
    abortRef.current?.abort();
    setThreadsByIdeaId((prev) => ({ ...prev, [context.idea.id]: [] }));
    setChatError(null);
    setIsSending(false);
    setQuestionInput('');
  };

  const handleOpenRoute = (route: AppRouteId) => {
    navigateTo(route, context.idea.id);
  };

  return (
    <section
      aria-labelledby={`ask-idea-heading-${context.idea.id}`}
      className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEAF4] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
            <MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id={`ask-idea-heading-${context.idea.id}`}
              className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
            >
              Ask VentureCheck
            </h2>
            <p className="mt-0.5 text-sm text-[#524E73]">
              Have a real AI mentor conversation about{' '}
              <span className="font-semibold text-[#1E1B4B]">{context.idea.title}</span> —
              supports follow-ups using only this idea&apos;s saved records.
            </p>
          </div>
        </div>

        {currentThread.length > 0 && (
          <button
            type="button"
            onClick={handleNewConversation}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
            <span>New Conversation</span>
          </button>
        )}
      </div>

      {/* Starter Prompt Buttons */}
      <div className="mt-4">
        <p className="text-xs font-medium text-[#6B688A]">Suggested questions to ask:</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {STARTER_QUESTIONS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isSending}
              onClick={() => void submitQuestion(prompt)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3 text-xs font-medium text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Question Input */}
      <form onSubmit={handleFormSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <label htmlFor={`ask-input-${context.idea.id}`} className="sr-only">
          Ask VentureCheck about {context.idea.title}
        </label>
        <input
          id={`ask-input-${context.idea.id}`}
          type="text"
          value={questionInput}
          disabled={isSending}
          onChange={(e) => setQuestionInput(e.target.value)}
          placeholder={`Ask a question or follow-up about "${context.idea.title}"...`}
          className="h-11 flex-1 rounded-xl border border-[#DFDCEB] bg-white px-3.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 disabled:bg-[#FAF9FD]"
        />
        <button
          type="submit"
          disabled={!questionInput.trim() || isSending}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white transition-all hover:bg-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isSending ? 'Thinking...' : 'Ask VentureCheck'}</span>
        </button>
      </form>

      {isSending && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 px-4 py-3 text-xs font-medium text-[#3730A3]"
        >
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
          <span>Thinking through "{context.idea.title}" with Gemini AI...</span>
        </div>
      )}

      {chatError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-4 py-3 text-xs text-[#9A3429]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D9483B]" aria-hidden="true" />
          <span>{chatError}</span>
        </div>
      )}

      {/* Contextual Conversation Thread */}
      {currentThread.length === 0 ? (
        <div className="mt-5 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] px-4 py-5 text-center">
          <p className="text-sm font-medium text-[#312E59]">
            Select a prompt above or ask your own question about {context.idea.title}.
          </p>
          <p className="mt-1 text-xs text-[#6B688A]">
            You can ask follow-up questions within this conversation, and start a fresh thread
            anytime.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {currentThread.map((turn) => (
            <article
              key={turn.id}
              className="rounded-xl border border-[#E6E4F0] bg-[#FAF9FD] p-4 sm:p-5 space-y-3"
            >
              <div className="border-b border-[#ECEAF4] pb-2.5">
                <p className="text-xs font-semibold text-[#4338CA]">Your Question</p>
                <p className="mt-0.5 font-display text-sm font-bold text-[#1E1B4B]">
                  {turn.question}
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-[#1E1B4B] leading-snug">
                  {turn.response.answerSummary}
                </p>

                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-[#ECEAF4] bg-white p-3">
                    <p className="text-xs font-semibold text-[#312E59]">
                      Observed in Your Saved Records
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#524E73]">
                      {turn.response.observedFacts.map((fact) => (
                        <li key={fact}>{fact}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-[#C7D2FE] bg-[#F8F9FF] p-3">
                    <p className="text-xs font-semibold text-[#3730A3]">
                      Mentor Suggestions (Unverified Until Tested)
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#312E59]">
                      {turn.response.guidancePoints.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[11px] text-[#6B688A]">{turn.response.disclaimer}</p>
                {!isMentor && turn.response.suggestedRoute && (
                  <button
                    type="button"
                    onClick={() =>
                      turn.response.suggestedRoute &&
                      handleOpenRoute(turn.response.suggestedRoute.route)
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C7D2FE] bg-white px-3 text-xs font-semibold text-[#3730A3] hover:bg-[#EEF2FF] whitespace-nowrap shrink-0"
                  >
                    <span>{turn.response.suggestedRoute.label}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function DashboardGuidanceSection() {
  const {
    session,
    founderIdeas,
    selectedIdeaId,
    selectIdea,
    openCreateIdeaOnCanvas,
  } = useVenture();

  const isMentor = session?.role === 'entrepreneurship_mentor';

  const activeIdea = useMemo(() => {
    if (isMentor || founderIdeas.length === 0) return null;
    if (selectedIdeaId) {
      const matched = founderIdeas.find((idea) => idea.id === selectedIdeaId);
      if (matched) return matched;
    }
    return founderIdeas[0];
  }, [isMentor, founderIdeas, selectedIdeaId]);

  const context = useIdeaGuidanceContext(activeIdea);

  if (isMentor) return null;

  if (!activeIdea || !context) {
    return (
      <section
        aria-labelledby="smart-guidance-empty-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)] sm:p-7"
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="smart-guidance-empty-heading"
                className="font-display text-lg font-bold text-[#1E1B4B]"
              >
                AI Startup Mentor &amp; Validation Guidance
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#524E73]">
                Enter your first startup idea on the Idea Canvas to unlock AI-powered next moves,
                tailored assumption ideas, interview prompts, experiment suggestions, and Ask
                VentureCheck.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateIdeaOnCanvas}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create First Idea</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Idea Selector Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E6E4F0] bg-white px-5 py-4 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.04)] sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5 min-w-0">
          <Lightbulb className="h-4.5 w-4.5 shrink-0 text-[#4338CA]" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6B688A]">Active AI Guidance Focus</p>
            <p className="truncate font-display text-sm font-bold text-[#1E1B4B]">
              {activeIdea.title}{' '}
              <span className="font-sans font-normal text-[#6B688A]">
                · For {activeIdea.targetAudience}
              </span>
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72 shrink-0">
          <label htmlFor="dashboard-guidance-idea-select" className="sr-only">
            Select startup idea for AI guidance
          </label>
          <select
            id="dashboard-guidance-idea-select"
            value={activeIdea.id}
            onChange={(e) => selectIdea(e.target.value)}
            className="h-10 w-full appearance-none rounded-xl border border-[#DFDCEB] bg-[#FAF9FD] pr-9 pl-3.5 text-sm font-semibold text-[#1E1B4B] focus:border-[#4338CA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
          >
            {founderIdeas.map((idea) => (
              <option key={idea.id} value={idea.id}>
                {idea.title}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6B688A]"
            aria-hidden="true"
          />
        </div>
      </div>

      <WhatsNextSection context={context} highlightTopMove />
      <ValidationJourneySection context={context} />
      <AskAboutIdeaSection context={context} />
    </div>
  );
}
