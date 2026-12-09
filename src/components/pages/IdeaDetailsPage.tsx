import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FlaskConical,
  Lightbulb,
  Lock,
  MessageSquareQuote,
  MessageSquareText,
  Pencil,
  Share2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { IllustrationImage } from '../common/IllustrationImage';
import {
  AskAboutIdeaSection,
  IdeaAnalysisSection,
  useIdeaGuidanceContext,
  ValidationJourneySection,
  WhatsNextSection,
} from '../guidance/IdeaGuidanceWidgets';

const IDEA_DETAILS_ILLUSTRATION_SRC =
  '/src/assets/images/welcome_founder_illustration_1796801412579.jpg';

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

export function IdeaDetailsPage() {
  const {
    session,
    store,
    selectedIdeaId,
    navigateTo,
    openEditIdeaModal,
    openDeleteConfirmModal,
    toggleIdeaSharing,
  } = useVenture();

  const isMentor = session?.role === 'entrepreneurship_mentor';

  // Enforce strict owner isolation: a Student Founder can only open their own ideas
  const idea = useMemo(() => {
    if (!session || isMentor || !selectedIdeaId) return null;
    return (
      store.ideas.find(
        (item) =>
          item.id === selectedIdeaId && (item.ownerId || item.owner_id) === session.id,
      ) ?? null
    );
  }, [session, isMentor, selectedIdeaId, store.ideas]);

  const assumptions = useMemo(() => {
    if (!idea) return [];
    return store.assumptions.filter((a) => (a.idea_id || a.ideaId) === idea.id);
  }, [idea, store.assumptions]);

  const interviewQuestions = useMemo(() => {
    if (!idea) return [];
    return store.interviewQuestions.filter((q) => (q.idea_id || q.ideaId) === idea.id);
  }, [idea, store.interviewQuestions]);

  const experiments = useMemo(() => {
    if (!idea) return [];
    return store.experiments.filter((e) => (e.idea_id || e.ideaId) === idea.id);
  }, [idea, store.experiments]);

  const feedbacks = useMemo(() => {
    if (!idea) return [];
    return store.feedbacks
      .filter((fb) => fb.idea_id === idea.id)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }, [idea, store.feedbacks]);

  const guidanceContext = useIdeaGuidanceContext(idea);

  if (isMentor || !idea) {
    return (
      <section className="mx-auto max-w-2xl py-8">
        <div className="rounded-2xl border border-[#E6E4F0] bg-white p-8 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA]">
            <Lightbulb className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#1E1B4B]">
            Startup Idea Not Found
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#524E73]">
            This startup idea could not be found in your workspace or may have been deleted.
          </p>
          <button
            type="button"
            onClick={() => navigateTo(isMentor ? 'shared-ideas' : 'my-ideas')}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isMentor ? 'Go to Shared Ideas' : 'Return to My Ideas'}</span>
          </button>
        </div>
      </section>
    );
  }

  const isShared = Boolean(idea.shared_with_mentors || idea.sharedWithMentor);

  const highRiskCount = assumptions.filter(
    (a) => (a.risk ?? a.riskLevel) === 'high',
  ).length;
  const mediumRiskCount = assumptions.filter(
    (a) => (a.risk ?? a.riskLevel) === 'medium',
  ).length;
  const lowRiskCount = assumptions.filter(
    (a) => (a.risk ?? a.riskLevel) === 'low',
  ).length;

  const askedQuestionsCount = interviewQuestions.filter(
    (q) => q.status === 'Asked',
  ).length;
  const notAskedQuestionsCount = interviewQuestions.length - askedQuestionsCount;

  const plannedExperimentsCount = experiments.filter(
    (e) => e.status === 'Planned',
  ).length;
  const inProgressExperimentsCount = experiments.filter(
    (e) => e.status === 'In Progress',
  ).length;
  const completedExperimentsCount = experiments.filter(
    (e) => e.status === 'Completed',
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Action & Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigateTo('my-ideas', idea.id)}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to My Ideas</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleIdeaSharing(idea.id)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap ${
              isShared
                ? 'border border-[#DFDCEB] bg-white text-[#524E73] hover:bg-[#FFF1EE] hover:text-[#D9483B]'
                : 'bg-[#EEF2FF] text-[#3730A3] hover:bg-[#E0E7FF]'
            }`}
          >
            {isShared ? (
              <>
                <Lock className="h-4 w-4" />
                <span>Make Private</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>Share with Mentors</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => openEditIdeaModal(idea)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
          >
            <Pencil className="h-4 w-4 text-[#4338CA]" />
            <span>Edit Idea</span>
          </button>

          <button
            type="button"
            onClick={() => openDeleteConfirmModal(idea)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold text-[#D9483B] hover:bg-[#FFF1EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Section 1: Idea Overview */}
      <section
        aria-labelledby="idea-overview-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)] sm:p-7"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_240px] lg:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B688A]">
              <span className="tabular-nums">Created {formatDate(idea.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Updated {formatDate(idea.updatedAt)}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  isShared
                    ? 'font-semibold text-[#4338CA]'
                    : 'font-semibold text-[#524E73]'
                }
              >
                {isShared ? 'Shared with Mentors' : 'Private'}
              </span>
              {isShared && idea.mentorReviewStatus === 'reviewed' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#15803D]">Mentor Reviewed</span>
                </>
              )}
            </div>

            <h1
              id="idea-overview-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
            >
              {idea.title}
            </h1>
            <p className="mt-1.5 text-sm text-[#6B688A]">
              Idea Overview and complete validation progress across VentureCheck modules.
            </p>
          </div>

          <div className="hidden lg:block overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
            <IllustrationImage
              src={IDEA_DETAILS_ILLUSTRATION_SRC}
              alt="Startup founder reviewing idea overview and validation plan"
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<Lightbulb className="h-10 w-10 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#ECEAF4] pt-6 md:grid-cols-3">
          <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
            <h2 className="text-xs font-semibold tracking-wide text-[#6B688A]">
              Target Audience
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#1E1B4B] whitespace-pre-line">
              {idea.targetAudience || 'No target audience provided yet.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
            <h2 className="text-xs font-semibold tracking-wide text-[#6B688A]">
              Problem Statement
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#312E59] whitespace-pre-line">
              {idea.problemStatement || 'No problem statement provided yet.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4">
            <h2 className="text-xs font-semibold tracking-wide text-[#6B688A]">
              Proposed Solution
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#312E59] whitespace-pre-line">
              {idea.proposedSolution ||
                idea.valueProposition ||
                'No proposed solution provided yet.'}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Validation Journey & Recommended Next Step */}
      {guidanceContext && <ValidationJourneySection context={guidanceContext} />}

      {/* Section 2: Validation Progress */}
      <section aria-labelledby="validation-progress-heading" className="space-y-4">
        <div>
          <h2
            id="validation-progress-heading"
            className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
          >
            Validation Progress
          </h2>
          <p className="mt-0.5 text-sm text-[#6B688A]">
            Live breakdown of saved assumptions, customer interview questions, and experiments
            linked to {idea.title}.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Assumptions Breakdown */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)]">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1E1B4B]">Assumptions</p>
                  <p className="mt-1 font-mono text-3xl font-semibold text-[#1E1B4B] tabular-nums">
                    {assumptions.length}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EE] text-[#E15B4C]">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-[#F1EFF8] pt-3 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#B91C1C]">High Risk</span>
                  <span className="font-mono font-semibold text-[#1E1B4B]">
                    {highRiskCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#B45309]">Medium Risk</span>
                  <span className="font-mono font-semibold text-[#1E1B4B]">
                    {mediumRiskCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#15803D]">Low Risk</span>
                  <span className="font-mono font-semibold text-[#1E1B4B]">
                    {lowRiskCount}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateTo('assumptions', idea.id)}
              className="mt-5 inline-flex h-10 w-full items-center justify-between rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
            >
              <span>View Assumptions</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#4338CA]" />
            </button>
          </div>

          {/* Interview Plan Breakdown */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)]">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1E1B4B]">Interview Plan</p>
                  <p className="mt-1 font-mono text-3xl font-semibold text-[#1E1B4B] tabular-nums">
                    {interviewQuestions.length}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                  <MessageSquareText className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-[#F1EFF8] pt-3 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#15803D]">Marked as Asked</span>
                  <span className="font-mono font-semibold text-[#1E1B4B]">
                    {askedQuestionsCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#524E73]">Not Asked Yet</span>
                  <span className="font-mono font-semibold text-[#1E1B4B]">
                    {notAskedQuestionsCount}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateTo('interview-plan', idea.id)}
              className="mt-5 inline-flex h-10 w-full items-center justify-between rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
            >
              <span>View Interview Plan</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#4338CA]" />
            </button>
          </div>

          {/* Experiments Breakdown */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)]">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1E1B4B]">Experiments</p>
                  <p className="mt-1 font-mono text-3xl font-semibold text-[#1E1B4B] tabular-nums">
                    {experiments.length}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                  <FlaskConical className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-[#F1EFF8] pt-3 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#3730A3]">Planned</span>
                  <span className="font-mono font-semibold text-[#1E1B4B]">
                    {plannedExperimentsCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#B45309]">In Progress</span>
                  <span className="font-mono font-semibold text-[#1E1B4B]">
                    {inProgressExperimentsCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#15803D]">Completed</span>
                  <span className="font-mono font-semibold text-[#1E1B4B]">
                    {completedExperimentsCount}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateTo('experiments', idea.id)}
              className="mt-5 inline-flex h-10 w-full items-center justify-between rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
            >
              <span>View Experiments</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#4338CA]" />
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Mentor Feedback (Read-Only for Student Founders) */}
      <section
        aria-labelledby="idea-mentor-feedback-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAF4] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
              <MessageSquareQuote className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="idea-mentor-feedback-heading"
                className="font-display text-lg font-bold text-[#1E1B4B]"
              >
                Mentor Feedback
              </h2>
              <p className="text-xs text-[#6B688A]">
                Read-only feedback submitted by Entrepreneurship Mentors for this idea.
              </p>
            </div>
          </div>

          <span className="text-xs font-medium text-[#524E73] tabular-nums">
            {feedbacks.length}{' '}
            {feedbacks.length === 1 ? 'Feedback Entry' : 'Feedback Entries'}
          </span>
        </div>

        {feedbacks.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-[#312E59]">
              No mentor feedback has been received for this idea yet.
            </p>
            <p className="mt-1 text-xs text-[#6B688A]">
              {isShared
                ? 'This idea is currently shared with Entrepreneurship Mentors and awaiting feedback.'
                : 'This idea is currently Private. Share it with Mentors above when you are ready for review.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {feedbacks.map((fb) => (
              <article
                key={fb.id}
                className="rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                  <span className="font-semibold text-[#4338CA]">{fb.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#312E59]">{fb.mentorName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatDateTime(fb.created_at)}</span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-bold text-[#1E1B4B]">
                  {fb.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#312E59] whitespace-pre-line">
                  {fb.message}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Personalized Idea-Based AI Analysis, Next Moves & Ask VentureCheck */}
      {guidanceContext && (
        <>
          <IdeaAnalysisSection context={guidanceContext} />
          <WhatsNextSection context={guidanceContext} highlightTopMove />
          <AskAboutIdeaSection context={guidanceContext} />
        </>
      )}
    </div>
  );
}
