import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';

export function DeleteConfirmModal() {
  const { deletingIdea, closeDeleteConfirmModal, deleteIdea, store } = useVenture();
  const [isDeleting, setIsDeleting] = useState(false);
  const deletingRef = useRef(false);

  useEffect(() => {
    deletingRef.current = false;
    setIsDeleting(false);
  }, [deletingIdea]);

  useEffect(() => {
    if (!deletingIdea) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDeleteConfirmModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [deletingIdea, closeDeleteConfirmModal]);

  if (!deletingIdea) return null;

  const handleConfirmDelete = () => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setIsDeleting(true);
    deleteIdea(deletingIdea.id);
  };

  const linkedAssumptions = store.assumptions.filter(
    (a) => (a.idea_id || a.ideaId) === deletingIdea.id,
  ).length;
  const linkedQuestions = store.interviewQuestions.filter(
    (q) => (q.idea_id || q.ideaId) === deletingIdea.id,
  ).length;
  const linkedExperiments = store.experiments.filter(
    (e) => (e.idea_id || e.ideaId) === deletingIdea.id,
  ).length;
  const linkedFeedbacks = store.feedbacks.filter(
    (f) => f.idea_id === deletingIdea.id,
  ).length;
  const totalLinked =
    linkedAssumptions + linkedQuestions + linkedExperiments + linkedFeedbacks;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div
        className="fixed inset-0 bg-[#1E1B4B]/40 backdrop-blur-[1px]"
        onClick={closeDeleteConfirmModal}
        aria-hidden="true"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EE] text-[#E15B4C]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={closeDeleteConfirmModal}
            aria-label="Close confirmation dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="delete-confirm-title"
          className="mt-4 font-display text-lg font-bold text-[#1E1B4B]"
        >
          Delete Startup Idea?
        </h2>
        <p className="mt-2 text-sm text-[#524E73] leading-relaxed">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-[#1E1B4B]">"{deletingIdea.title}"</span>? This
          action cannot be undone.
        </p>

        <p className="mt-2 text-xs text-[#6B688A] leading-relaxed tabular-nums">
          {totalLinked > 0
            ? `Deleting this idea will also permanently remove ${linkedAssumptions} assumption(s), ${linkedQuestions} interview question(s), ${linkedExperiments} experiment(s), and ${linkedFeedbacks} mentor feedback record(s).`
            : 'Any associated assumptions, interview questions, experiments, and mentor feedback linked to this idea will also be removed.'}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={closeDeleteConfirmModal}
            className="inline-flex h-10 items-center rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleConfirmDelete}
            className="inline-flex h-10 items-center rounded-xl bg-[#D9483B] px-4 text-sm font-semibold text-white hover:bg-[#B9382C] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap"
          >
            Delete Idea
          </button>
        </div>
      </div>
    </div>
  );
}
