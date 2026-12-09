import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FlaskConical,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  AiAssumptionCategory,
  AiAssumptionSuggestionItem,
  AiClientError,
  AiExperimentSuggestionItem,
  AiInterviewSuggestionItem,
  buildIdeaContextSignature,
  requestAiAssumptions,
  requestAiExperiments,
  requestAiInterviewQuestions,
} from '../../services/aiClient';
import {
  Assumption,
  AssumptionRiskLevel,
  Experiment,
  InterviewQuestion,
  InterviewQuestionCategory,
  StartupIdea,
} from '../../types/venture';
import { generateSmartInterviewSuggestions } from '../../services/guidance';

const ASSUMPTION_CATEGORIES: ('All' | AiAssumptionCategory)[] = [
  'All',
  'Customer Problem',
  'Target Audience',
  'Market Demand',
  'Proposed Solution',
  'Pricing and Business Model',
  'User Behaviour',
];

const RISK_LABEL_MAP: Record<AssumptionRiskLevel, { label: string; colorClass: string }> = {
  high: { label: 'Suggested Risk: High', colorClass: 'text-[#B91C1C]' },
  medium: { label: 'Suggested Risk: Medium', colorClass: 'text-[#B45309]' },
  low: { label: 'Suggested Risk: Low', colorClass: 'text-[#15803D]' },
};

function normalizeStr(v: string): string {
  return v.replace(/\s+/g, ' ').trim().toLowerCase();
}

function hasSufficientIdeaDetails(idea: StartupIdea): boolean {
  return Boolean(
    idea.title.trim() &&
      idea.targetAudience.trim() &&
      idea.problemStatement.trim() &&
      (idea.proposedSolution || idea.valueProposition || '').trim(),
  );
}

interface SmartAssumptionsPanelProps {
  idea: StartupIdea;
  existingAssumptions: Assumption[];
  onAddSuggestion: (suggestion: AiAssumptionSuggestionItem) => void;
  onEditIdea?: () => void;
}

