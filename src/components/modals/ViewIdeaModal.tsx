import React, { useEffect } from 'react';
import {
  X,
  Pencil,
  Trash2,
  LayoutGrid,
  ShieldAlert,
  MessageSquareText,
  MessageSquareQuote,
  FlaskConical,
  CheckCircle2,
  Clock,
  Share2,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { attachCountsToIdeas } from '../../services/storage';

export function ViewIdeaModal() {
  const {
    store,
    session,
    activeRoute,
    viewingIdeaId,
    deletingIdea,
    closeViewIdeaModal,
    openEditIdeaModal,
    openEditIdeaOnCanvas,
    openDeleteConfirmModal,
    toggleIdeaSharing,
    toggleIdeaReviewStatus,
    navigateTo,
  } = useVenture();

  useEffect(() => {
    if (!viewingIdeaId || deletingIdea) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeViewIdeaModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [viewingIdeaId, deletingIdea, closeViewIdeaModal]);

  if (!viewingIdeaId) return null;

  const rawIdea = store.ideas.find((item) => item.id === viewingIdeaId);
  if (!rawIdea || !session) return null;

  const isMentor = session.role === 'entrepreneurship_mentor';
  const isShared = Boolean(rawIdea.shared_with_mentors || rawIdea.sharedWithMentor);
  if (!isMentor && rawIdea.ownerId !== session.id) return null;
  if (isMentor && !isShared) return null;

  const [idea] = attachCountsToIdeas([rawIdea], store);

  const ideaFeedbacks = store.feedbacks
    .filter((fb) => fb.idea_id === idea.id)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  const handleOpenModule = (
    route: 'idea-canvas' | 'assumptions' | 'interview-plan' | 'experiments',
  ) => {
    closeViewIdeaModal();
    navigateTo(route, idea.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-idea-title"
    >
      <div
        className="fixed inset-0 bg-[#1E1B4B]/40 backdrop-blur-[1px]"
        onClick={closeViewIdeaModal}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#E6E4F0] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#ECEAF4] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
              <span>Founder: {idea.ownerName}</span>
              <span aria-hidden="true">·</span>
              <span>Created {formatDate(idea.createdAt)}</span>
              {isShared && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#4338CA]">
                    {idea.mentorReviewStatus === 'reviewed'
                      ? 'Mentor Reviewed'
                      : 'Shared for Mentor Review'}
                  </span>
                </>
              )}
            </div>
            <h2
              id="view-idea-title"
              className="mt-1 font-display text-xl font-bold text-[#1E1B4B]"
            >
              {idea.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeViewIdeaModal}
            aria-label="Close idea details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#6B688A]">
              Target Audience
            </h3>
            <p className="mt-1 text-sm text-[#1E1B4B] leading-relaxed">
              {idea.targetAudience}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#6B688A]">
              Problem Statement
            </h3>
            <p className="mt-1 text-sm text-[#524E73] leading-relaxed whitespace-pre-line">
              {idea.problemStatement}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#6B688A]">
              Proposed Solution
            </h3>
            <p className="mt-1 text-sm text-[#524E73] leading-relaxed whitespace-pre-line">
              {idea.proposedSolution || idea.valueProposition || 'No proposed solution provided yet.'}
            </p>
          </div>

          {/* Validation Summary Row */}
          <div className="border-t border-[#ECEAF4] pt-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#6B688A]">
              Validation Records Linked to This Idea
            </h3>
            <div className="mt-3 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#F8F7FC] px-3.5 py-3">
                <p className="font-mono text-xl font-semibold text-[#1E1B4B] tabular-nums">
                  {idea.assumptionsCount}
                </p>
                <p className="mt-0.5 text-xs text-[#6B688A]">Assumptions</p>
              </div>
              <div className="rounded-xl bg-[#F8F7FC] px-3.5 py-3">
                <p className="font-mono text-xl font-semibold text-[#1E1B4B] tabular-nums">
                  {idea.interviewQuestionsCount}
                </p>
                <p className="mt-0.5 text-xs text-[#6B688A]">Interview Questions</p>
              </div>
              <div className="rounded-xl bg-[#F8F7FC] px-3.5 py-3">
                <p className="font-mono text-xl font-semibold text-[#1E1B4B] tabular-nums">
                  {idea.experimentsCount}
                </p>
                <p className="mt-0.5 text-xs text-[#6B688A]">Experiments</p>
              </div>
            </div>
          </div>

          {/* Read-only Mentor Feedback Received Section */}
          <div className="border-t border-[#ECEAF4] pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#6B688A]">
                <MessageSquareQuote className="h-3.5 w-3.5 text-[#4338CA]" />
                <span>Mentor Feedback Received ({ideaFeedbacks.length})</span>
              </h3>
              {!isMentor && session?.id === idea.ownerId && (
                <button
                  type="button"
                  onClick={() => toggleIdeaSharing(idea.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isShared
                      ? 'border border-[#DFDCEB] bg-white text-[#524E73] hover:bg-[#FFF1EE] hover:text-[#D9483B]'
                      : 'bg-[#EEF2FF] text-[#3730A3] hover:bg-[#E0E7FF]'
                  }`}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{isShared ? 'Stop Sharing' : 'Share with Mentors'}</span>
                </button>
              )}
            </div>

            {ideaFeedbacks.length === 0 ? (
              <div className="mt-2.5 rounded-xl border border-[#ECEAF4] bg-[#FAF9FD] px-4 py-4">
                <p className="text-xs leading-relaxed text-[#6B688A]">
                  No mentor feedback has been received for this idea yet.
                  {!isShared && !isMentor
                    ? ' Share this idea with Entrepreneurship Mentors when you are ready for review.'
                    : ''}
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {ideaFeedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-[#E6E4F0] bg-[#FAF9FD] p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                      <span className="font-semibold text-[#4338CA]">{fb.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#312E59]">{fb.mentorName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDate(fb.created_at)}</span>
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-[#1E1B4B]">
                      {fb.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#312E59] whitespace-pre-line">
                      {fb.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Shortcuts to future modules for this idea (Founder only) */}
          {!isMentor && (
            <div className="border-t border-[#ECEAF4] pt-4">
              <h3 className="text-xs font-semibold tracking-wide text-[#6B688A]">
                Continue Validation
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => handleOpenModule('idea-canvas')}
                  className="flex items-center gap-2 rounded-xl border border-[#E6E4F0] bg-white px-3 py-2 text-xs font-medium text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-[#4338CA] shrink-0" />
                  <span className="truncate">Idea Canvas</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenModule('assumptions')}
                  className="flex items-center gap-2 rounded-xl border border-[#E6E4F0] bg-white px-3 py-2 text-xs font-medium text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-[#4338CA] shrink-0" />
                  <span className="truncate">Assumptions</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenModule('interview-plan')}
                  className="flex items-center gap-2 rounded-xl border border-[#E6E4F0] bg-white px-3 py-2 text-xs font-medium text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                >
                  <MessageSquareText className="h-3.5 w-3.5 text-[#4338CA] shrink-0" />
                  <span className="truncate">Interview Plan</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenModule('experiments')}
                  className="flex items-center gap-2 rounded-xl border border-[#E6E4F0] bg-white px-3 py-2 text-xs font-medium text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-[#4338CA] shrink-0" />
                  <span className="truncate">Experiments</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAF4] px-6 py-4">
          {isMentor ? (
            <button
              type="button"
              onClick={() => toggleIdeaReviewStatus(idea.id)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                idea.mentorReviewStatus === 'reviewed'
                  ? 'border border-[#DFDCEB] bg-white text-[#312E59] hover:bg-[#F6F5FB]'
                  : 'bg-[#4338CA] text-white hover:bg-[#3730A3]'
              }`}
            >
              {idea.mentorReviewStatus === 'reviewed' ? (
                <>
                  <Clock className="h-4 w-4" />
                  <span>Mark Awaiting Review</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Mark as Reviewed</span>
                </>
              )}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  activeRoute === 'idea-canvas'
                    ? openEditIdeaOnCanvas(idea)
                    : openEditIdeaModal(idea)
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3] whitespace-nowrap"
              >
                <Pencil className="h-4 w-4 text-[#4338CA]" />
                <span>Edit Idea</span>
              </button>
              <button
                type="button"
                onClick={() => openDeleteConfirmModal(idea)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium text-[#D9483B] hover:bg-[#FFF1EE] whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={closeViewIdeaModal}
            className="inline-flex h-10 items-center rounded-xl bg-[#1E1B4B] px-4 text-sm font-medium text-white hover:bg-[#312E81] whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
