import React, { useMemo, useState } from 'react';
import { ArrowLeft, Inbox, Layers, Search } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { IdeaCard } from '../dashboard/IdeaCard';
import { IllustrationImage } from '../common/IllustrationImage';

const MENTOR_ILLUSTRATION_SRC =
  '/src/assets/images/mentor_review_collaboration_1796802701964.jpg';

export function SharedIdeasPage() {
  const {
    session,
    mentorSharedIdeas,
    mentorStats,
    navigateTo,
    openMentorIdeaReview,
    toggleIdeaReviewStatus,
  } = useVenture();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_review' | 'reviewed'>('all');

  const isMentor = session?.role === 'entrepreneurship_mentor';

  const filteredIdeas = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return mentorSharedIdeas.filter((idea) => {
      if (statusFilter !== 'all' && idea.mentorReviewStatus !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        idea.title.toLowerCase().includes(query) ||
        idea.ownerName.toLowerCase().includes(query) ||
        idea.targetAudience.toLowerCase().includes(query) ||
        idea.problemStatement.toLowerCase().includes(query)
      );
    });
  }, [mentorSharedIdeas, searchQuery, statusFilter]);

  if (!isMentor) {
    return (
      <section className="mx-auto max-w-2xl py-8">
        <div className="rounded-2xl border border-[#E6E4F0] bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#1E1B4B]">
            Mentor Workspace Page
          </h1>
          <p className="mt-2 text-sm text-[#524E73]">
            Shared Ideas is available when signed in as an Entrepreneurship Mentor.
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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)] sm:p-7">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_240px]">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl">
              Shared Ideas
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#524E73] sm:text-base">
              Browse startup ideas shared by student founders, examine their validation evidence,
              and open any concept to provide structured mentorship feedback.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#524E73] tabular-nums">
              <span>
                <strong className="text-[#1E1B4B]">{mentorStats.sharedIdeasCount}</strong> Shared
              </span>
              <span className="text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-[#D95B43]">{mentorStats.pendingReviewCount}</strong>{' '}
                Awaiting Review
              </span>
              <span className="text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span>
                <strong className="text-[#15803D]">{mentorStats.reviewedCount}</strong> Reviewed
              </span>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[240px] lg:max-w-none overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
            <IllustrationImage
              src={MENTOR_ILLUSTRATION_SRC}
              alt="Entrepreneurship mentor reviewing shared startup ideas"
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<Layers className="h-10 w-10 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>
      </section>

      {/* Search & Status Filters */}
      {mentorSharedIdeas.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8480A3]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shared ideas by title, founder, or audience..."
              aria-label="Search shared ideas"
              className="h-10 w-full rounded-xl border border-[#E6E4F0] bg-white pr-3 pl-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            />
          </div>

          <div
            role="group"
            aria-label="Filter shared ideas by review status"
            className="inline-flex items-center gap-1 rounded-xl border border-[#E6E4F0] bg-white p-1 self-start sm:self-auto"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'pending_review', label: 'Awaiting Review' },
                { id: 'reviewed', label: 'Reviewed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-[#EEF2FF] text-[#3730A3] font-semibold'
                    : 'text-[#524E73] hover:text-[#1E1B4B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Shared Ideas Grid or Empty States */}
      {mentorSharedIdeas.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-12 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA]">
            <Inbox className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-[#1E1B4B]">
            No startup ideas have been shared yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#524E73]">
            When student founders choose to share an idea for mentorship, it will appear here with
            its problem statement, assumptions, interview plan, and experiments.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] hover:bg-[#F6F5FB]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Mentor Dashboard</span>
          </button>
        </div>
      ) : filteredIdeas.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#1E1B4B]">
            No shared ideas match your current filter.
          </p>
          <p className="mt-1 text-xs text-[#6B688A]">
            Try clearing your search or selecting a different review status tab.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('all');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredIdeas.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              isMentorView
              onView={openMentorIdeaReview}
              onToggleReview={toggleIdeaReviewStatus}
            />
          ))}
        </div>
      )}
    </div>
  );
}
