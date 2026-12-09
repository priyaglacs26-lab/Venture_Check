import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Lightbulb,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  Clock,
  Inbox,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  FIELD_LIMITS,
  IdeaFieldKey,
  validateIdea,
} from '../../services/validation';
import { IllustrationImage } from '../common/IllustrationImage';
import {
  useIdeaGuidanceContext,
  WhatsNextSection,
} from '../guidance/IdeaGuidanceWidgets';

const IDEA_CANVAS_HERO_SRC =
  '/src/assets/images/idea_canvas_brainstorming_1796801604169.jpg';
const EMPTY_WORKSPACE_SRC =
  '/src/assets/images/empty_ideas_workspace_1796801415765.jpg';

export function IdeaCanvasPage() {
  const {
    session,
    store,
    selectedIdeaId,
    founderIdeas,
    mentorSharedIdeas,
    isCanvasFormOpen,
    canvasEditingIdea,
    openCreateIdeaOnCanvas,
    openEditIdeaOnCanvas,
    closeCanvasForm,
    createIdea,
    updateIdea,
    openViewIdeaModal,
    openDeleteConfirmModal,
    toggleIdeaReviewStatus,
    navigateTo,
    selectIdea,
  } = useVenture();

  const isMentor = session?.role === 'entrepreneurship_mentor';
  const sourceIdeas = isMentor ? mentorSharedIdeas : founderIdeas;

  const activeCanvasIdea = useMemo(() => {
    if (isMentor || founderIdeas.length === 0) return null;
    if (selectedIdeaId) {
      const matched = founderIdeas.find((idea) => idea.id === selectedIdeaId);
      if (matched) return matched;
    }
    return founderIdeas[0];
  }, [isMentor, founderIdeas, selectedIdeaId]);

  const canvasGuidanceContext = useIdeaGuidanceContext(activeCanvasIdea);

  const [title, setTitle] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [sharedWithMentor, setSharedWithMentor] = useState(false);

  const [errors, setErrors] = useState<Partial<Record<IdeaFieldKey, string>>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);
  const formSectionRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Sync form fields when opening create or edit mode
  useEffect(() => {
    submittingRef.current = false;
    setIsSubmitting(false);
    setErrors({});

    if (canvasEditingIdea) {
      setTitle(canvasEditingIdea.title);
      setTargetAudience(canvasEditingIdea.targetAudience);
      setProblemStatement(canvasEditingIdea.problemStatement);
      setProposedSolution(
        canvasEditingIdea.proposedSolution || canvasEditingIdea.valueProposition || '',
      );
      setSharedWithMentor(canvasEditingIdea.sharedWithMentor);
    } else if (isCanvasFormOpen) {
      setTitle('');
      setTargetAudience('');
      setProblemStatement('');
      setProposedSolution('');
      setSharedWithMentor(false);
    }
  }, [isCanvasFormOpen, canvasEditingIdea]);

  // Focus title field and scroll form into view when opened
  useEffect(() => {
    if (isCanvasFormOpen) {
      setSuccessMessage(null);
      const timer = window.setTimeout(() => {
        formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        titleInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [isCanvasFormOpen, canvasEditingIdea]);

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sourceIdeas;
    return sourceIdeas.filter(
      (idea) =>
        idea.title.toLowerCase().includes(q) ||
        idea.targetAudience.toLowerCase().includes(q) ||
        idea.problemStatement.toLowerCase().includes(q) ||
        idea.proposedSolution.toLowerCase().includes(q),
    );
  }, [sourceIdeas, searchQuery]);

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
      editingIdeaId: canvasEditingIdea?.id,
    });
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    if (canvasEditingIdea) {
      const result = updateIdea(canvasEditingIdea.id, validation.data);
      if (!result.ok) {
        setErrors(result.errors ?? { form: result.error });
        submittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      selectIdea(canvasEditingIdea.id);
      setSuccessMessage(`Updated "${validation.data.title}" in your Idea Canvas.`);
    } else {
      const result = createIdea(validation.data);
      if (!result.ok) {
        setErrors(result.errors ?? { form: result.error });
        submittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      selectIdea(null);
      setSuccessMessage(`Saved "${validation.data.title}" to your Idea Canvas and Dashboard.`);
    }

    submittingRef.current = false;
    setIsSubmitting(false);
  };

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

  return (
    <div className="space-y-8">
      {/* Page Header Section */}
      <section
        aria-labelledby="idea-canvas-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)] sm:px-8 sm:py-7"
      >
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_280px] xl:grid-cols-[1fr_320px]">
          <div className="max-w-2xl">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4338CA] transition-colors hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] rounded-md py-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Dashboard</span>
            </button>

            <h1
              id="idea-canvas-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
            >
              Idea Canvas
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#524E73] sm:text-base">
              Turn your thoughts into structured startup opportunities.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {!isMentor && !isCanvasFormOpen && (
                <button
                  type="button"
                  onClick={openCreateIdeaOnCanvas}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.32)] transition-all duration-150 hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create New Idea</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-4 text-sm font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
              >
                <span>Return to Dashboard</span>
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[260px] sm:max-w-[300px] lg:max-w-none overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
            <IllustrationImage
              src={IDEA_CANVAS_HERO_SRC}
              alt="Founder organizing a structured startup Idea Canvas board"
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<Lightbulb className="h-12 w-12 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>
      </section>

      {/* Success Banner */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-5 py-3.5 text-sm text-[#166534]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#16A34A]" aria-hidden="true" />
            <span className="font-medium">{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label="Dismiss notification"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#15803D] hover:bg-[#DCFCE7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Create / Edit Idea Canvas Form */}
      {!isMentor && isCanvasFormOpen && (
        <section
          ref={formSectionRef}
          aria-labelledby="canvas-form-heading"
          className="rounded-2xl border border-[#D8D4EC] bg-white p-6 shadow-[0_6px_24px_-6px_rgba(30,27,75,0.08)] sm:p-8"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#ECEAF4] pb-4">
            <div>
              <h2
                id="canvas-form-heading"
                className="font-display text-xl font-bold text-[#1E1B4B]"
              >
                {canvasEditingIdea ? 'Edit Startup Idea' : 'Create New Idea'}
              </h2>
              <p className="mt-1 text-sm text-[#6B688A]">
                Define the four foundational pillars of your startup opportunity.
              </p>
            </div>
            <button
              type="button"
              onClick={closeCanvasForm}
              aria-label="Close form"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {errors.form && (
              <div
                role="alert"
                className="rounded-xl border border-[#FECACA] bg-[#FFF1EE] px-4 py-3 text-sm text-[#B91C1C]"
              >
                {errors.form}
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* A. Idea Title */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="canvas-idea-title"
                    className="block text-sm font-semibold text-[#1E1B4B]"
                  >
                    Idea Title <span className="text-[#E15B4C]">*</span>
                  </label>
                  <span className="text-[11px] text-[#8480A3] tabular-nums">
                    {title.trim().length}/{FIELD_LIMITS.IDEA_TITLE_MAX}
                  </span>
                </div>
                <input
                  ref={titleInputRef}
                  id="canvas-idea-title"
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
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'canvas-title-error' : undefined}
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                    errors.title
                      ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                      : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                  }`}
                />
                {errors.title && (
                  <p id="canvas-title-error" className="mt-1.5 text-xs font-medium text-[#D9483B]">
                    {errors.title}
                  </p>
                )}
              </div>

              {/* B. Target Audience */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="canvas-target-audience"
                    className="block text-sm font-semibold text-[#1E1B4B]"
                  >
                    Target Audience <span className="text-[#E15B4C]">*</span>
                  </label>
                  <span className="text-[11px] text-[#8480A3] tabular-nums">
                    {targetAudience.trim().length}/{FIELD_LIMITS.TARGET_AUDIENCE_MAX}
                  </span>
                </div>
                <input
                  id="canvas-target-audience"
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
                  aria-invalid={Boolean(errors.targetAudience)}
                  aria-describedby={
                    errors.targetAudience ? 'canvas-audience-error' : undefined
                  }
                  className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                    errors.targetAudience
                      ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                      : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                  }`}
                />
                {errors.targetAudience && (
                  <p
                    id="canvas-audience-error"
                    className="mt-1.5 text-xs font-medium text-[#D9483B]"
                  >
                    {errors.targetAudience}
                  </p>
                )}
              </div>
            </div>

            {/* C. Problem Statement */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="canvas-problem-statement"
                  className="block text-sm font-semibold text-[#1E1B4B]"
                >
                  Problem Statement <span className="text-[#E15B4C]">*</span>
                </label>
                <span className="text-[11px] text-[#8480A3] tabular-nums">
                  {problemStatement.trim().length}/{FIELD_LIMITS.PROBLEM_STATEMENT_MAX}
                </span>
              </div>
              <textarea
                id="canvas-problem-statement"
                rows={4}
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
                placeholder="Describe the specific problem your target audience experiences, when it happens, and why current options fall short."
                aria-invalid={Boolean(errors.problemStatement)}
                aria-describedby={
                  errors.problemStatement ? 'canvas-problem-error' : undefined
                }
                className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                  errors.problemStatement
                    ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                    : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                }`}
              />
              {errors.problemStatement && (
                <p
                  id="canvas-problem-error"
                  className="mt-1.5 text-xs font-medium text-[#D9483B]"
                >
                  {errors.problemStatement}
                </p>
              )}
            </div>

            {/* D. Proposed Solution */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="canvas-proposed-solution"
                  className="block text-sm font-semibold text-[#1E1B4B]"
                >
                  Proposed Solution <span className="text-[#E15B4C]">*</span>
                </label>
                <span className="text-[11px] text-[#8480A3] tabular-nums">
                  {proposedSolution.trim().length}/{FIELD_LIMITS.PROPOSED_SOLUTION_MAX}
                </span>
              </div>
              <textarea
                id="canvas-proposed-solution"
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
                placeholder="Explain how your idea solves this problem and the core benefit users get."
                aria-invalid={Boolean(errors.proposedSolution)}
                aria-describedby={
                  errors.proposedSolution ? 'canvas-solution-error' : undefined
                }
                className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                  errors.proposedSolution
                    ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                    : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                }`}
              />
              {errors.proposedSolution && (
                <p
                  id="canvas-solution-error"
                  className="mt-1.5 text-xs font-medium text-[#D9483B]"
                >
                  {errors.proposedSolution}
                </p>
              )}
            </div>

            {/* Mentor Sharing Option */}
            <div className="flex items-start gap-3 rounded-xl border border-[#ECEAF4] bg-[#F8F7FC] px-4 py-3">
              <input
                id="canvas-share-mentor"
                type="checkbox"
                checked={sharedWithMentor}
                onChange={(e) => setSharedWithMentor(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#C9C5DF] text-[#4338CA] focus:ring-[#4338CA]"
              />
              <label htmlFor="canvas-share-mentor" className="text-sm text-[#312E59]">
                <span className="font-medium text-[#1E1B4B]">
                  Share with Entrepreneurship Mentor
                </span>
                <span className="block text-xs text-[#6B688A]">
                  Allows mentors in your workspace to review this Idea Canvas entry.
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#ECEAF4] pt-4">
              <button
                type="button"
                onClick={closeCanvasForm}
                className="inline-flex h-10 items-center rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.28)] transition-all hover:bg-[#3730A3] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
              >
                {canvasEditingIdea ? 'Save Changes' : 'Save Idea'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Personalized Next-Step Guidance after saving or selecting an idea */}
      {!isMentor && canvasGuidanceContext && !isCanvasFormOpen && (
        <div className="space-y-3">
          {founderIdeas.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B688A]">
              <span>
                Guidance shown for:{' '}
                <strong className="text-[#1E1B4B]">{activeCanvasIdea?.title}</strong>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {founderIdeas.slice(0, 4).map((ideaItem) => (
                  <button
                    key={ideaItem.id}
                    type="button"
                    onClick={() => selectIdea(ideaItem.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      activeCanvasIdea?.id === ideaItem.id
                        ? 'bg-[#EEF2FF] font-semibold text-[#3730A3]'
                        : 'border border-[#E6E4F0] bg-white text-[#524E73] hover:text-[#1E1B4B]'
                    }`}
                  >
                    {ideaItem.title}
                  </button>
                ))}
              </div>
            </div>
          )}
          <WhatsNextSection context={canvasGuidanceContext} />
        </div>
      )}

      {/* My Startup Ideas Section */}
      <section aria-labelledby="canvas-ideas-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="canvas-ideas-heading"
              className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
            >
              {isMentor ? 'Shared Startup Ideas' : 'My Startup Ideas'}
            </h2>
            <p className="mt-0.5 text-sm text-[#6B688A]">
              {isMentor
                ? 'Inspect structured Idea Canvas entries shared by student founders.'
                : 'Review, refine, or open any saved startup idea to continue validation.'}
            </p>
          </div>

          {!isMentor && !isCanvasFormOpen && sourceIdeas.length > 0 && (
            <button
              type="button"
              onClick={openCreateIdeaOnCanvas}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] transition-all hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="h-4 w-4 text-[#4338CA]" />
              <span>Create New Idea</span>
            </button>
          )}
        </div>

        {sourceIdeas.length > 0 && (
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8480A3]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ideas by title, audience, problem, or solution..."
              aria-label="Search startup ideas"
              className="h-10 w-full rounded-xl border border-[#E6E4F0] bg-white pr-3 pl-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            />
          </div>
        )}

        {sourceIdeas.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)] sm:py-12">
            <div className="mx-auto w-full max-w-[210px] overflow-hidden rounded-xl bg-white">
              <IllustrationImage
                src={EMPTY_WORKSPACE_SRC}
                alt="Empty Idea Canvas workspace illustration"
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
                ? 'No startup ideas shared for review yet'
                : 'Your Idea Canvas is ready for your first concept'}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#524E73] leading-relaxed">
              {isMentor
                ? 'Ideas shared by student founders will appear here for structured review.'
                : 'Define your idea title, target audience, problem statement, and proposed solution to start validating.'}
            </p>
            {!isMentor && !isCanvasFormOpen && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={openCreateIdeaOnCanvas}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create New Idea</span>
                </button>
              </div>
            )}
          </div>
        ) : filteredIdeas.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#1E1B4B]">No matching ideas found.</p>
            <p className="mt-1 text-xs text-[#6B688A]">
              Try clearing your search query to see all saved ideas.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-4 inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredIdeas.map((idea) => {
              const solutionPreview =
                idea.proposedSolution || idea.valueProposition || 'No proposed solution added yet.';

              return (
                <article
                  key={idea.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:border-[#C7D2FE] hover:shadow-[0_8px_20px_-6px_rgba(49,46,129,0.1)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                      <span>Created {formatDate(idea.createdAt)}</span>
                      {isMentor ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#312E59]">
                            Founder: {idea.ownerName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              idea.mentorReviewStatus === 'reviewed'
                                ? 'font-semibold text-[#15803D]'
                                : 'font-semibold text-[#D95B43]'
                            }
                          >
                            {idea.mentorReviewStatus === 'reviewed'
                              ? 'Reviewed'
                              : 'Pending Review'}
                          </span>
                        </>
                      ) : (
                        idea.sharedWithMentor && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#4338CA]">
                              {idea.mentorReviewStatus === 'reviewed'
                                ? 'Mentor Reviewed'
                                : 'Shared with Mentor'}
                            </span>
                          </>
                        )
                      )}
                    </div>

                    <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#1E1B4B]">
                      {idea.title}
                    </h3>

                    <div className="mt-3">
                      <p className="text-xs font-medium text-[#6B688A]">Target Audience</p>
                      <p className="mt-0.5 text-sm text-[#312E59] line-clamp-1">
                        {idea.targetAudience}
                      </p>
                    </div>

                    <div className="mt-3">
                      <p className="text-xs font-medium text-[#6B688A]">Problem Statement</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#524E73] line-clamp-2">
                        {idea.problemStatement}
                      </p>
                    </div>

                    <div className="mt-3">
                      <p className="text-xs font-medium text-[#6B688A]">Proposed Solution</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#524E73] line-clamp-2">
                        {solutionPreview}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[#F1EFF8] pt-4">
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
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openViewIdeaModal(idea.id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-all hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#4338CA]" />
                        <span>View Details</span>
                      </button>

                      {isMentor ? (
                        <button
                          type="button"
                          onClick={() => toggleIdeaReviewStatus(idea.id)}
                          className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-all active:scale-[0.98] whitespace-nowrap shrink-0 ${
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
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditIdeaOnCanvas(idea)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#524E73] transition-colors hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteConfirmModal(idea)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#D9483B] transition-colors hover:bg-[#FFF1EE] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
