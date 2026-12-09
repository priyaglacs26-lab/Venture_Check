import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  MessageSquareQuote,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  FIELD_LIMITS,
  MentorFeedbackFieldKey,
  validateMentorFeedback,
} from '../../services/validation';
import { MentorFeedback, MentorFeedbackCategory, StartupIdea } from '../../types/venture';
import { DeleteFeedbackModal } from '../modals/DeleteFeedbackModal';

const FEEDBACK_CATEGORIES: MentorFeedbackCategory[] = [
  'Problem Validation',
  'Target Audience',
  'Proposed Solution',
  'Assumptions',
  'Customer Interviews',
  'Experiments',
  'General Suggestions',
];

function formatDateTime(iso: string): string {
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

export function MentorFeedbackPage() {
  const {
    session,
    store,
    navigateTo,
    openMentorIdeaReview,
    updateMentorFeedback,
    deleteMentorFeedback,
  } = useVenture();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | MentorFeedbackCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] =
    useState<MentorFeedbackCategory>('Problem Validation');
  const [editMessage, setEditMessage] = useState('');
  const [editErrors, setEditErrors] = useState<Partial<Record<MentorFeedbackFieldKey, string>>>({});
  const [deletingFeedback, setDeletingFeedback] = useState<MentorFeedback | null>(null);

  const isMentor = session?.role === 'entrepreneurship_mentor';

  const sharedIdeaMap = useMemo(() => {
    const map = new Map<string, StartupIdea>();
    store.ideas.forEach((idea) => {
      if (Boolean(idea.shared_with_mentors || idea.sharedWithMentor)) {
        map.set(idea.id, idea);
      }
    });
    return map;
  }, [store.ideas]);

  const myFeedbackItems = useMemo(() => {
    if (!session) return [];
    return store.feedbacks
      .filter((fb) => fb.mentor_id === session.id && sharedIdeaMap.has(fb.idea_id))
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }, [store.feedbacks, session, sharedIdeaMap]);

  const filteredFeedbacks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return myFeedbackItems.filter((fb) => {
      if (categoryFilter !== 'all' && fb.category !== categoryFilter) {
        return false;
      }
      if (!query) return true;
      const parentIdea = sharedIdeaMap.get(fb.idea_id);
      return (
        fb.title.toLowerCase().includes(query) ||
        fb.message.toLowerCase().includes(query) ||
        fb.category.toLowerCase().includes(query) ||
        (parentIdea?.title.toLowerCase().includes(query) ?? false) ||
        (parentIdea?.ownerName.toLowerCase().includes(query) ?? false)
      );
    });
  }, [myFeedbackItems, searchQuery, categoryFilter, sharedIdeaMap]);

  if (!isMentor) {
    return (
      <section className="mx-auto max-w-2xl py-8">
        <div className="rounded-2xl border border-[#E6E4F0] bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#1E1B4B]">
            Mentor Workspace Page
          </h1>
          <p className="mt-2 text-sm text-[#524E73]">
            The Mentor Feedback page is available when signed in as an Entrepreneurship Mentor.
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

  const startEditing = (fb: MentorFeedback) => {
    setEditingId(fb.id);
    setEditTitle(fb.title);
    setEditCategory(fb.category);
    setEditMessage(fb.message);
    setEditErrors({});
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle('');
    setEditMessage('');
    setEditErrors({});
  };

  const saveEdit = (e: React.FormEvent, feedback: MentorFeedback) => {
    e.preventDefault();
    const validation = validateMentorFeedback(
      {
        idea_id: feedback.idea_id,
        title: editTitle,
        category: editCategory,
        message: editMessage,
      },
      {
        session,
        ideas: store.ideas,
      },
    );

    if (!validation.ok) {
      setEditErrors(validation.errors);
      return;
    }

    const result = updateMentorFeedback(feedback.id, {
      title: validation.data.title,
      category: validation.data.category,
      message: validation.data.message,
    });

    if (!result.ok) {
      setEditErrors(result.errors ?? { form: result.error });
      return;
    }

    cancelEditing();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)] sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl">
              Feedback
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#524E73] sm:text-base">
              Review, update, or remove constructive feedback you have submitted across shared
              student startup ideas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('shared-ideas')}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>Browse Shared Ideas</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Search & Category Filter */}
      {myFeedbackItems.length > 0 && (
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
              placeholder="Search your feedback or startup idea..."
              aria-label="Search mentor feedback"
              className="h-10 w-full rounded-xl border border-[#E6E4F0] bg-white pr-3 pl-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="feedback-category-filter" className="text-xs font-medium text-[#6B688A]">
              Category:
            </label>
            <select
              id="feedback-category-filter"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'all' | MentorFeedbackCategory)
              }
              className="h-10 rounded-xl border border-[#E6E4F0] bg-white px-3 text-sm text-[#1E1B4B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            >
              <option value="all">All Categories</option>
              {FEEDBACK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Feedback List or Empty State */}
      {myFeedbackItems.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-12 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA]">
            <MessageSquareQuote className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-[#1E1B4B]">
            No feedback submitted yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#524E73]">
            Open any shared startup idea to inspect its assumptions, customer interviews, and
            experiments, then submit constructive mentor feedback.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('shared-ideas')}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white hover:bg-[#3730A3]"
          >
            <span>Explore Shared Ideas</span>
          </button>
        </div>
      ) : filteredFeedbacks.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#1E1B4B]">
            No feedback entries match your search or category filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredFeedbacks.map((fb) => {
            const parentIdea = sharedIdeaMap.get(fb.idea_id);
            const isEditing = editingId === fb.id;

            return (
              <article
                key={fb.id}
                className="rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFF8] pb-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                    <span className="font-semibold text-[#1E1B4B]">
                      {parentIdea?.title ?? 'Shared Startup Idea'}
                    </span>
                    {parentIdea && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Founder: {parentIdea.ownerName}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#4338CA]">{fb.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDateTime(fb.created_at)}</span>
                  </div>

                  {parentIdea && (
                    <button
                      type="button"
                      onClick={() => openMentorIdeaReview(parentIdea.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DFDCEB] bg-[#F8F7FC] px-3 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] whitespace-nowrap"
                    >
                      <span>Open Idea Review</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#4338CA]" />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <form onSubmit={(e) => saveEdit(e, fb)} noValidate className="mt-4 space-y-4">
                    {(editErrors.form || editErrors.idea_id) && (
                      <div
                        role="alert"
                        className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#B91C1C]"
                      >
                        {editErrors.form || editErrors.idea_id}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`edit-fb-title-${fb.id}`}
                            className="block text-xs font-semibold text-[#1E1B4B]"
                          >
                            Feedback Title <span className="text-[#D9483B]">*</span>
                          </label>
                          <span className="text-[11px] text-[#6B688A] tabular-nums">
                            {editTitle.trim().length}/{FIELD_LIMITS.FEEDBACK_TITLE_MAX}
                          </span>
                        </div>
                        <input
                          id={`edit-fb-title-${fb.id}`}
                          type="text"
                          value={editTitle}
                          onChange={(e) => {
                            setEditTitle(e.target.value);
                            if (editErrors.title || editErrors.form) {
                              setEditErrors((prev) => ({
                                ...prev,
                                title: undefined,
                                form: undefined,
                              }));
                            }
                          }}
                          aria-invalid={Boolean(editErrors.title)}
                          className={`mt-1 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1E1B4B] focus:outline-none focus:ring-2 ${
                            editErrors.title
                              ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                              : 'border-[#E6E4F0] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                          }`}
                        />
                        {editErrors.title && (
                          <p className="mt-1 text-xs font-medium text-[#D9483B]">
                            {editErrors.title}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-fb-cat-${fb.id}`}
                          className="block text-xs font-semibold text-[#1E1B4B]"
                        >
                          Feedback Category
                        </label>
                        <select
                          id={`edit-fb-cat-${fb.id}`}
                          value={editCategory}
                          onChange={(e) => {
                            setEditCategory(e.target.value as MentorFeedbackCategory);
                            if (editErrors.category) {
                              setEditErrors((prev) => ({ ...prev, category: undefined }));
                            }
                          }}
                          aria-invalid={Boolean(editErrors.category)}
                          className={`mt-1 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 ${
                            editErrors.category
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
                        {editErrors.category && (
                          <p className="mt-1 text-xs font-medium text-[#D9483B]">
                            {editErrors.category}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`edit-fb-msg-${fb.id}`}
                          className="block text-xs font-semibold text-[#1E1B4B]"
                        >
                          Feedback Message <span className="text-[#D9483B]">*</span>
                        </label>
                        <span className="text-[11px] text-[#6B688A] tabular-nums">
                          {editMessage.trim().length}/{FIELD_LIMITS.FEEDBACK_MESSAGE_MAX}
                        </span>
                      </div>
                      <textarea
                        id={`edit-fb-msg-${fb.id}`}
                        rows={3}
                        value={editMessage}
                        onChange={(e) => {
                          setEditMessage(e.target.value);
                          if (editErrors.message || editErrors.form) {
                            setEditErrors((prev) => ({
                              ...prev,
                              message: undefined,
                              form: undefined,
                            }));
                          }
                        }}
                        aria-invalid={Boolean(editErrors.message)}
                        className={`mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm text-[#1E1B4B] focus:outline-none focus:ring-2 ${
                          editErrors.message
                            ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                            : 'border-[#E6E4F0] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                        }`}
                      />
                      {editErrors.message && (
                        <p className="mt-1 text-xs font-medium text-[#D9483B]">
                          {editErrors.message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-white px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#F6F5FB]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center rounded-xl bg-[#4338CA] px-4 text-xs font-semibold text-white hover:bg-[#3730A3]"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h2 className="font-display text-lg font-bold text-[#1E1B4B]">
                        {fb.title}
                      </h2>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditing(fb)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#524E73] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingFeedback(fb)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#D9483B] hover:bg-[#FFF1EE]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-[#312E59] whitespace-pre-line">
                      {fb.message}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <DeleteFeedbackModal
        feedback={deletingFeedback}
        ideaTitle={
          deletingFeedback ? sharedIdeaMap.get(deletingFeedback.idea_id)?.title : undefined
        }
        onCancel={() => setDeletingFeedback(null)}
        onConfirm={(id) => {
          deleteMentorFeedback(id);
          if (editingId === id) {
            cancelEditing();
          }
          setDeletingFeedback(null);
        }}
      />
    </div>
  );
}