export function SmartAssumptionsPanel({
  idea,
  existingAssumptions,
  onAddSuggestion,
  onEditIdea,
}: SmartAssumptionsPanelProps) {
  const { session, store } = useVenture();
  const [categoryFilter, setCategoryFilter] = useState<'All' | AiAssumptionCategory>('All');
  const [suggestions, setSuggestions] = useState<AiAssumptionSuggestionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedSignature, setGeneratedSignature] = useState<string | null>(null);

  const canGenerate = hasSufficientIdeaDetails(idea);
  const ideaQuestions = useMemo(
    () => store.interviewQuestions.filter((q) => (q.idea_id || q.ideaId) === idea.id),
    [store.interviewQuestions, idea.id],
  );
  const ideaExperiments = useMemo(
    () => store.experiments.filter((e) => (e.idea_id || e.ideaId) === idea.id),
    [store.experiments, idea.id],
  );

  const contextSignature = useMemo(
    () =>
      buildIdeaContextSignature(
        idea,
        existingAssumptions,
        ideaQuestions,
        ideaExperiments,
      ),
    [idea, existingAssumptions, ideaQuestions, ideaExperiments],
  );

  const abortRef = useRef<AbortController | null>(null);
  const activeIdeaIdRef = useRef(idea.id);
  activeIdeaIdRef.current = idea.id;

  const generateAssumptions = useCallback(async () => {
    if (!hasSufficientIdeaDetails(idea)) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const targetIdeaId = idea.id;
    const targetSig = contextSignature;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const items = await requestAiAssumptions(session, idea, store, controller.signal);
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      setSuggestions(items);
      setGeneratedSignature(targetSig);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      const msg =
        err instanceof AiClientError || err instanceof Error
          ? err.message
          : 'Unable to generate AI assumption suggestions right now.';
      setErrorMsg(msg);
      setSuggestions([]);
    } finally {
      if (activeIdeaIdRef.current === targetIdeaId) {
        setIsLoading(false);
      }
    }
  }, [session, idea, store, contextSignature]);

  useEffect(() => {
    setCategoryFilter('All');
    setSuggestions([]);
    setErrorMsg(null);
    setGeneratedSignature(null);
    if (canGenerate) {
      void generateAssumptions();
    } else {
      abortRef.current?.abort();
      setIsLoading(false);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [idea.id, canGenerate]); // eslint-disable-line react-hooks/exhaustive-deps

  const savedSet = useMemo(
    () =>
      new Set(
        existingAssumptions.map((item) => normalizeStr(item.text || item.statement)),
      ),
    [existingAssumptions],
  );

  const filtered = useMemo(() => {
    if (categoryFilter === 'All') return suggestions;
    return suggestions.filter((item) => item.category === categoryFilter);
  }, [suggestions, categoryFilter]);

  const isStale = Boolean(
    suggestions.length > 0 && generatedSignature && generatedSignature !== contextSignature,
  );

  if (!canGenerate) {
    return (
      <section className="rounded-2xl border border-[#E6E4F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1E1B4B]">
              AI Assumption Suggestions
            </h2>
            <p className="mt-1 text-sm text-[#524E73]">
              Add a complete Target Audience, Problem Statement, and Proposed Solution on Idea
              Canvas to generate AI-tailored assumption ideas for {idea.title}.
            </p>
          </div>
          {onEditIdea && (
            <button
              type="button"
              onClick={onEditIdea}
              className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3] whitespace-nowrap shrink-0"
            >
              Complete Idea Details
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="smart-assumptions-heading"
      className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
    >
      <div className="flex flex-col gap-3 border-b border-[#ECEAF4] pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="smart-assumptions-heading"
              className="font-display text-lg font-bold text-[#1E1B4B]"
            >
              AI-Suggested Assumptions for {idea.title}
            </h2>
            <p className="mt-0.5 text-sm text-[#524E73]">
              Generated by Gemini AI for{' '}
              <span className="font-medium text-[#1E1B4B]">{idea.targetAudience}</span>. Nothing
              is saved until you click &ldquo;Add to My Assumptions&rdquo;.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void generateAssumptions()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 self-start"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4338CA]" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
          )}
          <span>{isLoading ? 'Generating...' : 'Regenerate Assumptions'}</span>
        </button>
      </div>

      {isStale && !isLoading && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 px-4 py-2.5 text-xs text-[#312E59]">
          <span>
            You updated saved assumptions or idea details. Regenerate to get fresh AI suggestions
            that avoid duplicates.
          </span>
          <button
            type="button"
            onClick={() => void generateAssumptions()}
            className="font-semibold text-[#4338CA] hover:underline"
          >
            Regenerate Now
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
              Identifying key assumptions for &ldquo;{idea.title}&rdquo; with Gemini AI...
            </p>
            <p className="mt-0.5 text-xs text-[#6B688A]">
              Covering Customer Problem, Target Audience, Market Demand, Proposed Solution, Pricing,
              and User Behaviour.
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
                AI Assumption Suggestions Unavailable
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9A3429]">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void generateAssumptions()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F4C7BF] bg-white px-3 text-xs font-semibold text-[#9A3429] hover:bg-[#FFE8E2] self-start sm:self-center whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!isLoading && !errorMsg && suggestions.length > 0 && (
        <>
          {/* Category Filter */}
          <div
            role="group"
            aria-label="Filter suggested assumption categories"
            className="mt-4 flex flex-wrap gap-1.5"
          >
            {ASSUMPTION_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-[#EEF2FF] font-semibold text-[#3730A3]'
                    : 'border border-[#E6E4F0] bg-[#FAF9FD] text-[#524E73] hover:text-[#1E1B4B]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] px-4 py-6 text-center text-xs text-[#524E73]">
              No generated assumptions matched the &ldquo;{categoryFilter}&rdquo; category. Select{' '}
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className="font-semibold text-[#4338CA] hover:underline"
              >
                All
              </button>{' '}
              or regenerate.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {filtered.map((item) => {
                const isSaved = savedSet.has(normalizeStr(item.statement));
                const riskMeta = RISK_LABEL_MAP[item.risk] ?? RISK_LABEL_MAP.medium;

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-semibold text-[#4338CA]">{item.category}</span>
                        <span className="text-[#C9C5DF]" aria-hidden="true">
                          ·
                        </span>
                        <span className={`font-semibold ${riskMeta.colorClass}`}>
                          {riskMeta.label}
                        </span>
                      </div>

                      <h3 className="mt-2 font-display text-sm font-bold leading-snug text-[#1E1B4B]">
                        {item.statement}
                      </h3>

                      <div className="mt-3 space-y-2 text-xs leading-relaxed text-[#524E73]">
                        <p>
                          <span className="font-semibold text-[#312E59]">Why it matters: </span>
                          {item.whyItMatters}
                        </p>
                        <p>
                          <span className="font-semibold text-[#312E59]">How to validate: </span>
                          {item.howToValidate}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => onAddSuggestion(item)}
                      className={`mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isSaved
                          ? 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] cursor-default'
                          : 'bg-[#4338CA] text-white hover:bg-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Added to My Assumptions</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add to My Assumptions</span>
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}

const INTERVIEW_SUGGESTION_CATEGORIES: Array<{
  code: string;
  id: InterviewQuestionCategory;
  description: string;
}> = [
  {
    code: 'A',
    id: 'Problem Understanding',
    description: 'Discover whether the target audience actually experiences this problem.',
  },
  {
    code: 'B',
    id: 'Current Behaviour',
    description: 'Understand how people currently deal with the problem in daily life.',
  },
  {
    code: 'C',
    id: 'Existing Alternatives',
    description: 'Explore tools, services, or workarounds they currently rely on.',
  },
  {
    code: 'D',
    id: 'Customer Needs',
    description: 'Uncover what improvements, outcomes, or support they value most.',
  },
  {
    code: 'E',
    id: 'Solution Feedback',
    description: 'Explore reactions to the proposed solution without assuming adoption.',
  },
];

interface SmartInterviewSuggestionsPanelProps {
  idea: StartupIdea;
  assumptions: Assumption[];
  existingQuestions: InterviewQuestion[];
  onAddSelectedQuestions: (selected: AiInterviewSuggestionItem[]) => void;
  onUseSuggestionDraft?: (suggestion: AiInterviewSuggestionItem) => void;
  onEditIdea?: () => void;
}

export function SmartInterviewSuggestionsPanel({
  idea,
  assumptions,
  existingQuestions,
  onAddSelectedQuestions,
  onUseSuggestionDraft,
  onEditIdea,
}: SmartInterviewSuggestionsPanelProps) {
  const { session, store } = useVenture();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<AiInterviewSuggestionItem[]>([]);
  const [sourceMode, setSourceMode] = useState<'ai' | 'rule_based'>('ai');
  const [aiErrorNote, setAiErrorNote] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [generatedSignature, setGeneratedSignature] = useState<string | null>(null);
  const [ruleRound, setRuleRound] = useState(0);
  const [categoryTab, setCategoryTab] = useState<'all' | InterviewQuestionCategory>('all');
  const regenerationRoundRef = useRef(0);

  const canGenerate = hasSufficientIdeaDetails(idea);
  const ideaExperiments = useMemo(
    () => store.experiments.filter((e) => (e.idea_id || e.ideaId) === idea.id),
    [store.experiments, idea.id],
  );

  const contextSignature = useMemo(
    () =>
      buildIdeaContextSignature(idea, assumptions, existingQuestions, ideaExperiments),
    [idea, assumptions, existingQuestions, ideaExperiments],
  );

  const abortRef = useRef<AbortController | null>(null);
  const activeIdeaIdRef = useRef(idea.id);
  activeIdeaIdRef.current = idea.id;

  const ruleBasedSuggestions = useMemo<AiInterviewSuggestionItem[]>(() => {
    return generateSmartInterviewSuggestions(idea, assumptions, ruleRound);
  }, [idea, assumptions, ruleRound]);

  const fetchQuestions = useCallback(
    async (isRegenerate = false) => {
      if (!hasSufficientIdeaDetails(idea)) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (isRegenerate) {
        regenerationRoundRef.current += 1;
      }

      const variantNote = isRegenerate
        ? `Provide a fresh set of discovery angles (round #${regenerationRoundRef.current}) avoiding the previously suggested phrasing.`
        : undefined;

      const targetIdeaId = idea.id;
      const targetSig = contextSignature;
      setIsLoading(true);
      setAiErrorNote(null);
      setSelectedIds([]);

      try {
        const items = await requestAiInterviewQuestions(
          session,
          idea,
          store,
          variantNote,
          controller.signal,
        );
        if (activeIdeaIdRef.current !== targetIdeaId) return;
        setAiSuggestions(items);
        setSourceMode('ai');
        setGeneratedSignature(targetSig);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (activeIdeaIdRef.current !== targetIdeaId) return;
        const msg =
          err instanceof AiClientError || err instanceof Error
            ? err.message
            : 'Connected AI service is currently unavailable.';
        // Transparent fallback to clearly labeled rule-based suggestions
        setAiSuggestions([]);
        setSourceMode('rule_based');
        setAiErrorNote(msg);
      } finally {
        if (activeIdeaIdRef.current === targetIdeaId) {
          setIsLoading(false);
        }
      }
    },
    [session, idea, store, contextSignature],
  );

  useEffect(() => {
    regenerationRoundRef.current = 0;
    setRuleRound(0);
    setCategoryTab('all');
    setSelectedIds([]);
    setAiSuggestions([]);
    setAiErrorNote(null);
    setGeneratedSignature(null);
    if (canGenerate) {
      setSourceMode('ai');
      void fetchQuestions(false);
    } else {
      abortRef.current?.abort();
      setIsLoading(false);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [idea.id, canGenerate]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeSuggestions =
    sourceMode === 'ai' && aiSuggestions.length > 0 ? aiSuggestions : ruleBasedSuggestions;

  const savedQuestionSet = useMemo(
    () => new Set(existingQuestions.map((q) => normalizeStr(q.question))),
    [existingQuestions],
  );

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectedItems = useMemo(
    () =>
      activeSuggestions.filter(
        (item) =>
          selectedIds.includes(item.id) && !savedQuestionSet.has(normalizeStr(item.question)),
      ),
    [activeSuggestions, selectedIds, savedQuestionSet],
  );

  const handleAddSelected = () => {
    if (selectedItems.length === 0) return;
    onAddSelectedQuestions(selectedItems);
    setSelectedIds([]);
  };

  const handleAddSingle = (item: AiInterviewSuggestionItem) => {
    if (savedQuestionSet.has(normalizeStr(item.question))) return;
    onAddSelectedQuestions([item]);
    setSelectedIds((prev) => prev.filter((id) => id !== item.id));
  };

  const handleRegenerate = () => {
    if (sourceMode === 'ai') {
      void fetchQuestions(true);
    } else {
      setRuleRound((prev) => prev + 1);
      setSelectedIds([]);
    }
  };

  const isStale = Boolean(
    sourceMode === 'ai' &&
      aiSuggestions.length > 0 &&
      generatedSignature &&
      generatedSignature !== contextSignature,
  );

  const visibleGroups = useMemo(() => {
    return INTERVIEW_SUGGESTION_CATEGORIES.filter(
      (cat) => categoryTab === 'all' || cat.id === categoryTab,
    )
      .map((cat) => ({
        ...cat,
        items: activeSuggestions.filter((item) => item.category === cat.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeSuggestions, categoryTab]);

  if (!canGenerate) {
    return (
      <section className="rounded-2xl border border-[#E6E4F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1E1B4B]">
              Suggested Questions
            </h2>
            <p className="mt-1 text-sm text-[#524E73]">
              Complete your Target Audience, Problem Statement, and Proposed Solution on Idea Canvas
              to see tailored interview question suggestions across all five discovery categories for{' '}
              {idea.title}.
            </p>
          </div>
          {onEditIdea && (
            <button
              type="button"
              onClick={onEditIdea}
              className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3] whitespace-nowrap shrink-0"
            >
              Complete Idea Details
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="smart-interview-heading"
      className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
    >
      <div className="flex flex-col gap-3 border-b border-[#ECEAF4] pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
            <MessageSquarePlus className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="smart-interview-heading"
              className="font-display text-lg font-bold text-[#1E1B4B]"
            >
              Suggested Questions for {idea.title}
            </h2>
            <p className="mt-0.5 text-sm text-[#524E73]">
              Tailored to{' '}
              <span className="font-medium text-[#1E1B4B]">{idea.targetAudience}</span> and organized
              across the five discovery stages. Suggestions never enter your interview plan
              automatically — add or customize only the ones you want.
            </p>
            <p className="mt-1.5 text-xs font-medium text-[#4338CA]">
              {sourceMode === 'ai'
                ? 'Source: Connected AI Service (Gemini) · Open-ended prompts grounded in your idea details'
                : 'Source: Rule-Based Suggestions (Local generator — no AI model used)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {sourceMode === 'ai' ? (
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                setIsLoading(false);
                setSourceMode('rule_based');
                setAiErrorNote(null);
              }}
              className="inline-flex h-10 items-center rounded-xl border border-[#DFDCEB] bg-white px-3 text-xs font-semibold text-[#524E73] hover:bg-[#FAF9FD] hover:text-[#1E1B4B] whitespace-nowrap shrink-0"
            >
              Use Rule-Based
            </button>
          ) : (
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setSourceMode('ai');
                void fetchQuestions(false);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-3 text-xs font-semibold text-[#4338CA] hover:bg-[#EEF2FF] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Try AI Suggestions
            </button>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={handleRegenerate}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4338CA]" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
            )}
            <span>{isLoading ? 'Generating...' : 'Refresh Suggestions'}</span>
          </button>

          <button
            type="button"
            disabled={isLoading || selectedItems.length === 0}
            onClick={handleAddSelected}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4338CA] px-4 text-xs font-semibold text-white transition-all hover:bg-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Selected ({selectedItems.length})</span>
          </button>
        </div>
      </div>

      {sourceMode === 'rule_based' && aiErrorNote && !isLoading && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F3D7B6] bg-[#FFF8F0] px-4 py-3 text-xs text-[#7A4414]"
        >
          <span>
            AI service unavailable ({aiErrorNote}). Showing clearly labeled{' '}
            <strong className="font-semibold">rule-based suggestions</strong> generated locally from
            your idea details instead.
          </span>
        </div>
      )}

      {isStale && !isLoading && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 px-4 py-2.5 text-xs text-[#312E59]">
          <span>
            Saved assumptions or questions changed. Refresh to align suggested questions with your
            latest records.
          </span>
          <button
            type="button"
            onClick={handleRegenerate}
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
              Preparing open-ended interview questions for &ldquo;{idea.title}&rdquo; with Gemini
              AI...
            </p>
            <p className="mt-0.5 text-xs text-[#6B688A]">
              Organizing prompts across Problem Understanding, Current Behaviour, Existing
              Alternatives, Customer Needs, and Solution Feedback.
            </p>
          </div>
        </div>
      )}

      {!isLoading && activeSuggestions.length > 0 && (
        <div className="mt-4 space-y-4">
          {/* Category Filter Tabs (A-E) */}
          <div
            role="group"
            aria-label="Filter suggested questions by discovery stage"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              onClick={() => setCategoryTab('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                categoryTab === 'all'
                  ? 'bg-[#EEF2FF] font-semibold text-[#3730A3]'
                  : 'border border-[#E6E4F0] bg-[#FAF9FD] text-[#524E73] hover:text-[#1E1B4B]'
              }`}
            >
              All 5 Categories ({activeSuggestions.length})
            </button>
            {INTERVIEW_SUGGESTION_CATEGORIES.map((cat) => {
              const count = activeSuggestions.filter((q) => q.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryTab(cat.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryTab === cat.id
                      ? 'bg-[#EEF2FF] font-semibold text-[#3730A3]'
                      : 'border border-[#E6E4F0] bg-[#FAF9FD] text-[#524E73] hover:text-[#1E1B4B]'
                  }`}
                >
                  {cat.code}. {cat.id} ({count})
                </button>
              );
            })}
          </div>

          {visibleGroups.length === 0 ? (
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] px-4 py-6 text-center text-xs text-[#524E73]">
              No suggested questions matched this category.{' '}
              <button
                type="button"
                onClick={() => setCategoryTab('all')}
                className="font-semibold text-[#4338CA] hover:underline"
              >
                Show all categories
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleGroups.map((group) => (
                <div
                  key={group.id}
                  className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD]/70 p-4 space-y-2.5"
                >
                  <div className="border-b border-[#ECEAF4] pb-2">
                    <h3 className="font-display text-sm font-bold text-[#1E1B4B]">
                      {group.code}. {group.id}
                    </h3>
                    <p className="text-xs text-[#6B688A]">{group.description}</p>
                  </div>

                  <div className="space-y-2">
                    {group.items.map((item) => {
                      const isAlreadySaved = savedQuestionSet.has(normalizeStr(item.question));
                      const isChecked = isAlreadySaved || selectedIds.includes(item.id);

                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                            isAlreadySaved
                              ? 'border-[#BBF7D0] bg-[#F0FDF4]/70'
                              : isChecked
                                ? 'border-[#4338CA] bg-[#EEF2FF]/60'
                                : 'border-[#E6E4F0] bg-white hover:border-[#C7D2FE]'
                          }`}
                        >
                          <label className="flex flex-1 items-start gap-3 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isAlreadySaved}
                              onChange={() => toggleSelection(item.id)}
                              className="mt-1 h-4 w-4 shrink-0 rounded border-[#C9C5DF] text-[#4338CA] focus:ring-[#4338CA]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                <span className="font-semibold text-[#4338CA]">
                                  {group.code}. {item.category}
                                </span>
                                {item.linkedAssumptionText && (
                                  <>
                                    <span className="text-[#C9C5DF]" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="text-[#524E73]">
                                      Explores: {item.linkedAssumptionText}
                                    </span>
                                  </>
                                )}
                                {isAlreadySaved && (
                                  <>
                                    <span className="text-[#C9C5DF]" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                                      <Check className="h-3 w-3" aria-hidden="true" />
                                      Saved in Interview Plan
                                    </span>
                                  </>
                                )}
                              </div>

                              <p className="mt-1 text-sm font-semibold leading-snug text-[#1E1B4B]">
                                {item.question}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-[#524E73]">
                                {item.whyUseful}
                              </p>
                            </div>
                          </label>

                          {!isAlreadySaved && (
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0 sm:pl-2">
                              {onUseSuggestionDraft && (
                                <button
                                  type="button"
                                  onClick={() => onUseSuggestionDraft(item)}
                                  className="inline-flex h-8 items-center rounded-lg border border-[#DFDCEB] bg-[#FAF9FD] px-2.5 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] whitespace-nowrap"
                                >
                                  Customize
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleAddSingle(item)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#EEF2FF] px-3 text-xs font-semibold text-[#3730A3] hover:bg-[#4338CA] hover:text-white transition-colors whitespace-nowrap"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Add</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

interface SmartExperimentSuggestionsPanelProps {
  idea: StartupIdea;
  assumptions: Assumption[];
  existingExperiments: Experiment[];
  onAddExperiment: (suggestion: AiExperimentSuggestionItem) => void;
  onEditIdea?: () => void;
}

export function SmartExperimentSuggestionsPanel({
  idea,
  assumptions,
  existingExperiments,
  onAddExperiment,
  onEditIdea,
}: SmartExperimentSuggestionsPanelProps) {
  const { session, store } = useVenture();
  const [suggestions, setSuggestions] = useState<AiExperimentSuggestionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedSignature, setGeneratedSignature] = useState<string | null>(null);

  const canGenerate = hasSufficientIdeaDetails(idea);
  const ideaQuestions = useMemo(
    () => store.interviewQuestions.filter((q) => (q.idea_id || q.ideaId) === idea.id),
    [store.interviewQuestions, idea.id],
  );

  const contextSignature = useMemo(
    () =>
      buildIdeaContextSignature(idea, assumptions, ideaQuestions, existingExperiments),
    [idea, assumptions, ideaQuestions, existingExperiments],
  );

  const abortRef = useRef<AbortController | null>(null);
  const activeIdeaIdRef = useRef(idea.id);
  activeIdeaIdRef.current = idea.id;

  const fetchExperiments = useCallback(async () => {
    if (!hasSufficientIdeaDetails(idea)) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const targetIdeaId = idea.id;
    const targetSig = contextSignature;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const items = await requestAiExperiments(session, idea, store, controller.signal);
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      setSuggestions(items);
      setGeneratedSignature(targetSig);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (activeIdeaIdRef.current !== targetIdeaId) return;
      const msg =
        err instanceof AiClientError || err instanceof Error
          ? err.message
          : 'Unable to generate AI experiment suggestions right now.';
      setErrorMsg(msg);
      setSuggestions([]);
    } finally {
      if (activeIdeaIdRef.current === targetIdeaId) {
        setIsLoading(false);
      }
    }
  }, [session, idea, store, contextSignature]);

  useEffect(() => {
    setSuggestions([]);
    setErrorMsg(null);
    setGeneratedSignature(null);
    if (canGenerate) {
      void fetchExperiments();
    } else {
      abortRef.current?.abort();
      setIsLoading(false);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [idea.id, canGenerate]); // eslint-disable-line react-hooks/exhaustive-deps

  const savedTitles = useMemo(
    () => new Set(existingExperiments.map((e) => normalizeStr(e.title))),
    [existingExperiments],
  );
  const savedHypotheses = useMemo(
    () => new Set(existingExperiments.map((e) => normalizeStr(e.hypothesis))),
    [existingExperiments],
  );

  const isStale = Boolean(
    suggestions.length > 0 && generatedSignature && generatedSignature !== contextSignature,
  );

  if (!canGenerate) {
    return (
      <section className="rounded-2xl border border-[#E6E4F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1E1B4B]">
              AI Experiment Suggestions
            </h2>
            <p className="mt-1 text-sm text-[#524E73]">
              Complete your idea details on the Idea Canvas first so Gemini AI can recommend
              practical experiments tailored to {idea.title}.
            </p>
          </div>
          {onEditIdea && (
            <button
              type="button"
              onClick={onEditIdea}
              className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3] whitespace-nowrap shrink-0"
            >
              Complete Idea Details
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="smart-experiments-heading"
      className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
    >
      <div className="flex flex-col gap-3 border-b border-[#ECEAF4] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
            <FlaskConical className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="smart-experiments-heading"
              className="font-display text-lg font-bold text-[#1E1B4B]"
            >
              AI-Suggested Experiments for {idea.title}
            </h2>
            <p className="mt-0.5 text-sm text-[#524E73]">
              Practical validation tests recommended by Gemini AI. Added experiments start as
              Planned with empty results until you conduct and record them.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void fetchExperiments()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4338CA]" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
          )}
          <span>{isLoading ? 'Generating...' : 'Refresh Suggestions'}</span>
        </button>
      </div>

      {assumptions.length === 0 && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F3D7B6] bg-[#FFF8F0] px-4 py-3 text-xs text-[#7A4414]">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
          <span>
            Tip: Adding assumptions first lets these AI-suggested experiments link directly to your
            riskiest assumptions.
          </span>
        </div>
      )}

      {isStale && !isLoading && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 px-4 py-2.5 text-xs text-[#312E59]">
          <span>
            Saved assumptions or experiment outcomes changed. Refresh to get updated experiment
            ideas.
          </span>
          <button
            type="button"
            onClick={() => void fetchExperiments()}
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
              Designing small, practical experiments for &ldquo;{idea.title}&rdquo; with Gemini
              AI...
            </p>
            <p className="mt-0.5 text-xs text-[#6B688A]">
              Matching test hypotheses and methods to your saved assumptions and progress.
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
                AI Experiment Suggestions Unavailable
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9A3429]">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void fetchExperiments()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F4C7BF] bg-white px-3 text-xs font-semibold text-[#9A3429] hover:bg-[#FFE8E2] self-start sm:self-center whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!isLoading && !errorMsg && suggestions.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {suggestions.map((exp) => {
            const isSaved =
              savedTitles.has(normalizeStr(exp.title)) ||
              savedHypotheses.has(normalizeStr(exp.hypothesis));

            return (
              <article
                key={exp.id}
                className="flex flex-col justify-between rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4"
              >
                <div className="space-y-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[#4338CA]">
                      AI-Recommended Experiment
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold leading-snug text-[#1E1B4B]">
                      {exp.title}
                    </h3>
                  </div>

                  <div className="space-y-2 border-t border-[#ECEAF4] pt-2.5 text-xs leading-relaxed text-[#524E73]">
                    <p>
                      <span className="font-semibold text-[#1E1B4B]">Tests assumption: </span>
                      {exp.testsAssumption}
                    </p>
                    <p>
                      <span className="font-semibold text-[#1E1B4B]">Hypothesis: </span>
                      {exp.hypothesis}
                    </p>
                    <p>
                      <span className="font-semibold text-[#1E1B4B]">Suggested method: </span>
                      {exp.method}
                    </p>
                    <p>
                      <span className="font-semibold text-[#1E1B4B]">What to observe: </span>
                      {exp.whatToObserve}
                    </p>
                    <p>
                      <span className="font-semibold text-[#1E1B4B]">
                        Supports vs. challenges:{' '}
                      </span>
                      {exp.supportOrChallenge}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSaved}
                  onClick={() => onAddExperiment(exp)}
                  className={`mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isSaved
                      ? 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] cursor-default'
                      : 'bg-[#4338CA] text-white hover:bg-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]'
                  }`}
                >
                  {isSaved ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Added to Experiments</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add to Experiments</span>
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
