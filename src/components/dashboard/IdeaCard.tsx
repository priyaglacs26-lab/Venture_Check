import React from 'react';
import { Eye, Pencil, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { IdeaWithCounts } from '../../types/venture';

interface IdeaCardProps {
  idea: IdeaWithCounts;
  isMentorView?: boolean;
  onView: (ideaId: string) => void;
  onEdit?: (idea: IdeaWithCounts) => void;
  onDelete?: (idea: IdeaWithCounts) => void;
  onToggleReview?: (ideaId: string) => void;
}

export function IdeaCard({
  idea,
  isMentorView = false,
  onView,
  onEdit,
  onDelete,
  onToggleReview,
}: IdeaCardProps) {
  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(idea.updatedAt));
    } catch {
      return '';
    }
  })();

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:border-[#C7D2FE] hover:shadow-[0_8px_20px_-6px_rgba(49,46,129,0.1)]">
      <div>
        {/* Quiet 1-line unboxed metadata kicker */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
          {isMentorView ? (
            <>
              <span className="font-medium text-[#312E59]">Founder: {idea.ownerName}</span>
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
            </>
          ) : (
            <>
              <span>Updated {formattedDate}</span>
              {idea.sharedWithMentor && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#4338CA]">
                    {idea.mentorReviewStatus === 'reviewed'
                      ? 'Mentor Reviewed'
                      : 'Shared with Mentors'}
                  </span>
                </>
              )}
            </>
          )}
        </div>

        {/* Idea Title */}
        <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#1E1B4B]">
          {idea.title}
        </h3>

        {/* Target Audience */}
        <div className="mt-3">
          <p className="text-xs font-medium text-[#6B688A]">Target Audience</p>
          <p className="mt-0.5 text-sm text-[#312E59] line-clamp-1">{idea.targetAudience}</p>
        </div>

        {/* Problem Statement */}
        <div className="mt-3">
          <p className="text-xs font-medium text-[#6B688A]">Problem Statement</p>
          <p className="mt-0.5 text-sm leading-relaxed text-[#524E73] line-clamp-3">
            {idea.problemStatement}
          </p>
        </div>
      </div>

      <div className="mt-5 border-t border-[#F1EFF8] pt-4">
        {/* Validation Record Counts as clean unboxed typographic row */}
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
            {idea.interviewQuestionsCount === 1 ? 'Interview Question' : 'Interview Questions'}
          </span>
          <span className="text-[#C9C5DF]" aria-hidden="true">
            ·
          </span>
          <span>
            {idea.experimentsCount}{' '}
            {idea.experimentsCount === 1 ? 'Experiment' : 'Experiments'}
          </span>
          {(isMentorView || idea.feedbackCount > 0) && (
            <>
              <span className="text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#4338CA]">
                {idea.feedbackCount}{' '}
                {idea.feedbackCount === 1 ? 'Feedback' : 'Feedback Notes'}
              </span>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onView(idea.id)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-all duration-150 hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
          >
            <Eye className="h-3.5 w-3.5 text-[#4338CA]" />
            <span>View Idea</span>
          </button>

          {isMentorView ? (
            onToggleReview && (
              <button
                type="button"
                onClick={() => onToggleReview(idea.id)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0 ${
                  idea.mentorReviewStatus === 'reviewed'
                    ? 'border border-[#E6E4F0] bg-white text-[#312E59] hover:bg-[#F6F5FB]'
                    : 'bg-[#4338CA] text-white hover:bg-[#3730A3]'
                }`}
              >
                {idea.mentorReviewStatus === 'reviewed' ? (
                  <>
                    <Clock className="h-3.5 w-3.5" />
                    <span>Mark Pending</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Mark Reviewed</span>
                  </>
                )}
              </button>
            )
          ) : (
            <div className="flex items-center gap-1.5">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(idea)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#524E73] transition-colors duration-150 hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(idea)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#D9483B] transition-colors duration-150 hover:bg-[#FFF1EE] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
