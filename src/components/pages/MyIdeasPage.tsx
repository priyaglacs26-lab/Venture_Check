import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Lightbulb,
  Lock,
  Pencil,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { AppRouteId, IdeaWithCounts } from '../../types/venture';
import { IllustrationImage } from '../common/IllustrationImage';
import { getValidationJourney } from '../../services/guidance';

const MY_IDEAS_HERO_SRC =
  '/src/assets/images/idea_canvas_brainstorming_1796801604169.jpg';
const EMPTY_WORKSPACE_SRC =
  '/src/assets/images/empty_ideas_workspace_1796801415765.jpg';

type MyIdeasFilterId =
  | 'all'
  | 'recently_created'
  | 'most_assumptions'
  | 'most_experiments'
  | 'shared_with_mentors';

const FILTER_OPTIONS: { id: MyIdeasFilterId; label: string }[] = [
  { id: 'all', label: 'All Ideas' },
  { id: 'recently_created', label: 'Recently Created' },
  { id: 'most_assumptions', label: 'Most Assumptions' },
  { id: 'most_experiments', label: 'Most Experiments' },
  { id: 'shared_with_mentors', label: 'Shared with Mentors' },
];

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

export function MyIdeasPage() {
  const {
    session,
    store,
    founderIdeas,
    navigateTo,
    openCreateIdeaOnCanvas,
    openIdeaDetailsPage,
    openEditIdeaModal,
    openDeleteConfirmModal,
    toggleIdeaSharing,
  } = useVenture();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<MyIdeasFilterId>('all');

  const isMentor = session?.role === 'entrepreneurship_mentor';

  const sharedCount = useMemo(
    () =>
      founderIdeas.filter((idea) =>
        Boolean(idea.shared_with_mentors || idea.sharedWithMentor),
      ).length,
    [founderIdeas],
  );

  const privateCount = founderIdeas.length - sharedCount;

  // Per-idea real validation progress details computed from actual stored records
  const progressByIdeaId = useMemo(() => {
    const map = new Map<
      string,
      {
        stagesCompleted: number;
        totalStages: number;
        askedCount: number;
        completedExperimentsCount: number;
        summaryLabel: string;
        nextStepTitle: string;
        nextStepActionLabel: string;
        nextStepRoute: AppRouteId;
      }
    >();

    founderIdeas.forEach((idea) => {
      const ideaAssumptions = store.assumptions.filter(
        (a) => (a.idea_id || a.ideaId) === idea.id,
      );
      const ideaQuestions = store.interviewQuestions.filter(
        (q) => (q.idea_id || q.ideaId) === idea.id,
      );
      const ideaExperiments = store.experiments.filter(
        (e) => (e.idea_id || e.ideaId) === idea.id,
      );
      const ideaFeedbacks = store.feedbacks.filter((f) => f.idea_id === idea.id);

      const journey = getValidationJourney({
        idea,
        assumptions: ideaAssumptions,
        interviewQuestions: ideaQuestions,
        experiments: ideaExperiments,
        feedbacks: ideaFeedbacks,
      });

      const askedCount = ideaQuestions.filter((q) => q.status === 'Asked').length;
      const completedExperimentsCount = ideaExperiments.filter(
        (e) => e.status === 'Completed',
      ).length;

      const detailParts: string[] = [];
      if (askedCount > 0) {
        detailParts.push(`${askedCount} asked`);
      }
      if (completedExperimentsCount > 0) {
        detailParts.push(`${completedExperimentsCount} exp. completed`);
      }

      const summaryLabel =
        detailParts.length > 0
          ? `${journey.completedCount} of ${journey.totalStages} stages (${detailParts.join(' · ')})`
          : `${journey.completedCount} of ${journey.totalStages} stages completed`;

      map.set(idea.id, {
        stagesCompleted: journey.completedCount,
        totalStages: journey.totalStages,
        askedCount,
        completedExperimentsCount,
        summaryLabel,
        nextStepTitle: journey.recommendedNextStep.title,
        nextStepActionLabel: journey.recommendedNextStep.actionLabel,
        nextStepRoute: journey.recommendedNextStep.targetRoute,
      });
    });

    return map;
  }, [
    founderIdeas,
    store.assumptions,
    store.interviewQuestions,
    store.experiments,
    store.feedbacks,
  ]);

  const filteredIdeas = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matches = founderIdeas.filter((idea) => {
      if (
        activeFilter === 'shared_with_mentors' &&
        !Boolean(idea.shared_with_mentors || idea.sharedWithMentor)
      ) {
        return false;
      }

      if (!query) return true;
      return (
        idea.title.toLowerCase().includes(query) ||
        idea.targetAudience.toLowerCase().includes(query) ||
        idea.problemStatement.toLowerCase().includes(query)
      );
    });

    const sorted = [...matches];
    if (activeFilter === 'recently_created') {
      sorted.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    } else if (activeFilter === 'most_assumptions') {
      sorted.sort((a, b) => {
        if (b.assumptionsCount !== a.assumptionsCount) {
          return b.assumptionsCount - a.assumptionsCount;
        }
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
    } else if (activeFilter === 'most_experiments') {
      sorted.sort((a, b) => {
        if (b.experimentsCount !== a.experimentsCount) {
          return b.experimentsCount - a.experimentsCount;
        }
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
    }

    return sorted;
  }, [founderIdeas, searchQuery, activeFilter]);

  if (isMentor) {
    return (
      <section className="mx-auto max-w-2xl py-8">
        <div className="rounded-2xl border border-[#E6E4F0] bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#1E1B4B]">
            Student Founder Workspace
          </h1>
          <p className="mt-2 text-sm text-[#524E73]">
            Use Shared Ideas to browse startup concepts shared by student founders.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('shared-ideas')}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Go to Shared Ideas</span>
          </button>
        </div>
      </section>
    );
  }

  const handleCardSurfaceClick = (
    event: React.MouseEvent<HTMLElement>,
    ideaId: string,
  ) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) {
      return;
    }
    openIdeaDetailsPage(ideaId);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section
        aria-labelledby="my-ideas-page-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)] sm:p-7"
      >
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_240px]">
          <div>
            <h1
              id="my-ideas-page-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
            >
              My Ideas
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#524E73] sm:text-base">
              Organise your startup concepts, monitor real-time validation progress across
              assumptions, interviews, and experiments, and manage mentor visibility.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#524E73] tabular-nums">
              <span>
                <strong className="text-[#1E1B4B]">{founderIdeas.length}</strong>{' '}
                {founderIdeas.length === 1 ? 'Total Idea' : 'Total Ideas'}
              </span>
              <span className="text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-[#4338CA]">{sharedCount}</strong> Shared with Mentors
              </span>
              <span className="text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-[#1E1B4B]">{privateCount}</strong> Private
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openCreateIdeaOnCanvas}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Create New Idea</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-4 w-4 text-[#6B688A]" />
                <span>Back to Dashboard</span>
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[240px] lg:max-w-none overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
            <IllustrationImage
              src={MY_IDEAS_HERO_SRC}
              alt="Student founder organising startup ideas and validation concepts"
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<Lightbulb className="h-10 w-10 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      {founderIdeas.length > 0 && (
        <section aria-label="Search and filter my ideas" className="space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8480A3]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, target audience, or problem..."
                aria-label="Search my ideas"
                className="h-10 w-full rounded-xl border border-[#E6E4F0] bg-white pr-3 pl-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
              />
            </div>

            <div
              role="group"
              aria-label="Filter startup ideas"
              className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E6E4F0] bg-white p-1"
            >
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setActiveFilter(option.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeFilter === option.id
                      ? 'bg-[#EEF2FF] text-[#3730A3] font-semibold'
                      : 'text-[#524E73] hover:text-[#1E1B4B]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Ideas Grid or Empty States */}
      {founderIdeas.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-12 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
          <div className="mx-auto w-full max-w-[220px] overflow-hidden rounded-xl bg-white">
            <IllustrationImage
              src={EMPTY_WORKSPACE_SRC}
              alt="Empty startup ideas workspace illustration"
              className="aspect-[4/3] w-full object-contain"
              fallbackIcon={<Lightbulb className="h-8 w-8 text-[#4338CA]" />}
              fallbackBgClassName="mx-auto h-16 w-16 rounded-2xl bg-[#EEF2FF]"
            />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-[#1E1B4B]">
            You have not created any startup ideas yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#524E73]">
            Use the Idea Canvas to capture your target audience, the problem you want to solve, and
            your proposed solution.
          </p>
          <button
            type="button"
            onClick={openCreateIdeaOnCanvas}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Create Your First Idea</span>
          </button>
        </div>
      ) : filteredIdeas.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
          <h2 className="font-display text-base font-semibold text-[#1E1B4B]">
            No startup ideas match your search or filter
          </h2>
          <p className="mt-1 text-xs text-[#6B688A]">
            Try adjusting your search keywords or resetting the active filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-4 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
          >
            Clear Search & Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredIdeas.map((idea: IdeaWithCounts) => {
            const isShared = Boolean(idea.shared_with_mentors || idea.sharedWithMentor);
            const progress = progressByIdeaId.get(idea.id) ?? {
              stagesCompleted: 1,
              totalStages: 6,
              askedCount: 0,
              completedExperimentsCount: 0,
              summaryLabel: '1 of 6 stages completed',
              nextStepTitle: 'Identify assumptions for this idea',
              nextStepActionLabel: 'Identify Assumptions',
              nextStepRoute: 'assumptions' as AppRouteId,
            };
            const solutionPreview =
              idea.proposedSolution || idea.valueProposition || 'No proposed solution added yet.';

            return (
              <article
                key={idea.id}
                onClick={(e) => handleCardSurfaceClick(e, idea.id)}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:border-[#C7D2FE] hover:shadow-[0_10px_24px_-8px_rgba(49,46,129,0.12)]"
              >
                <div>
                  {/* Quiet 1-line unboxed metadata kicker */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                    <span className="tabular-nums">
                      Created {formatDate(idea.createdAt) || 'Recently'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        isShared
                          ? 'font-semibold text-[#4338CA]'
                          : 'font-medium text-[#524E73]'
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

                  {/* Idea Title */}
                  <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-[#1E1B4B] group-hover:text-[#3730A3] transition-colors">
                    {idea.title}
                  </h2>

                  {/* Target Audience */}
                  <div className="mt-3">
                    <p className="text-xs font-medium text-[#6B688A]">Target Audience</p>
                    <p className="mt-0.5 text-sm text-[#312E59] line-clamp-1">
                      {idea.targetAudience}
                    </p>
                  </div>

                  {/* Problem Statement & Proposed Solution Previews */}
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-[#6B688A]">Problem Statement</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#524E73] line-clamp-2">
                        {idea.problemStatement}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#6B688A]">Proposed Solution</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#524E73] line-clamp-2">
                        {solutionPreview}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-[#F1EFF8] pt-4 space-y-3.5">
                  {/* Real Validation Progress Bar */}
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#312E59]">Validation Journey</span>
                      <span className="text-[#6B688A] tabular-nums">
                        {progress.summaryLabel}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 grid grid-cols-6 gap-1.5"
                      aria-label={`Validation progress: ${progress.stagesCompleted} of ${progress.totalStages} stages`}
                    >
                      {[1, 2, 3, 4, 5, 6].map((step) => (
                        <div
                          key={step}
                          className={`h-1.5 rounded-full transition-colors ${
                            step <= progress.stagesCompleted
                              ? 'bg-[#4338CA]'
                              : 'bg-[#ECEAF4]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Contextual Recommended Next Action */}
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#4338CA]">
                        Recommended Next Step
                      </p>
                      <p className="truncate text-xs font-medium text-[#312E59]">
                        {progress.nextStepTitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo(progress.nextStepRoute, idea.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#C7D2FE] bg-white px-2.5 text-xs font-semibold text-[#3730A3] hover:bg-[#EEF2FF] whitespace-nowrap shrink-0"
                    >
                      <span>{progress.nextStepActionLabel}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Actual Linked Record Counts */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#524E73] tabular-nums">
                    <span>
                      {idea.assumptionsCount}{' '}
                      {idea.assumptionsCount === 1 ? 'Assumption' : 'Assumptions'}
                    </span>
                    <span className="text-[#C9C5DF]" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      {idea.interviewQuestionsCount}{' '}
                      {idea.interviewQuestionsCount === 1
                        ? 'Interview Question'
                        : 'Interview Questions'}
                    </span>
                    <span className="text-[#C9C5DF]" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      {idea.experimentsCount}{' '}
                      {idea.experimentsCount === 1 ? 'Experiment' : 'Experiments'}
                    </span>
                    {idea.feedbackCount > 0 && (
                      <>
                        <span className="text-[#C9C5DF]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#4338CA]">
                          {idea.feedbackCount} Mentor Feedback
                        </span>
                      </>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openIdeaDetailsPage(idea.id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-all hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#4338CA]" />
                        <span>View Details</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openIdeaDetailsPage(idea.id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 px-3 text-xs font-semibold text-[#3730A3] transition-colors hover:bg-[#E0E7FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#4338CA]" />
                        <span>AI Guidance</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleIdeaSharing(idea.id)}
                        className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0 ${
                          isShared
                            ? 'border border-[#E6E4F0] bg-white text-[#524E73] hover:bg-[#FFF1EE] hover:text-[#D9483B]'
                            : 'bg-[#EEF2FF] text-[#3730A3] hover:bg-[#E0E7FF]'
                        }`}
                      >
                        {isShared ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>Make Private</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="h-3.5 w-3.5" />
                            <span>Share with Mentors</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditIdeaModal(idea)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#524E73] transition-colors hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteConfirmModal(idea)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#D9483B] transition-colors hover:bg-[#FFF1EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
