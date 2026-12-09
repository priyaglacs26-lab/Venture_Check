import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardList,
  Lightbulb,
  MessageSquareText,
  Pencil,
  Percent,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { sortInterviewQuestions } from '../../services/storage';
import {
  FIELD_LIMITS,
  findDuplicateInterviewQuestion,
  InterviewFieldKey,
  validateInterview,
} from '../../services/validation';
import {
  InterviewQuestion,
  InterviewQuestionCategory,
  InterviewQuestionStatus,
} from '../../types/venture';
import { IllustrationImage } from '../common/IllustrationImage';
import { DeleteInterviewQuestionModal } from '../modals/DeleteInterviewQuestionModal';
import { SmartInterviewSuggestionsPanel } from '../guidance/SmartModuleSuggestions';
import { SmartInterviewQuestionSuggestion } from '../../services/guidance';

const INTERVIEW_HERO_SRC =
  '/src/assets/images/interview_plan_discovery_1796802147209.jpg';
const INTERVIEW_ICON_SRC =
  '/src/assets/images/action_customer_interviews_1796801415209.jpg';

const QUESTION_CATEGORIES: InterviewQuestionCategory[] = [
  'Problem Understanding',
  'Current Behaviour',
  'Existing Alternatives',
  'Customer Needs',
  'Solution Feedback',
];

type CategoryFilter = 'all' | InterviewQuestionCategory;
type StatusFilter = 'all' | InterviewQuestionStatus;

