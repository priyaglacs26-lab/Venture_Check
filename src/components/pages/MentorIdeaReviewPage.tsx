import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FlaskConical,
  Lightbulb,
  MessageSquareQuote,
  MessageSquareText,
  Pencil,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { sortInterviewQuestions } from '../../services/storage';
import {
  FIELD_LIMITS,
  MentorFeedbackFieldKey,
  validateMentorFeedback,
} from '../../services/validation';
import {
  AssumptionRiskLevel,
  MentorFeedback,
  MentorFeedbackCategory,
} from '../../types/venture';
import { IllustrationImage } from '../common/IllustrationImage';
import { DeleteFeedbackModal } from '../modals/DeleteFeedbackModal';
import {
  AskAboutIdeaSection,
  IdeaAnalysisSection,
  useIdeaGuidanceContext,
} from '../guidance/IdeaGuidanceWidgets';

const MENTOR_REVIEW_ILLUSTRATION_SRC =
  '/src/assets/images/mentor_review_collaboration_1796802701964.jpg';

const FEEDBACK_CATEGORIES: MentorFeedbackCategory[] = [
  'Problem Validation',
  'Target Audience',
  'Proposed Solution',
  'Assumptions',
  'Customer Interviews',
  'Experiments',
  'General Suggestions',
];

