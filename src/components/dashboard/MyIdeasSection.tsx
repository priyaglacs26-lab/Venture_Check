import React, { useMemo, useState } from 'react';
import { Lightbulb, Plus, Search, Inbox } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { IdeaCard } from './IdeaCard';
import { IllustrationImage } from '../common/IllustrationImage';

const EMPTY_WORKSPACE_SRC =
  '/src/assets/images/empty_ideas_workspace_1796801415765.jpg';

export function MyIdeasSection() {
  const {
    session,
    founderIdeas,
    mentorSharedIdeas,
    openCreateIdeaOnCanvas,
    openViewIdeaModal,
    openEditIdeaModal,
    openDeleteConfirmModal,
    toggleIdeaReviewStatus,
  } = useVenture();

  const [searchQuery, setSearchQuery] = useState('');
  const [mentorFilter, setMentorFilter] = useState<'all' | 'pending_review' | 'reviewed'>('all');

  const isMentor = session?.role === 'entrepreneurship_mentor';
  const sourceIdeas = isMentor ? mentorSharedIdeas : founderIdeas;

  const filteredIdeas = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sourceIdeas.filter((idea) => {
      if (isMentor && mentorFilter !== 'all' && idea.mentorReviewStatus !== mentorFilter) {
        return false;
      }
      if (!query) return true;
      return (
        idea.title.toLowerCase().includes(query) ||
        idea.targetAudience.toLowerCase().includes(query) ||
        idea.problemStatement.toLowerCase().includes(query) ||
        idea.ownerName.toLowerCase().includes(query)
      );
    });
  }, [sourceIdeas, searchQuery, isMentor, mentorFilter]);

  return (
    <section aria-labelledby="my-ideas-heading" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="my-ideas-heading"
            className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
          >
            {isMentor ? 'Shared Startup Ideas' : 'My Ideas'}
          </h2>
          <p className="mt-0.5 text-sm text-[#6B688A]">
            {isMentor
              ? 'Startup ideas shared by student founders for mentorship review and feedback.'
              : 'Track your startup concepts and their linked validation records.'}
          </p>
        </div>

        {!isMentor && (
          <button
            type="button"
            onClick={openCreateIdeaOnCanvas}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] shadow-xs transition-all duration-150 hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4 text-[#4338CA]" />
            <span>Create New Idea</span>
          </button>
        )}
      </div>

      {/* Search & Mentor Filter Toolbar when populated */}
      {sourceIdeas.length > 0 && (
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
              placeholder={
                isMentor
                  ? 'Search shared ideas by title, founder, or audience...'
                  : 'Search ideas by title, audience, or problem...'
              }
              aria-label="Search ideas"
              className="h-10 w-full rounded-xl border border-[#E6E4F0] bg-white pr-3 pl-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            />
          </div>

          {isMentor && (
            <div
              role="group"
              aria-label="Filter by review status"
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
                  onClick={() => setMentorFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mentorFilter === tab.id
                      ? 'bg-[#EEF2FF] text-[#3730A3] font-semibold'
                      : 'text-[#524E73] hover:text-[#1E1B4B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {sourceIdeas.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)] sm:py-12">
          <div className="mx-auto w-full max-w-[220px] overflow-hidden rounded-xl bg-white">
            <IllustrationImage
              src={EMPTY_WORKSPACE_SRC}
              alt="Empty startup idea workspace notebook and lightbulb illustration"
              className="aspect-[4/3] w-full object-contain"
              fallbackIcon={
                isMentor ? (
                  <Inbox className="h-8 w-8 text-[#4338CA]" aria-hidden="true" />
                ) : (
                  <Lightbulb className="h-8 w-8 text-[#4338CA]" aria-hidden="true" />
                )
              }
              fallbackBgClassName="mx-auto h-16 w-16 rounded-2xl bg-[#EEF2FF]"
            />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold text-[#1E1B4B]">
            {isMentor
              ? 'No ideas shared for review yet'
              : 'You have not created any startup ideas yet'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#524E73] leading-relaxed">
            {isMentor
              ? 'When student founders share an idea for mentor review, it will appear here with its assumptions, interview questions, and planned experiments.'
              : 'Start by capturing your first startup concept, who you are building for, and the core problem you want to validate.'}
          </p>
          {!isMentor && (
            <div className="mt-6">
              <button
                type="button"
                onClick={openCreateIdeaOnCanvas}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all duration-150 hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Create Your First Idea</span>
              </button>
            </div>
          )}
        </div>
      ) : filteredIdeas.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#1E1B4B]">
            No matching ideas found.
          </p>
          <p className="mt-1 text-xs text-[#6B688A]">
            Try clearing your search or changing the review status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setMentorFilter('all');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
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
              isMentorView={isMentor}
              onView={openViewIdeaModal}
              onEdit={isMentor ? undefined : openEditIdeaModal}
              onDelete={isMentor ? undefined : openDeleteConfirmModal}
              onToggleReview={isMentor ? toggleIdeaReviewStatus : undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
}