export function InterviewPlanPage() {
  const {
    session,
    store,
    selectedIdeaId,
    founderIdeas,
    mentorSharedIdeas,
    selectIdea,
    navigateTo,
    openCreateIdeaOnCanvas,
    openEditIdeaOnCanvas,
    createInterviewQuestion,
    updateInterviewQuestion,
    toggleInterviewQuestionStatus,
    reorderInterviewQuestion,
    deleteInterviewQuestion,
  } = useVenture();

  const isMentor = session?.role === 'entrepreneurship_mentor';
  const availableIdeas = isMentor ? mentorSharedIdeas : founderIdeas;

  const activeIdea = useMemo(() => {
    if (availableIdeas.length === 0) return null;
    if (selectedIdeaId) {
      const matched = availableIdeas.find((idea) => idea.id === selectedIdeaId);
      if (matched) return matched;
    }
    return availableIdeas[0];
  }, [availableIdeas, selectedIdeaId]);

  const activeIdeaId = activeIdea?.id ?? '';

  useEffect(() => {
    if (activeIdea && selectedIdeaId !== activeIdea.id) {
      selectIdea(activeIdea.id);
    }
  }, [activeIdea, selectedIdeaId, selectIdea]);

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<InterviewQuestion | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [category, setCategory] = useState<InterviewQuestionCategory>('Problem Understanding');
  const [sequenceInput, setSequenceInput] = useState('1');
  const [formErrors, setFormErrors] = useState<Partial<Record<InterviewFieldKey, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // Filter, search, feedback, delete modal
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [deletingQuestion, setDeletingQuestion] = useState<InterviewQuestion | null>(null);

  const formSectionRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Questions linked strictly to the selected idea, ordered by sequence
  const ideaQuestions = useMemo(() => {
    if (!activeIdeaId) return [];
    const linked = store.interviewQuestions.filter(
      (q) => (q.idea_id || q.ideaId) === activeIdeaId,
    );
    return sortInterviewQuestions(linked);
  }, [store.interviewQuestions, activeIdeaId]);

  const ideaAssumptions = useMemo(() => {
    if (!activeIdeaId) return [];
    return store.assumptions.filter((a) => (a.idea_id || a.ideaId) === activeIdeaId);
  }, [store.assumptions, activeIdeaId]);

  // Interview progress metrics for the selected idea
  const progressStats = useMemo(() => {
    const total = ideaQuestions.length;
    const asked = ideaQuestions.filter((q) => q.status === 'Asked').length;
    const notAsked = total - asked;
    const percentage =
      total === 0 ? 0 : Number(((asked / total) * 100).toFixed(1));
    return {
      total,
      asked,
      notAsked,
      percentage,
    };
  }, [ideaQuestions]);

  // Combined search + category + status filtering
  const filteredQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ideaQuestions.filter((q) => {
      if (categoryFilter !== 'all' && q.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'all' && q.status !== statusFilter) {
        return false;
      }
      if (query) {
        return (
          q.question.toLowerCase().includes(query) ||
          q.category.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [ideaQuestions, categoryFilter, statusFilter, searchQuery]);

  // Compute next default sequence number for new questions
  const nextSuggestedSequence = useMemo(() => {
    if (ideaQuestions.length === 0) return 1;
    const maxSeq = ideaQuestions.reduce((max, item) => Math.max(max, item.sequence), 0);
    return maxSeq + 1;
  }, [ideaQuestions]);

  const duplicateQuestionMatch = useMemo(() => {
    if (!isFormOpen || !activeIdeaId) return null;
    return findDuplicateInterviewQuestion(
      activeIdeaId,
      questionText,
      ideaQuestions,
      editingQuestion?.id,
    );
  }, [isFormOpen, activeIdeaId, questionText, ideaQuestions, editingQuestion?.id]);

  // Reset form & filters when switching ideas
  useEffect(() => {
    setIsFormOpen(false);
    setEditingQuestion(null);
    setFormErrors({});
    setWarningMessage(null);
    setSearchQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
    submittingRef.current = false;
    setIsSubmitting(false);
  }, [activeIdeaId]);

  useEffect(() => {
    if (isFormOpen) {
      const timer = window.setTimeout(() => {
        formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        textareaRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [isFormOpen, editingQuestion]);

  const openAddForm = () => {
    setEditingQuestion(null);
    setQuestionText('');
    setCategory('Problem Understanding');
    setSequenceInput(String(nextSuggestedSequence));
    setFormErrors({});
    setSuccessMessage(null);
    setWarningMessage(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    setIsFormOpen(true);
  };

  const openEditForm = (question: InterviewQuestion) => {
    setEditingQuestion(question);
    setQuestionText(question.question);
    setCategory(question.category);
    setSequenceInput(String(question.sequence));
    setFormErrors({});
    setSuccessMessage(null);
    setWarningMessage(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    setIsFormOpen(true);
  };

  const openDraftFromSuggestion = (suggestion: SmartInterviewQuestionSuggestion) => {
    setEditingQuestion(null);
    setQuestionText(suggestion.question);
    setCategory(suggestion.category);
    setSequenceInput(String(nextSuggestedSequence));
    setFormErrors({});
    setSuccessMessage(null);
    setWarningMessage(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingQuestion(null);
    setFormErrors({});
    submittingRef.current = false;
    setIsSubmitting(false);
  };

  const handleIdeaChange = (nextId: string) => {
    selectIdea(nextId);
    setSuccessMessage(null);
    setWarningMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const validation = validateInterview(
      {
        ideaId: activeIdeaId,
        question: questionText,
        category,
        sequence: sequenceInput,
      },
      {
        session,
        ideas: store.ideas,
        existingQuestions: store.interviewQuestions,
        editingQuestionId: editingQuestion?.id,
      },
    );

    if (!validation.ok) {
      setFormErrors(validation.errors);
      return;
    }

    if (!activeIdea) return;

    submittingRef.current = true;
    setIsSubmitting(true);

    const result = editingQuestion
      ? updateInterviewQuestion(editingQuestion.id, {
          question: validation.data.question,
          category: validation.data.category,
          sequence: validation.data.sequence,
        })
      : createInterviewQuestion(validation.data);

    if (!result.ok) {
      setFormErrors(result.errors ?? { form: result.error });
      submittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (editingQuestion) {
      setSuccessMessage(
        `Updated interview question #${validation.data.sequence} for "${activeIdea.title}".`,
      );
    } else {
      setSuccessMessage(
        `Saved interview question #${validation.data.sequence} (${validation.data.category}) to "${activeIdea.title}".`,
      );
    }
    setWarningMessage(validation.warning || result.warning || null);

    setIsFormOpen(false);
    setEditingQuestion(null);
    setQuestionText('');
    setFormErrors({});
    submittingRef.current = false;
    setIsSubmitting(false);
  };

  const handleConfirmDelete = (questionId: string) => {
    deleteInterviewQuestion(questionId);
    if (editingQuestion?.id === questionId) {
      closeForm();
    }
    setDeletingQuestion(null);
    setSuccessMessage('Interview question deleted.');
  };

  const indexInIdeaOrder = useMemo(() => {
    const map = new Map<string, number>();
    ideaQuestions.forEach((q, idx) => map.set(q.id, idx));
    return map;
  }, [ideaQuestions]);

  const progressCards = [
    {
      label: 'Total Questions',
      value: String(progressStats.total),
      helper: activeIdea ? 'Prepared for selected idea' : 'Select an idea to track',
      icon: ClipboardList,
      iconBoxClass: 'bg-[#EEF2FF] text-[#4338CA]',
    },
    {
      label: 'Questions Asked',
      value: String(progressStats.asked),
      helper: 'Marked asked manually',
      icon: CheckCircle2,
      iconBoxClass: 'bg-[#F0FDF4] text-[#15803D]',
    },
    {
      label: 'Questions Not Asked',
      value: String(progressStats.notAsked),
      helper: 'Ready for upcoming interviews',
      icon: Circle,
      iconBoxClass: 'bg-[#FFF1EE] text-[#E15B4C]',
    },
    {
      label: 'Interview Progress',
      value: `${progressStats.percentage}%`,
      helper: `${progressStats.asked} of ${progressStats.total} asked`,
      icon: Percent,
      iconBoxClass: 'bg-[#EEF2FF] text-[#4338CA]',
      showBar: true,
    },
  ];

  const statusTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: progressStats.total },
    { id: 'Not Asked', label: 'Not Asked', count: progressStats.notAsked },
    { id: 'Asked', label: 'Asked', count: progressStats.asked },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header Section */}
      <section
        aria-labelledby="interview-plan-heading"
        className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)] sm:px-8 sm:py-7"
      >
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_280px] xl:grid-cols-[1fr_320px]">
          <div className="max-w-2xl">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="inline-flex items-center gap-1.5 rounded-md py-1 text-xs font-semibold text-[#4338CA] transition-colors hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Dashboard</span>
            </button>

            <h1
              id="interview-plan-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
            >
              Interview Plan
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#524E73] sm:text-base">
              Ask better questions, understand your customers, and discover what really matters.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {availableIdeas.length > 0 && (
                <div className="relative min-w-[220px] flex-1 sm:max-w-xs sm:flex-initial">
                  <label htmlFor="interview-idea-select" className="sr-only">
                    Select Startup Idea
                  </label>
                  <select
                    id="interview-idea-select"
                    value={activeIdeaId}
                    onChange={(e) => handleIdeaChange(e.target.value)}
                    className="h-11 w-full appearance-none rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] pr-9 pl-3.5 text-sm font-semibold text-[#1E1B4B] transition-colors hover:border-[#C7D2FE] focus:border-[#4338CA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                  >
                    {availableIdeas.map((idea) => (
                      <option key={idea.id} value={idea.id}>
                        {idea.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6B688A]"
                    aria-hidden="true"
                  />
                </div>
              )}

              {!isMentor && activeIdea && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.32)] transition-all duration-150 hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Interview Question</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-4 text-sm font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
              >
                <span>Return to Dashboard</span>
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[260px] overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC] sm:max-w-[300px] lg:max-w-none">
            <IllustrationImage
              src={INTERVIEW_HERO_SRC}
              alt="Student founder conducting customer discovery interview conversation"
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<MessageSquareText className="h-12 w-12 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>
      </section>

      {/* Interview Progress Overview Cards */}
      <section aria-label="Interview preparation progress overview">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {progressCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:border-[#D4D0EA]"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-[#524E73]">{card.label}</p>
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconBoxClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 font-mono text-3xl font-semibold tracking-tight text-[#1E1B4B] tabular-nums">
                  {card.value}
                </p>
                {card.showBar ? (
                  <div className="mt-2.5 space-y-1.5">
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2FF]"
                      role="progressbar"
                      aria-valuenow={progressStats.percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Interview progress percentage"
                    >
                      <div
                        className="h-full rounded-full bg-[#4338CA] transition-all duration-200"
                        style={{ width: `${progressStats.percentage}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#6B688A] tabular-nums">{card.helper}</p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-[#6B688A]">{card.helper}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Success & Duplicate Warning Banners */}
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

      {warningMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-5 py-3.5 text-sm text-[#92400E]"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-[#D97706]" aria-hidden="true" />
            <span className="font-medium">{warningMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setWarningMessage(null)}
            aria-label="Dismiss warning"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B45309] hover:bg-[#FEF3C7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* No Startup Ideas Empty State */}
      {availableIdeas.length === 0 ? (
        <section className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-12 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
          <div className="mx-auto h-20 w-20 overflow-hidden rounded-2xl border border-[#ECEAF4] bg-white p-2">
            <IllustrationImage
              src={INTERVIEW_ICON_SRC}
              alt="Customer interview research notebook illustration"
              className="h-full w-full rounded-xl object-contain"
              fallbackIcon={<Lightbulb className="h-8 w-8 text-[#4338CA]" />}
              fallbackBgClassName="h-full w-full rounded-xl bg-[#EEF2FF]"
            />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-[#1E1B4B]">
            {isMentor
              ? 'No shared startup ideas available yet'
              : 'Create a startup idea first'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#524E73]">
            {isMentor
              ? 'Interview questions will appear here once student founders share a startup idea for review.'
              : 'You need to create a startup idea before preparing interview questions.'}
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() =>
                isMentor ? navigateTo('idea-canvas') : openCreateIdeaOnCanvas()
              }
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>{isMentor ? 'Go to Idea Canvas' : 'Create Idea in Idea Canvas'}</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Selected Startup Idea Context Card */}
          {activeIdea && (
            <section
              aria-labelledby="interview-idea-context-heading"
              className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)]"
            >
              <div className="flex flex-col gap-3 border-b border-[#ECEAF4] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-[#6B688A]">Selected Startup Idea</p>
                  <h2
                    id="interview-idea-context-heading"
                    className="mt-0.5 font-display text-lg font-bold text-[#1E1B4B]"
                  >
                    {activeIdea.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('idea-canvas', activeIdea.id)}
                  className="inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-colors hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] self-start sm:self-auto whitespace-nowrap"
                >
                  View in Idea Canvas
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold text-[#6B688A]">Target Audience</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#1E1B4B]">
                    {activeIdea.targetAudience}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#6B688A]">Problem Statement</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#524E73]">
                    {activeIdea.problemStatement}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#6B688A]">Proposed Solution</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#524E73]">
                    {activeIdea.proposedSolution ||
                      activeIdea.valueProposition ||
                      'No proposed solution added yet.'}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Add / Edit Interview Question Form */}
          {!isMentor && isFormOpen && activeIdea && (
            <section
              ref={formSectionRef}
              aria-labelledby="question-form-heading"
              className="rounded-2xl border border-[#D8D4EC] bg-white p-6 shadow-[0_6px_24px_-6px_rgba(30,27,75,0.08)] sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#ECEAF4] pb-4">
                <div>
                  <h2
                    id="question-form-heading"
                    className="font-display text-xl font-bold text-[#1E1B4B]"
                  >
                    {editingQuestion ? 'Edit Interview Question' : 'Add Interview Question'}
                  </h2>
                  <p className="mt-1 text-sm text-[#6B688A]">
                    Prepare a discovery prompt for{' '}
                    <span className="font-semibold text-[#1E1B4B]">{activeIdea.title}</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  aria-label="Close question form"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                {(formErrors.ideaId || formErrors.form) && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
                  >
                    {formErrors.ideaId || formErrors.form}
                  </div>
                )}

                {/* A. Interview Question */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="interview-question-text"
                      className="block text-sm font-semibold text-[#1E1B4B]"
                    >
                      Interview Question <span className="text-[#E15B4C]">*</span>
                    </label>
                    <span className="text-xs text-[#6B688A] tabular-nums">
                      {questionText.trim().length}/{FIELD_LIMITS.INTERVIEW_QUESTION_MAX}
                    </span>
                  </div>
                  <textarea
                    ref={textareaRef}
                    id="interview-question-text"
                    rows={3}
                    value={questionText}
                    onChange={(e) => {
                      setQuestionText(e.target.value);
                      if (formErrors.question || formErrors.form) {
                        setFormErrors((prev) => ({
                          ...prev,
                          question: undefined,
                          form: undefined,
                        }));
                      }
                    }}
                    placeholder="Example: How do you currently deal with this problem? What is the most difficult part of this experience?"
                    aria-invalid={Boolean(formErrors.question)}
                    aria-describedby={
                      formErrors.question ? 'interview-question-error' : undefined
                    }
                    className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                      formErrors.question
                        ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                        : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                    }`}
                  />
                  {formErrors.question && (
                    <p
                      id="interview-question-error"
                      className="mt-1.5 text-xs font-medium text-[#D9483B]"
                    >
                      {formErrors.question}
                    </p>
                  )}
                  {!formErrors.question && duplicateQuestionMatch && (
                    <div
                      role="alert"
                      className="mt-2 flex items-start gap-2 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-3.5 py-2.5 text-xs text-[#9A3429]"
                    >
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#D9483B]"
                        aria-hidden="true"
                      />
                      <span>
                        A matching interview question already exists under this idea (#
                        {duplicateQuestionMatch.sequence}). Please revise the wording to avoid
                        saving a duplicate question.
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {/* B. Question Category */}
                  <div>
                    <label
                      htmlFor="interview-question-category"
                      className="block text-sm font-semibold text-[#1E1B4B]"
                    >
                      Question Category{' '}
                      <span className="text-xs font-normal text-[#6B688A]">(Optional)</span>
                    </label>
                    <div className="relative mt-1.5">
                      <select
                        id="interview-question-category"
                        value={category}
                        onChange={(e) => {
                          setCategory(e.target.value as InterviewQuestionCategory);
                          if (formErrors.category) {
                            setFormErrors((prev) => ({ ...prev, category: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(formErrors.category)}
                        className={`h-11 w-full appearance-none rounded-xl border bg-white pr-9 pl-3.5 text-sm text-[#1E1B4B] focus:outline-none focus:ring-2 ${
                          formErrors.category
                            ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                            : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                        }`}
                      >
                        {QUESTION_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6B688A]"
                        aria-hidden="true"
                      />
                    </div>
                    {formErrors.category && (
                      <p className="mt-1.5 text-xs font-medium text-[#D9483B]">
                        {formErrors.category}
                      </p>
                    )}
                  </div>

                  {/* C. Interview Sequence */}
                  <div>
                    <label
                      htmlFor="interview-question-sequence"
                      className="block text-sm font-semibold text-[#1E1B4B]"
                    >
                      Interview Sequence <span className="text-[#E15B4C]">*</span>
                    </label>
                    <input
                      id="interview-question-sequence"
                      type="number"
                      min={1}
                      step={1}
                      value={sequenceInput}
                      onChange={(e) => {
                        setSequenceInput(e.target.value);
                        if (formErrors.sequence) {
                          setFormErrors((prev) => ({ ...prev, sequence: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(formErrors.sequence)}
                      aria-describedby={
                        formErrors.sequence
                          ? 'interview-sequence-error'
                          : 'interview-sequence-helper'
                      }
                      className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 font-mono text-sm text-[#1E1B4B] tabular-nums focus:outline-none focus:ring-2 ${
                        formErrors.sequence
                          ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                          : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                      }`}
                    />
                    {formErrors.sequence ? (
                      <p
                        id="interview-sequence-error"
                        className="mt-1.5 text-xs font-medium text-[#D9483B]"
                      >
                        {formErrors.sequence}
                      </p>
                    ) : (
                      <p id="interview-sequence-helper" className="mt-1.5 text-xs text-[#6B688A]">
                        Suggested flow: 1. Current situation, 2. Problem, 3. Existing options, 4.
                        Needs, 5. Solution.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#ECEAF4] pt-4">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="inline-flex h-10 items-center rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-10 items-center rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.28)] transition-all hover:bg-[#3730A3] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                  >
                    {editingQuestion ? 'Save Changes' : 'Save Question'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Questions List, Search & Filters */}
          <section aria-labelledby="interview-questions-list-heading" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="interview-questions-list-heading"
                  className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
                >
                  Interview Questions
                </h2>
                <p className="mt-0.5 text-sm text-[#6B688A]">
                  Organised in interview sequence for{' '}
                  <span className="font-medium text-[#1E1B4B]">{activeIdea?.title}</span>. Marking a
                  question as Asked tracks preparation only and does not prove customer responses or
                  market demand.
                </p>
              </div>

              {!isMentor && !isFormOpen && ideaQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] transition-all hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] self-start sm:self-auto whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 text-[#4338CA]" />
                  <span>Add Interview Question</span>
                </button>
              )}
            </div>

            {/* Search + Category + Status Filters */}
            {ideaQuestions.length > 0 && (
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Status Filter */}
                  <div
                    role="group"
                    aria-label="Filter questions by interview status"
                    className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E6E4F0] bg-white p-1"
                  >
                    {statusTabs.map((tab) => {
                      const isActive = statusFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setStatusFilter(tab.id)}
                          aria-pressed={isActive}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'bg-[#EEF2FF] text-[#3730A3]'
                              : 'text-[#524E73] hover:bg-[#F6F5FB] hover:text-[#1E1B4B]'
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span className="font-mono text-[11px] opacity-80 tabular-nums">
                            ({tab.count})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Category Filter */}
                  <div className="relative min-w-[190px]">
                    <label htmlFor="interview-category-filter" className="sr-only">
                      Filter by category
                    </label>
                    <select
                      id="interview-category-filter"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
                      className="h-11 w-full appearance-none rounded-xl border border-[#E6E4F0] bg-white pr-9 pl-3.5 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                    >
                      <option value="all">All Categories</option>
                      {QUESTION_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6B688A]"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Search Field */}
                <div className="relative w-full lg:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8480A3]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search interview questions..."
                    aria-label="Search interview questions"
                    className="h-11 w-full rounded-xl border border-[#E6E4F0] bg-white pr-3 pl-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                  />
                </div>
              </div>
            )}

            {/* Question List Empty / Filtered / Populated */}
            {ideaQuestions.length === 0 ? (
              <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)] sm:py-12">
                <div className="mx-auto h-16 w-16 overflow-hidden rounded-2xl border border-[#ECEAF4] bg-white p-1.5">
                  <IllustrationImage
                    src={INTERVIEW_ICON_SRC}
                    alt="Customer discovery question preparation illustration"
                    className="h-full w-full rounded-xl object-contain"
                    fallbackIcon={<MessageSquareText className="h-7 w-7 text-[#4338CA]" />}
                    fallbackBgClassName="h-full w-full rounded-xl bg-[#EEF2FF]"
                  />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#1E1B4B]">
                  No interview questions prepared for {activeIdea?.title} yet
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#524E73]">
                  {isMentor
                    ? 'The student founder has not prepared interview questions for this startup idea yet.'
                    : 'Draft open-ended questions across your customer discovery stages so you are ready before talking to potential users.'}
                </p>
                {!isMentor && !isFormOpen && (
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={openAddForm}
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Interview Question</span>
                    </button>
                  </div>
                )}
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center">
                <p className="text-sm font-medium text-[#1E1B4B]">
                  No interview questions match your current filters.
                </p>
                <p className="mt-1 text-xs text-[#6B688A]">
                  Try selecting All Categories, All statuses, or clearing your search keyword.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredQuestions.map((question) => {
                  const isAsked = question.status === 'Asked';
                  const fullIdx = indexInIdeaOrder.get(question.id) ?? 0;
                  const isFirst = fullIdx === 0;
                  const isLast = fullIdx === ideaQuestions.length - 1;

                  return (
                    <article
                      key={question.id}
                      className="rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:border-[#C7D2FE] hover:shadow-[0_8px_20px_-6px_rgba(49,46,129,0.1)]"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                            <span className="font-mono font-semibold text-[#4338CA] tabular-nums">
                              Question #{question.sequence}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#312E59]">
                              {question.category}
                            </span>
                          </div>

                          <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#1E1B4B] whitespace-pre-line sm:text-[15px]">
                            {question.question}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {isMentor ? (
                            <span
                              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap ${
                                isAsked
                                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                  : 'border-[#E6E4F0] bg-[#F8F7FC] text-[#524E73]'
                              }`}
                            >
                              {isAsked ? (
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>{question.status}</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleInterviewQuestionStatus(question.id)}
                              aria-pressed={isAsked}
                              title={
                                isAsked ? 'Mark as Not Asked' : 'Mark as Asked'
                              }
                              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap ${
                                isAsked
                                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                                  : 'border-[#DFDCEB] bg-[#F8F7FC] text-[#312E59] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3]'
                              }`}
                            >
                              {isAsked ? (
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>{question.status}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {!isMentor && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EFF8] pt-3.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isFirst}
                              onClick={() => reorderInterviewQuestion(question.id, 'up')}
                              aria-label={`Move question #${question.sequence} up`}
                              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E6E4F0] bg-white px-2.5 text-xs font-medium text-[#524E73] transition-colors hover:bg-[#F6F5FB] hover:text-[#1E1B4B] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                              <span>Move Up</span>
                            </button>
                            <button
                              type="button"
                              disabled={isLast}
                              onClick={() => reorderInterviewQuestion(question.id, 'down')}
                              aria-label={`Move question #${question.sequence} down`}
                              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E6E4F0] bg-white px-2.5 text-xs font-medium text-[#524E73] transition-colors hover:bg-[#F6F5FB] hover:text-[#1E1B4B] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                              <span>Move Down</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditForm(question)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#524E73] transition-colors hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingQuestion(question)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#D9483B] transition-colors hover:bg-[#FFF1EE] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {!isMentor && activeIdea && (
            <SmartInterviewSuggestionsPanel
              idea={activeIdea}
              assumptions={ideaAssumptions}
              existingQuestions={ideaQuestions}
              onAddSelectedQuestions={(selected: SmartInterviewQuestionSuggestion[]) => {
                let addedCount = 0;
                let duplicateSkipped = 0;
                selected.forEach((item) => {
                  const res = createInterviewQuestion({
                    ideaId: activeIdea.id,
                    question: item.question,
                    category: item.category,
                    sequence: nextSuggestedSequence + addedCount,
                  });
                  if (res.ok) {
                    addedCount += 1;
                  } else {
                    duplicateSkipped += 1;
                  }
                });
                if (addedCount > 0) {
                  setSuccessMessage(
                    `Added ${addedCount} suggested interview ${
                      addedCount === 1 ? 'question' : 'questions'
                    } to "${activeIdea.title}".`,
                  );
                  setWarningMessage(
                    duplicateSkipped > 0
                      ? `${duplicateSkipped} duplicate suggestion was skipped.`
                      : null,
                  );
                } else if (duplicateSkipped > 0) {
                  setWarningMessage(
                    'Selected question already exists in this idea’s interview plan.',
                  );
                }
              }}
              onUseSuggestionDraft={openDraftFromSuggestion}
              onEditIdea={() => openEditIdeaOnCanvas(activeIdea)}
            />
          )}
        </>
      )}

      {/* Delete Interview Question Confirmation Modal */}
      <DeleteInterviewQuestionModal
        question={deletingQuestion}
        ideaTitle={activeIdea?.title}
        onCancel={() => setDeletingQuestion(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
