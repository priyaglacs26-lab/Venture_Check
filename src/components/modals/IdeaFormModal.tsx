import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  FIELD_LIMITS,
  IdeaFieldKey,
  validateIdea,
} from '../../services/validation';

export function IdeaFormModal() {
  const {
    session,
    store,
    isCreateModalOpen,
    editingIdea,
    closeCreateIdeaModal,
    closeEditIdeaModal,
    createIdea,
    updateIdea,
  } = useVenture();

  const isOpen = isCreateModalOpen || editingIdea !== null;
  const isEditing = editingIdea !== null;

  const [title, setTitle] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [sharedWithMentor, setSharedWithMentor] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<IdeaFieldKey, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    submittingRef.current = false;
    setIsSubmitting(false);

    if (editingIdea) {
      setTitle(editingIdea.title);
      setTargetAudience(editingIdea.targetAudience);
      setProblemStatement(editingIdea.problemStatement);
      setProposedSolution(
        editingIdea.proposedSolution || editingIdea.valueProposition || '',
      );
      setSharedWithMentor(editingIdea.sharedWithMentor);
      setErrors({});
    } else if (isCreateModalOpen) {
      setTitle('');
      setTargetAudience('');
      setProblemStatement('');
      setProposedSolution('');
      setSharedWithMentor(false);
      setErrors({});
    }
  }, [editingIdea, isCreateModalOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isEditing) {
          closeEditIdeaModal();
        } else {
          closeCreateIdeaModal();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isEditing, closeCreateIdeaModal, closeEditIdeaModal]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isEditing) {
      closeEditIdeaModal();
    } else {
      closeCreateIdeaModal();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const rawPayload = {
      title,
      targetAudience,
      problemStatement,
      proposedSolution,
      sharedWithMentor,
    };

    const validation = validateIdea(rawPayload, {
      session,
      existingIdeas: store.ideas,
      editingIdeaId: isEditing && editingIdea ? editingIdea.id : undefined,
    });

    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    const actionResult =
      isEditing && editingIdea
        ? updateIdea(editingIdea.id, validation.data)
        : createIdea(validation.data);

    if (!actionResult.ok) {
      setErrors(
        actionResult.errors ?? {
          form: actionResult.error,
        },
      );
      submittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    submittingRef.current = false;
    setIsSubmitting(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="idea-form-title"
    >
      <div
        className="fixed inset-0 bg-[#1E1B4B]/40 backdrop-blur-[1px]"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-[#E6E4F0] bg-white shadow-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-[#ECEAF4] px-6 py-4">
          <h2
            id="idea-form-title"
            className="font-display text-lg font-bold text-[#1E1B4B]"
          >
            {isEditing ? 'Edit Startup Idea' : 'Create New Startup Idea'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="overflow-y-auto space-y-4 px-6 py-5">
          {errors.form && (
            <div
              role="alert"
              className="rounded-xl border border-[#FECACA] bg-[#FFF1EE] px-3.5 py-2.5 text-sm text-[#B91C1C]"
            >
              {errors.form}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="idea-title"
                className="block text-sm font-medium text-[#1E1B4B]"
              >
                Idea Title <span className="text-[#E15B4C]">*</span>
              </label>
              <span className="text-[11px] text-[#8480A3] tabular-nums">
                {title.trim().length}/{FIELD_LIMITS.IDEA_TITLE_MAX}
              </span>
            </div>
            <input
              id="idea-title"
              type="text"
              maxLength={FIELD_LIMITS.IDEA_TITLE_MAX + 15}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title || errors.form) {
                  setErrors((prev) => ({ ...prev, title: undefined, form: undefined }));
                }
              }}
              placeholder="e.g., SmartWear, CampusConnect, SkillBridge"
              required
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'modal-idea-title-error' : undefined}
              className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                errors.title
                  ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                  : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
              }`}
            />
            {errors.title && (
              <p id="modal-idea-title-error" className="mt-1 text-xs font-medium text-[#D9483B]">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="idea-audience"
                className="block text-sm font-medium text-[#1E1B4B]"
              >
                Target Audience <span className="text-[#E15B4C]">*</span>
              </label>
              <span className="text-[11px] text-[#8480A3] tabular-nums">
                {targetAudience.trim().length}/{FIELD_LIMITS.TARGET_AUDIENCE_MAX}
              </span>
            </div>
            <input
              id="idea-audience"
              type="text"
              maxLength={FIELD_LIMITS.TARGET_AUDIENCE_MAX + 20}
              value={targetAudience}
              onChange={(e) => {
                setTargetAudience(e.target.value);
                if (errors.targetAudience || errors.form) {
                  setErrors((prev) => ({
                    ...prev,
                    targetAudience: undefined,
                    form: undefined,
                  }));
                }
              }}
              placeholder="e.g., College students, small business owners, working professionals"
              required
              aria-invalid={Boolean(errors.targetAudience)}
              aria-describedby={errors.targetAudience ? 'modal-idea-audience-error' : undefined}
              className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                errors.targetAudience
                  ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                  : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
              }`}
            />
            {errors.targetAudience && (
              <p id="modal-idea-audience-error" className="mt-1 text-xs font-medium text-[#D9483B]">
                {errors.targetAudience}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="idea-problem"
                className="block text-sm font-medium text-[#1E1B4B]"
              >
                Problem Statement <span className="text-[#E15B4C]">*</span>
              </label>
              <span className="text-[11px] text-[#8480A3] tabular-nums">
                {problemStatement.trim().length}/{FIELD_LIMITS.PROBLEM_STATEMENT_MAX}
              </span>
            </div>
            <textarea
              id="idea-problem"
              rows={3}
              maxLength={FIELD_LIMITS.PROBLEM_STATEMENT_MAX + 50}
              value={problemStatement}
              onChange={(e) => {
                setProblemStatement(e.target.value);
                if (errors.problemStatement || errors.form) {
                  setErrors((prev) => ({
                    ...prev,
                    problemStatement: undefined,
                    form: undefined,
                  }));
                }
              }}
              placeholder="Describe the specific pain point your target users experience today."
              required
              aria-invalid={Boolean(errors.problemStatement)}
              aria-describedby={errors.problemStatement ? 'modal-idea-problem-error' : undefined}
              className={`mt-1.5 w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                errors.problemStatement
                  ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                  : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
              }`}
            />
            {errors.problemStatement && (
              <p id="modal-idea-problem-error" className="mt-1 text-xs font-medium text-[#D9483B]">
                {errors.problemStatement}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="idea-proposed-solution"
                className="block text-sm font-medium text-[#1E1B4B]"
              >
                Proposed Solution <span className="text-[#E15B4C]">*</span>
              </label>
              <span className="text-[11px] text-[#8480A3] tabular-nums">
                {proposedSolution.trim().length}/{FIELD_LIMITS.PROPOSED_SOLUTION_MAX}
              </span>
            </div>
            <textarea
              id="idea-proposed-solution"
              rows={3}
              maxLength={FIELD_LIMITS.PROPOSED_SOLUTION_MAX + 50}
              value={proposedSolution}
              onChange={(e) => {
                setProposedSolution(e.target.value);
                if (errors.proposedSolution || errors.form) {
                  setErrors((prev) => ({
                    ...prev,
                    proposedSolution: undefined,
                    form: undefined,
                  }));
                }
              }}
              placeholder="Explain how your idea will solve this problem."
              required
              aria-invalid={Boolean(errors.proposedSolution)}
              aria-describedby={errors.proposedSolution ? 'modal-idea-solution-error' : undefined}
              className={`mt-1.5 w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                errors.proposedSolution
                  ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                  : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
              }`}
            />
            {errors.proposedSolution && (
              <p id="modal-idea-solution-error" className="mt-1 text-xs font-medium text-[#D9483B]">
                {errors.proposedSolution}
              </p>
            )}
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-[#ECEAF4] bg-[#F8F7FC] px-3.5 py-3">
            <input
              id="idea-share-mentor"
              type="checkbox"
              checked={sharedWithMentor}
              onChange={(e) => setSharedWithMentor(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#C9C5DF] text-[#4338CA] focus:ring-[#4338CA]"
            />
            <label htmlFor="idea-share-mentor" className="text-sm text-[#312E59]">
              <span className="font-medium text-[#1E1B4B]">Share with Entrepreneurship Mentor</span>
              <span className="block text-xs text-[#6B688A]">
                Allows mentors in your workspace to view this idea and mark it as reviewed.
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#ECEAF4] pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex h-10 items-center rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white transition-all hover:bg-[#3730A3] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
            >
              {isEditing ? 'Save Changes' : 'Create Idea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