const RISK_PRIORITY: Record<AssumptionRiskLevel, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function formatDate(iso?: string): string {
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

function formatDateTime(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function MentorIdeaReviewPage() {
  const {
    session,
    store,
    selectedIdeaId,
    navigateTo,
    toggleIdeaReviewStatus,
    createMentorFeedback,
    updateMentorFeedback,
    deleteMentorFeedback,
  } = useVenture();

  const [isFeedbackFormOpen, setIsFeedbackFormOpen] = useState(true);
  const [editingFeedback, setEditingFeedback] = useState<MentorFeedback | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MentorFeedbackCategory>('Problem Validation');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Partial<Record<MentorFeedbackFieldKey, string>>>({});
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [deletingFeedback, setDeletingFeedback] = useState<MentorFeedback | null>(null);

  const submittingRef = useRef(false);
  const feedbackFormRef = useRef<HTMLDivElement>(null);

  const isMentor = session?.role === 'entrepreneurship_mentor';

  const idea = useMemo(() => {
    if (!selectedIdeaId) return null;
    return (
      store.ideas.find(
        (item) =>
          item.id === selectedIdeaId &&
          Boolean(item.shared_with_mentors || item.sharedWithMentor),
      ) ?? null
    );
  }, [store.ideas, selectedIdeaId]);

  const assumptions = useMemo(() => {
    if (!idea) return [];
    return store.assumptions
      .filter((a) => (a.idea_id || a.ideaId) === idea.id)
      .sort((a, b) => {
        const riskA = a.risk ?? a.riskLevel;
        const riskB = b.risk ?? b.riskLevel;
        if (RISK_PRIORITY[riskA] !== RISK_PRIORITY[riskB]) {
          return RISK_PRIORITY[riskA] - RISK_PRIORITY[riskB];
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [idea, store.assumptions]);

  const highRiskCount = useMemo(
    () => assumptions.filter((a) => (a.risk ?? a.riskLevel) === 'high').length,
    [assumptions],
  );

  const interviewQuestions = useMemo(() => {
    if (!idea) return [];
    return sortInterviewQuestions(
      store.interviewQuestions.filter((q) => (q.idea_id || q.ideaId) === idea.id),
    );
  }, [idea, store.interviewQuestions]);

  const experiments = useMemo(() => {
    if (!idea) return [];
    return store.experiments
      .filter((e) => (e.idea_id || e.ideaId) === idea.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [idea, store.experiments]);

  const assumptionLookup = useMemo(() => {
    const map = new Map<string, string>();
    assumptions.forEach((a) => {
      map.set(a.id, a.text || a.statement);
    });
    return map;
  }, [assumptions]);

  const ideaFeedbacks = useMemo(() => {
    if (!idea) return [];
    return store.feedbacks
      .filter((fb) => fb.idea_id === idea.id)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }, [idea, store.feedbacks]);

  const guidanceContext = useIdeaGuidanceContext(idea);

  if (!isMentor) {
    return (
      <section className="mx-auto max-w-2xl py-8">
        <div className="rounded-2xl border border-[#E6E4F0] bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#1E1B4B]">
            Mentor Review Access Only
          </h1>
          <p className="mt-2 text-sm text-[#524E73]">
            Switch to the Entrepreneurship Mentor role to review shared startup ideas.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </section>
    );
  }

  if (!idea) {
    return (
      <section className="mx-auto max-w-2xl py-8">
        <div className="rounded-2xl border border-[#E6E4F0] bg-white p-8 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA]">
            <Lightbulb className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#1E1B4B]">
            Shared Idea Not Available
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#524E73]">
            This startup idea is either not currently shared with mentors or has been removed by
            its founder.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('shared-ideas')}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3]"
            >
              <span>Browse Shared Ideas</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] hover:bg-[#F6F5FB]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Mentor Dashboard</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const resetForm = (keepOpen = true) => {
    setEditingFeedback(null);
    setTitle('');
    setCategory('Problem Validation');
    setMessage('');
    setErrors({});
    setIsFeedbackFormOpen(keepOpen);
  };

  const handleStartEdit = (fb: MentorFeedback) => {
    setEditingFeedback(fb);
    setTitle(fb.title);
    setCategory(fb.category);
    setMessage(fb.message);
    setErrors({});
    setStatusNotice(null);
    setIsFeedbackFormOpen(true);
    feedbackFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCancelForm = () => {
    if (editingFeedback) {
      resetForm(true);
    } else {
      resetForm(false);
    }
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const validation = validateMentorFeedback(
      {
        idea_id: idea.id,
        title,
        category,
        message,
      },
      {
        session,
        ideas: store.ideas,
      },
    );

    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }

    submittingRef.current = true;
    try {
      const actionResult = editingFeedback
        ? updateMentorFeedback(editingFeedback.id, {
            title: validation.data.title,
            category: validation.data.category,
            message: validation.data.message,
          })
        : createMentorFeedback(validation.data);

      if (!actionResult.ok) {
        setErrors(actionResult.errors ?? { form: actionResult.error });
        return;
      }

      setStatusNotice(
        editingFeedback
          ? 'Your mentor feedback has been updated.'
          : 'Feedback submitted and idea marked as Reviewed.',
      );
      resetForm(true);
    } finally {
      submittingRef.current = false;
    }
  };

  const handleConfirmDeleteFeedback = (feedbackId: string) => {
    deleteMentorFeedback(feedbackId);
    if (editingFeedback?.id === feedbackId) {
      resetForm(true);
    }
    setDeletingFeedback(null);
    setStatusNotice('Mentor feedback removed.');
  };

  const completedExperimentsCount = experiments.filter((e) => e.status === 'Completed').length;
  const askedQuestionsCount = interviewQuestions.filter((q) => q.status === 'Asked').length;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigateTo('shared-ideas')}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-3.5 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Shared Ideas</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="inline-flex h-9 items-center rounded-xl px-3 text-xs font-medium text-[#524E73] hover:bg-white hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
          >
            Mentor Dashboard
          </button>
        </div>

        <button
          type="button"
          onClick={() => toggleIdeaReviewStatus(idea.id)}
          className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] ${
            idea.mentorReviewStatus === 'reviewed'
              ? 'border border-[#DFDCEB] bg-white text-[#312E59] hover:bg-[#F6F5FB]'
              : 'bg-[#4338CA] text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] hover:bg-[#3730A3]'
          }`}
        >
          {idea.mentorReviewStatus === 'reviewed' ? (
            <>
              <Clock className="h-4 w-4 text-[#D95B43]" />
              <span>Mark Awaiting Review</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              <span>Mark as Reviewed</span>
            </>
          )}
        </button>
      </div>

      {/* Section A: Consolidated Idea Overview Header */}
      <section
        aria-labelledby="review-idea-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)] sm:p-7"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_240px] lg:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B688A]">
              <span className="font-semibold text-[#312E59]">Founder: {idea.ownerName}</span>
              <span aria-hidden="true">·</span>
              <span>Updated {formatDate(idea.updatedAt)}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  idea.mentorReviewStatus === 'reviewed'
                    ? 'font-semibold text-[#15803D]'
                    : 'font-semibold text-[#D95B43]'
                }
              >
                {idea.mentorReviewStatus === 'reviewed' ? 'Reviewed' : 'Awaiting Review'}
              </span>
            </div>

            <h1
              id="review-idea-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
            >
              {idea.title}
            </h1>

            {/* Compact Validation Snapshot */}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-[#524E73] tabular-nums">
              <span>
                <strong className="text-[#1E1B4B]">{assumptions.length}</strong>{' '}
                {assumptions.length === 1 ? 'Assumption' : 'Assumptions'}
                {highRiskCount > 0 ? ` (${highRiskCount} High Risk)` : ''}
              </span>
              <span className="text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-[#1E1B4B]">{interviewQuestions.length}</strong>{' '}
                {interviewQuestions.length === 1 ? 'Interview Question' : 'Interview Questions'}
                {interviewQuestions.length > 0 ? ` (${askedQuestionsCount} Asked)` : ''}
              </span>
              <span className="text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-[#1E1B4B]">{experiments.length}</strong>{' '}
                {experiments.length === 1 ? 'Experiment' : 'Experiments'}
                {experiments.length > 0 ? ` (${completedExperimentsCount} Completed)` : ''}
              </span>
              <span className="text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-[#1E1B4B]">{ideaFeedbacks.length}</strong>{' '}
                Mentor Feedback
              </span>
            </div>
          </div>

          <div className="hidden lg:block overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
            <IllustrationImage
              src={MENTOR_REVIEW_ILLUSTRATION_SRC}
              alt="Entrepreneurship mentor reviewing startup validation progress"
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<ClipboardCheck className="h-10 w-10 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>

        {/* Idea Canvas Details */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#ECEAF4] pt-6 md:grid-cols-3">
          <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
            <h2 className="text-xs font-semibold tracking-wide text-[#6B688A] uppercase">
              Target Audience
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#1E1B4B] whitespace-pre-line">
              {idea.targetAudience || 'No target audience specified.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
            <h2 className="text-xs font-semibold tracking-wide text-[#6B688A] uppercase">
              Problem Statement
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#312E59] whitespace-pre-line">
              {idea.problemStatement || 'No problem statement specified.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
            <h2 className="text-xs font-semibold tracking-wide text-[#6B688A] uppercase">
              Proposed Solution
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#312E59] whitespace-pre-line">
              {idea.proposedSolution || idea.valueProposition || 'No proposed solution specified.'}
            </p>
          </div>
        </div>
      </section>

      {/* Section B: Assumptions Review */}
      <section
        aria-labelledby="assumptions-review-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAF4] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1EE] text-[#E15B4C]">
              <ShieldAlert className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="assumptions-review-heading"
                className="font-display text-lg font-bold text-[#1E1B4B]"
              >
                Assumptions Review
              </h2>
              <p className="text-xs text-[#6B688A]">
                High-risk hypotheses are highlighted first to guide validation priorities.
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-[#524E73] tabular-nums">
            {assumptions.length} {assumptions.length === 1 ? 'Assumption' : 'Assumptions'}
            {highRiskCount > 0 ? ` · ${highRiskCount} High Risk` : ''}
          </span>
        </div>

        {assumptions.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-[#312E59]">
              No assumptions have been added for this idea yet.
            </p>
            <p className="mt-1 text-xs text-[#6B688A]">
              Suggest key desirability, feasibility, or viability assumptions in your mentor feedback
              below.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {assumptions.map((assumption) => {
              const risk = assumption.risk ?? assumption.riskLevel;
              const isHighRisk = risk === 'high';
              const riskLabel =
                risk === 'high' ? 'High Risk' : risk === 'medium' ? 'Medium Risk' : 'Low Risk';

              return (
                <div
                  key={assumption.id}
                  className={`rounded-xl border p-4 ${
                    isHighRisk
                      ? 'border-[#FECACA] bg-[#FEF2F2]'
                      : 'border-[#ECEAF4] bg-[#FAF9FD]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        risk === 'high'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : risk === 'medium'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#DCFCE7] text-[#15803D]'
                      }`}
                    >
                      {riskLabel}
                    </span>
                    <span className="text-xs text-[#6B688A]">
                      Added {formatDate(assumption.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#1E1B4B]">
                    {assumption.text || assumption.statement}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section C: Interview Plan Review */}
      <section
        aria-labelledby="interview-review-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAF4] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
              <MessageSquareText className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="interview-review-heading"
                className="font-display text-lg font-bold text-[#1E1B4B]"
              >
                Interview Plan Review
              </h2>
              <p className="text-xs text-[#6B688A]">
                Customer discovery questions prepared by the founder in planned sequence.
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-[#524E73] tabular-nums">
            {interviewQuestions.length}{' '}
            {interviewQuestions.length === 1 ? 'Question' : 'Questions'}
            {interviewQuestions.length > 0 ? ` · ${askedQuestionsCount} Asked` : ''}
          </span>
        </div>

        {interviewQuestions.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-[#312E59]">
              No customer interview questions have been prepared yet.
            </p>
            <p className="mt-1 text-xs text-[#6B688A]">
              Recommend open-ended discovery questions the founder can ask potential customers.
            </p>
          </div>
        ) : (
          <ol className="mt-4 space-y-3">
            {interviewQuestions.map((q) => (
              <li
                key={q.id}
                className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-[#4338CA] tabular-nums">
                      #{q.sequence}
                    </span>
                    <span className="text-[#C9C5DF]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-[#524E73]">{q.category}</span>
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 font-semibold ${
                      q.status === 'Asked'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#EEF2FF] text-[#3730A3]'
                    }`}
                  >
                    {q.status}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#1E1B4B]">{q.question}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Section D: Experiments Review */}
      <section
        aria-labelledby="experiments-review-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAF4] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
              <FlaskConical className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="experiments-review-heading"
                className="font-display text-lg font-bold text-[#1E1B4B]"
              >
                Experiments Review
              </h2>
              <p className="text-xs text-[#6B688A]">
                Validation tests planned, in progress, or completed with founder-recorded results.
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-[#524E73] tabular-nums">
            {experiments.length} {experiments.length === 1 ? 'Experiment' : 'Experiments'}
            {experiments.length > 0 ? ` · ${completedExperimentsCount} Completed` : ''}
          </span>
        </div>

        {experiments.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-[#312E59]">
              No validation experiments have been planned yet.
            </p>
            <p className="mt-1 text-xs text-[#6B688A]">
              Suggest a small, low-cost test to help verify the founder&apos;s highest-risk
              assumption.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {experiments.map((exp) => {
              const linkedAssumptionText = exp.assumption_id
                ? assumptionLookup.get(exp.assumption_id)
                : undefined;
              const isCompleted = exp.status === 'Completed';
              const hasResult = Boolean(exp.result && exp.result.trim());

              return (
                <article
                  key={exp.id}
                  className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#1E1B4B]">
                      {exp.title}
                    </h3>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                        exp.status === 'Completed'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : exp.status === 'In Progress'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#EEF2FF] text-[#3730A3]'
                      }`}
                    >
                      {exp.status}
                    </span>
                  </div>

                  {linkedAssumptionText && (
                    <p className="mt-2 text-xs text-[#524E73]">
                      <span className="font-semibold text-[#312E59]">Testing assumption:</span>{' '}
                      {linkedAssumptionText}
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-[#E6E4F0] bg-white p-3">
                      <p className="text-xs font-semibold text-[#6B688A]">Hypothesis</p>
                      <p className="mt-1 text-sm leading-relaxed text-[#312E59]">
                        {exp.hypothesis}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#E6E4F0] bg-white p-3">
                      <p className="text-xs font-semibold text-[#6B688A]">Test Method</p>
                      <p className="mt-1 text-sm leading-relaxed text-[#312E59]">
                        {exp.method}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-[#E6E4F0] bg-white p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#6B688A]">
                        {isCompleted ? 'Recorded Experiment Result' : 'Experiment Outcome'}
                      </p>
                      {exp.outcomeAssessment && exp.outcomeAssessment !== 'Not Evaluated' && (
                        <span className="text-xs font-semibold text-[#4338CA]">
                          Founder Assessment: {exp.outcomeAssessment}
                        </span>
                      )}
                    </div>
                    {hasResult ? (
                      <p className="mt-1 text-sm leading-relaxed text-[#1E1B4B] whitespace-pre-line">
                        {exp.result}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs italic text-[#8480A3]">
                        No result recorded yet — experiment is currently {exp.status}.
                      </p>
                    )}
                    {exp.learnings && exp.learnings.trim() && (
                      <p className="mt-2 border-t border-[#F1EFF8] pt-2 text-xs text-[#524E73]">
                        <span className="font-semibold text-[#312E59]">Key learnings:</span>{' '}
                        {exp.learnings}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section E: Mentor Feedback Section */}
      <section
        ref={feedbackFormRef}
        aria-labelledby="mentor-feedback-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAF4] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
              <MessageSquareQuote className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="mentor-feedback-heading"
                className="font-display text-lg font-bold text-[#1E1B4B]"
              >
                Mentor Feedback
              </h2>
              <p className="text-xs text-[#6B688A]">
                Share clear, constructive recommendations to help the founder validate next steps.
              </p>
            </div>
          </div>

          {!isFeedbackFormOpen && (
            <button
              type="button"
              onClick={() => {
                setStatusNotice(null);
                setIsFeedbackFormOpen(true);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Write Feedback</span>
            </button>
          )}
        </div>

        {statusNotice && (
          <div
            role="status"
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-3 text-sm text-[#312E59]"
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-xs font-semibold text-[#4338CA] hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Submit / Edit Feedback Form */}
        {isFeedbackFormOpen && (
          <form
            onSubmit={handleSubmitFeedback}
            noValidate
            className="mt-5 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#1E1B4B]">
                {editingFeedback ? 'Edit Mentor Feedback' : 'Submit Constructive Feedback'}
              </h3>
              {editingFeedback && (
                <span className="text-xs font-medium text-[#4338CA]">
                  Editing "{editingFeedback.title}"
                </span>
              )}
            </div>

            {(errors.form || errors.idea_id) && (
              <div
                role="alert"
                className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
              >
                {errors.form || errors.idea_id}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="mentor-feedback-title"
                    className="block text-sm font-medium text-[#1E1B4B]"
                  >
                    Feedback Title <span className="text-[#D9483B]">*</span>
                  </label>
                  <span className="text-xs text-[#6B688A] tabular-nums">
                    {title.trim().length}/{FIELD_LIMITS.FEEDBACK_TITLE_MAX}
                  </span>
                </div>
                <input
                  id="mentor-feedback-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errors.title || errors.form) {
                      setErrors((prev) => ({ ...prev, title: undefined, form: undefined }));
                    }
                  }}
                  placeholder="e.g., Narrow the early adopter segment before building"
                  aria-invalid={Boolean(errors.title)}
                  className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 ${
                    errors.title
                      ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                      : 'border-[#E6E4F0] focus:border-[#4338CA]'
                  }`}
                />
                {errors.title && (
                  <p className="mt-1 text-xs font-medium text-[#D9483B]">{errors.title}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="mentor-feedback-category"
                  className="block text-sm font-medium text-[#1E1B4B]"
                >
                  Feedback Category
                </label>
                <select
                  id="mentor-feedback-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as MentorFeedbackCategory);
                    if (errors.category) {
                      setErrors((prev) => ({ ...prev, category: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.category)}
                  className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3.5 text-sm text-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 ${
                    errors.category
                      ? 'border-[#D9483B] focus:border-[#D9483B]'
                      : 'border-[#E6E4F0] focus:border-[#4338CA]'
                  }`}
                >
                  {FEEDBACK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="mt-1 text-xs font-medium text-[#D9483B]">{errors.category}</p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="mentor-feedback-message"
                  className="block text-sm font-medium text-[#1E1B4B]"
                >
                  Feedback Message <span className="text-[#D9483B]">*</span>
                </label>
                <span className="text-xs text-[#6B688A] tabular-nums">
                  {message.trim().length}/{FIELD_LIMITS.FEEDBACK_MESSAGE_MAX}
                </span>
              </div>
              <textarea
                id="mentor-feedback-message"
                rows={4}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errors.message || errors.form) {
                    setErrors((prev) => ({ ...prev, message: undefined, form: undefined }));
                  }
                }}
                placeholder="Share specific observations on the founder's problem, assumptions, interview plan, or experiments..."
                aria-invalid={Boolean(errors.message)}
                className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 ${
                  errors.message
                    ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                    : 'border-[#E6E4F0] focus:border-[#4338CA]'
                }`}
              />
              {errors.message && (
                <p className="mt-1 text-xs font-medium text-[#D9483B]">{errors.message}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleCancelForm}
                className="inline-flex h-10 items-center rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] hover:bg-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
              >
                <Send className="h-4 w-4" />
                <span>{editingFeedback ? 'Save Changes' : 'Submit Feedback'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Submitted Feedback History */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E1B4B]">
              Submitted Feedback ({ideaFeedbacks.length})
            </h3>
          </div>

          {ideaFeedbacks.length === 0 ? (
            <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] px-5 py-8 text-center">
              <p className="text-sm font-medium text-[#312E59]">
                No mentor feedback has been submitted for this idea yet.
              </p>
              <p className="mt-1 text-xs text-[#6B688A]">
                Use the form above to share actionable mentorship guidance with {idea.ownerName}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {ideaFeedbacks.map((fb) => {
                const isOwnFeedback = fb.mentor_id === session.id;

                return (
                  <article
                    key={fb.id}
                    className="rounded-xl border border-[#E6E4F0] bg-white p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                          <span className="font-semibold text-[#4338CA]">{fb.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#312E59]">{fb.mentorName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatDateTime(fb.created_at)}</span>
                        </div>
                        <h4 className="mt-1.5 font-display text-base font-bold text-[#1E1B4B]">
                          {fb.title}
                        </h4>
                      </div>

                      {isOwnFeedback && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(fb)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#524E73] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingFeedback(fb)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#D9483B] hover:bg-[#FFF1EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#312E59] whitespace-pre-line">
                      {fb.message}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {guidanceContext && (
        <>
          <IdeaAnalysisSection context={guidanceContext} />
          <AskAboutIdeaSection context={guidanceContext} />
        </>
      )}

      <DeleteFeedbackModal
        feedback={deletingFeedback}
        ideaTitle={idea.title}
        onCancel={() => setDeletingFeedback(null)}
        onConfirm={handleConfirmDeleteFeedback}
      />
    </div>
  );
}
