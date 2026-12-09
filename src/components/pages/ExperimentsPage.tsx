import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  FlaskConical,
  Layers,
  Lightbulb,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  ExperimentFieldKey,
  FIELD_LIMITS,
  validateExperiment,
} from '../../services/validation';
import {
  Experiment,
  ExperimentOutcomeAssessment,
  ExperimentStatus,
} from '../../types/venture';
import { IllustrationImage } from '../common/IllustrationImage';
import { DeleteExperimentModal } from '../modals/DeleteExperimentModal';
import { ViewExperimentModal } from '../modals/ViewExperimentModal';
import { SmartExperimentSuggestionsPanel } from '../guidance/SmartModuleSuggestions';
import { SmartExperimentSuggestion } from '../../services/guidance';

const EXPERIMENTS_HERO_SRC =
  '/src/assets/images/experiments_validation_lab_1796802406510.jpg';
const EXPERIMENT_ICON_SRC =
  '/src/assets/images/action_plan_experiment_1796801416291.jpg';

type StatusFilter = 'all' | ExperimentStatus;

const EXPERIMENT_STATUSES: ExperimentStatus[] = ['Planned', 'In Progress', 'Completed'];

const OUTCOME_ASSESSMENTS: ExperimentOutcomeAssessment[] = [
  'Not Evaluated',
  'Supports Hypothesis',
  'Challenges Hypothesis',
  'Inconclusive',
];

const STATUS_STYLE_MAP: Record<
  ExperimentStatus,
  { surface: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Planned: {
    surface: 'border-[#DFDCEB] bg-[#F8F7FC] text-[#312E59]',
    icon: Clock,
  },
  'In Progress': {
    surface: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    icon: PlayCircle,
  },
  Completed: {
    surface: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
    icon: CheckCircle2,
  },
};

export function ExperimentsPage() {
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
    createExperiment,
    updateExperiment,
    updateExperimentStatus,
    deleteExperiment,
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

  // Assumptions linked to selected idea for optional linking
  const ideaAssumptions = useMemo(() => {
    if (!activeIdeaId) return [];
    return store.assumptions.filter((a) => (a.idea_id || a.ideaId) === activeIdeaId);
  }, [store.assumptions, activeIdeaId]);

  const assumptionMap = useMemo(() => {
    const map = new Map<string, (typeof ideaAssumptions)[number]>();
    for (const item of ideaAssumptions) {
      map.set(item.id, item);
    }
    return map;
  }, [ideaAssumptions]);

  // Experiments strictly for selected idea
  const ideaExperiments = useMemo(() => {
    if (!activeIdeaId) return [];
    return store.experiments
      .filter((e) => (e.idea_id || e.ideaId) === activeIdeaId)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }, [store.experiments, activeIdeaId]);

  // Live overview counts for selected idea
  const overviewStats = useMemo(() => {
    let planned = 0;
    let inProgress = 0;
    let completed = 0;
    for (const exp of ideaExperiments) {
      if (exp.status === 'Planned') planned += 1;
      else if (exp.status === 'In Progress') inProgress += 1;
      else if (exp.status === 'Completed') completed += 1;
    }
    return {
      total: ideaExperiments.length,
      planned,
      inProgress,
      completed,
    };
  }, [ideaExperiments]);

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExperiment, setEditingExperiment] = useState<Experiment | null>(null);
  const [title, setTitle] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [method, setMethod] = useState('');
  const [linkedAssumptionId, setLinkedAssumptionId] = useState('');
  const [resultText, setResultText] = useState('');
  const [learningsText, setLearningsText] = useState('');
  const [outcomeAssessment, setOutcomeAssessment] =
    useState<ExperimentOutcomeAssessment>('Not Evaluated');
  const [editStatus, setEditStatus] = useState<ExperimentStatus>('Planned');

  const [formErrors, setFormErrors] = useState<Partial<Record<ExperimentFieldKey, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // Filter, search, modals, feedback
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [viewingExperimentId, setViewingExperimentId] = useState<string | null>(null);
  const [deletingExperiment, setDeletingExperiment] = useState<Experiment | null>(null);

  const formSectionRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const viewingExperiment = useMemo(() => {
    if (!viewingExperimentId) return null;
    return ideaExperiments.find((e) => e.id === viewingExperimentId) ?? null;
  }, [ideaExperiments, viewingExperimentId]);

  const filteredExperiments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ideaExperiments.filter((exp) => {
      if (statusFilter !== 'all' && exp.status !== statusFilter) {
        return false;
      }
      if (query) {
        return (
          exp.title.toLowerCase().includes(query) ||
          exp.hypothesis.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [ideaExperiments, statusFilter, searchQuery]);

  // Reset form & filters when switching ideas
  useEffect(() => {
    setIsFormOpen(false);
    setEditingExperiment(null);
    setFormErrors({});
    setSearchQuery('');
    setStatusFilter('all');
    setViewingExperimentId(null);
    submittingRef.current = false;
    setIsSubmitting(false);
  }, [activeIdeaId]);

  useEffect(() => {
    if (isFormOpen) {
      const timer = window.setTimeout(() => {
        formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        titleInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [isFormOpen, editingExperiment]);

  const openAddForm = () => {
    setEditingExperiment(null);
    setTitle('');
    setHypothesis('');
    setMethod('');
    setLinkedAssumptionId('');
    setResultText('');
    setLearningsText('');
    setOutcomeAssessment('Not Evaluated');
    setEditStatus('Planned');
    setFormErrors({});
    setSuccessMessage(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    setIsFormOpen(true);
  };

  const openEditForm = (experiment: Experiment) => {
    setEditingExperiment(experiment);
    setTitle(experiment.title);
    setHypothesis(experiment.hypothesis);
    setMethod(experiment.method);
    setLinkedAssumptionId(experiment.assumption_id || '');
    setResultText(experiment.result || '');
    setLearningsText(experiment.learnings || '');
    setOutcomeAssessment(experiment.outcomeAssessment || 'Not Evaluated');
    setEditStatus(experiment.status);
    setFormErrors({});
    setSuccessMessage(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingExperiment(null);
    setFormErrors({});
    submittingRef.current = false;
    setIsSubmitting(false);
  };

  const handleIdeaChange = (nextId: string) => {
    selectIdea(nextId);
    setSuccessMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const validation = validateExperiment(
      {
        ideaId: activeIdeaId,
        title,
        hypothesis,
        method,
        assumption_id: linkedAssumptionId,
        result: resultText,
        learnings: learningsText,
        outcomeAssessment,
        status: editStatus,
      },
      {
        session,
        ideas: store.ideas,
        assumptions: store.assumptions,
      },
    );

    if (!validation.ok) {
      setFormErrors(validation.errors);
      return;
    }

    if (!activeIdea) return;

    submittingRef.current = true;
    setIsSubmitting(true);

    const actionResult = editingExperiment
      ? updateExperiment(editingExperiment.id, {
          title: validation.data.title,
          hypothesis: validation.data.hypothesis,
          method: validation.data.method,
          assumption_id: validation.data.assumption_id,
          result: validation.data.result ?? '',
          learnings: validation.data.learnings ?? '',
          outcomeAssessment: validation.data.outcomeAssessment ?? outcomeAssessment,
          status: validation.data.status ?? editStatus,
        })
      : createExperiment({
          ideaId: validation.data.ideaId,
          title: validation.data.title,
          hypothesis: validation.data.hypothesis,
          method: validation.data.method,
          assumption_id: validation.data.assumption_id,
          result: validation.data.result ?? '',
        });

    if (!actionResult.ok) {
      setFormErrors(actionResult.errors ?? { form: actionResult.error });
      submittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (editingExperiment) {
      setSuccessMessage(
        `Updated experiment "${validation.data.title}" for "${activeIdea.title}".`,
      );
    } else {
      setSuccessMessage(
        `Saved new experiment "${validation.data.title}" (Planned) to "${activeIdea.title}".`,
      );
    }

    setIsFormOpen(false);
    setEditingExperiment(null);
    setTitle('');
    setHypothesis('');
    setMethod('');
    setLinkedAssumptionId('');
    setResultText('');
    setLearningsText('');
    setOutcomeAssessment('Not Evaluated');
    setFormErrors({});
    submittingRef.current = false;
    setIsSubmitting(false);
  };

  const handleStatusChange = (experimentId: string, nextStatus: ExperimentStatus) => {
    updateExperimentStatus(experimentId, nextStatus);
    setSuccessMessage(`Updated experiment status to ${nextStatus}.`);
  };

  const handleConfirmDelete = (experimentId: string) => {
    deleteExperiment(experimentId);
    if (editingExperiment?.id === experimentId) {
      closeForm();
    }
    if (viewingExperimentId === experimentId) {
      setViewingExperimentId(null);
    }
    setDeletingExperiment(null);
    setSuccessMessage('Experiment deleted.');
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

  const overviewCards = [
    {
      label: 'Total Experiments',
      value: overviewStats.total,
      helper: activeIdea ? 'Linked to selected idea' : 'Select an idea to track',
      icon: Layers,
      iconBoxClass: 'bg-[#EEF2FF] text-[#4338CA]',
    },
    {
      label: 'Planned',
      value: overviewStats.planned,
      helper: 'Ready to start testing',
      icon: Clock,
      iconBoxClass: 'bg-[#F8F7FC] text-[#312E59]',
    },
    {
      label: 'In Progress',
      value: overviewStats.inProgress,
      helper: 'Currently being tested',
      icon: PlayCircle,
      iconBoxClass: 'bg-[#FFFBEB] text-[#B45309]',
    },
    {
      label: 'Completed',
      value: overviewStats.completed,
      helper: 'Finished experiments',
      icon: CheckCircle2,
      iconBoxClass: 'bg-[#F0FDF4] text-[#15803D]',
    },
  ];

  const statusFilterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All Statuses', count: overviewStats.total },
    { id: 'Planned', label: 'Planned', count: overviewStats.planned },
    { id: 'In Progress', label: 'In Progress', count: overviewStats.inProgress },
    { id: 'Completed', label: 'Completed', count: overviewStats.completed },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header Section */}
      <section
        aria-labelledby="experiments-heading"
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
              id="experiments-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
            >
              Experiments
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#524E73] sm:text-base">
              Turn your assumptions into small experiments and learn from real-world results.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {availableIdeas.length > 0 && (
                <div className="relative min-w-[220px] flex-1 sm:max-w-xs sm:flex-initial">
                  <label htmlFor="experiments-idea-select" className="sr-only">
                    Select Startup Idea
                  </label>
                  <select
                    id="experiments-idea-select"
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
                  <span>Add Experiment</span>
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
              src={EXPERIMENTS_HERO_SRC}
              alt="Student founder testing a startup experiment with hypothesis checklist and metrics"
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<FlaskConical className="h-12 w-12 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>
      </section>

      {/* Experiment Overview Cards */}
      <section aria-label="Experiment overview summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {overviewCards.map((card) => {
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
                <p className="mt-1.5 text-xs text-[#6B688A]">{card.helper}</p>
              </div>
            );
          })}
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

      {/* No Startup Ideas Empty State */}
      {availableIdeas.length === 0 ? (
        <section className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-12 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
          <div className="mx-auto h-20 w-20 overflow-hidden rounded-2xl border border-[#ECEAF4] bg-white p-2">
            <IllustrationImage
              src={EXPERIMENT_ICON_SRC}
              alt="Startup experiment testing flask illustration"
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
              ? 'Experiments will appear here once student founders share a startup idea for review.'
              : "You haven't created a startup idea yet. Create one before planning experiments."}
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
          {/* Selected Startup Idea Details Card */}
          {activeIdea && (
            <section
              aria-labelledby="experiments-idea-context-heading"
              className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)]"
            >
              <div className="flex flex-col gap-3 border-b border-[#ECEAF4] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-[#6B688A]">Selected Startup Idea</p>
                  <h2
                    id="experiments-idea-context-heading"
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

          {/* Add / Edit Experiment Form */}
          {!isMentor && isFormOpen && activeIdea && (
            <section
              ref={formSectionRef}
              aria-labelledby="experiment-form-heading"
              className="rounded-2xl border border-[#D8D4EC] bg-white p-6 shadow-[0_6px_24px_-6px_rgba(30,27,75,0.08)] sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#ECEAF4] pb-4">
                <div>
                  <h2
                    id="experiment-form-heading"
                    className="font-display text-xl font-bold text-[#1E1B4B]"
                  >
                    {editingExperiment ? 'Edit Experiment & Record Outcome' : 'Add New Experiment'}
                  </h2>
                  <p className="mt-1 text-sm text-[#6B688A]">
                    Linked to{' '}
                    <span className="font-semibold text-[#1E1B4B]">{activeIdea.title}</span>.
                    {!editingExperiment && ' New experiments start with Planned status.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  aria-label="Close experiment form"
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

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {/* A. Experiment Title */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="experiment-title"
                        className="block text-sm font-semibold text-[#1E1B4B]"
                      >
                        Experiment Title <span className="text-[#E15B4C]">*</span>
                      </label>
                      <span className="text-xs text-[#6B688A] tabular-nums">
                        {title.trim().length}/{FIELD_LIMITS.EXPERIMENT_TITLE_MAX}
                      </span>
                    </div>
                    <input
                      ref={titleInputRef}
                      id="experiment-title"
                      type="text"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (formErrors.title || formErrors.form) {
                          setFormErrors((prev) => ({
                            ...prev,
                            title: undefined,
                            form: undefined,
                          }));
                        }
                      }}
                      placeholder="Example: Test student interest in affordable meal subscriptions."
                      aria-invalid={Boolean(formErrors.title)}
                      aria-describedby={formErrors.title ? 'experiment-title-error' : undefined}
                      className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                        formErrors.title
                          ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                          : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                      }`}
                    />
                    {formErrors.title && (
                      <p
                        id="experiment-title-error"
                        className="mt-1.5 text-xs font-medium text-[#D9483B]"
                      >
                        {formErrors.title}
                      </p>
                    )}
                  </div>

                  {/* D. Linked Assumption (Optional) */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="experiment-linked-assumption"
                        className="block text-sm font-semibold text-[#1E1B4B]"
                      >
                        Linked Assumption <span className="text-xs font-normal text-[#6B688A]">(Optional)</span>
                      </label>
                      {ideaAssumptions.length === 0 && (
                        <button
                          type="button"
                          onClick={() => navigateTo('assumptions', activeIdea.id)}
                          className="text-xs font-semibold text-[#4338CA] hover:underline"
                        >
                          Add assumption
                        </button>
                      )}
                    </div>
                    <div className="relative mt-1.5">
                      <select
                        id="experiment-linked-assumption"
                        value={linkedAssumptionId}
                        onChange={(e) => {
                          setLinkedAssumptionId(e.target.value);
                          if (formErrors.assumption_id) {
                            setFormErrors((prev) => ({ ...prev, assumption_id: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(formErrors.assumption_id)}
                        className={`h-11 w-full appearance-none rounded-xl border bg-white pr-9 pl-3.5 text-sm text-[#1E1B4B] focus:outline-none focus:ring-2 ${
                          formErrors.assumption_id
                            ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                            : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                        }`}
                      >
                        <option value="">No linked assumption (Optional)</option>
                        {ideaAssumptions.map((assumption) => {
                          const text = assumption.text || assumption.statement;
                          const short = text.length > 70 ? `${text.slice(0, 67)}...` : text;
                          return (
                            <option key={assumption.id} value={assumption.id}>
                              [{(assumption.risk || assumption.riskLevel).toUpperCase()}] {short}
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6B688A]"
                        aria-hidden="true"
                      />
                    </div>
                    {formErrors.assumption_id && (
                      <p className="mt-1.5 text-xs font-medium text-[#D9483B]">
                        {formErrors.assumption_id}
                      </p>
                    )}
                  </div>
                </div>

                {/* B. Hypothesis */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="experiment-hypothesis"
                      className="block text-sm font-semibold text-[#1E1B4B]"
                    >
                      Hypothesis <span className="text-[#E15B4C]">*</span>
                    </label>
                    <span className="text-xs text-[#6B688A] tabular-nums">
                      {hypothesis.trim().length}/{FIELD_LIMITS.EXPERIMENT_HYPOTHESIS_MAX}
                    </span>
                  </div>
                  <textarea
                    id="experiment-hypothesis"
                    rows={3}
                    value={hypothesis}
                    onChange={(e) => {
                      setHypothesis(e.target.value);
                      if (formErrors.hypothesis) {
                        setFormErrors((prev) => ({ ...prev, hypothesis: undefined }));
                      }
                    }}
                    placeholder="Example: We believe college students will show interest in an affordable weekly meal subscription."
                    aria-invalid={Boolean(formErrors.hypothesis)}
                    aria-describedby={
                      formErrors.hypothesis ? 'experiment-hypothesis-error' : undefined
                    }
                    className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                      formErrors.hypothesis
                        ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                        : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                    }`}
                  />
                  {formErrors.hypothesis && (
                    <p
                      id="experiment-hypothesis-error"
                      className="mt-1.5 text-xs font-medium text-[#D9483B]"
                    >
                      {formErrors.hypothesis}
                    </p>
                  )}
                </div>

                {/* C. Experiment Method */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="experiment-method"
                      className="block text-sm font-semibold text-[#1E1B4B]"
                    >
                      Experiment Method <span className="text-[#E15B4C]">*</span>
                    </label>
                    <span className="text-xs text-[#6B688A] tabular-nums">
                      {method.trim().length}/{FIELD_LIMITS.EXPERIMENT_METHOD_MAX}
                    </span>
                  </div>
                  <textarea
                    id="experiment-method"
                    rows={3}
                    value={method}
                    onChange={(e) => {
                      setMethod(e.target.value);
                      if (formErrors.method) {
                        setFormErrors((prev) => ({ ...prev, method: undefined }));
                      }
                    }}
                    placeholder="Example: Share a short survey with college students and collect their responses."
                    aria-invalid={Boolean(formErrors.method)}
                    aria-describedby={
                      formErrors.method ? 'experiment-method-error' : undefined
                    }
                    className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                      formErrors.method
                        ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                        : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                    }`}
                  />
                  {formErrors.method && (
                    <p
                      id="experiment-method-error"
                      className="mt-1.5 text-xs font-medium text-[#D9483B]"
                    >
                      {formErrors.method}
                    </p>
                  )}
                </div>

                {/* E. Status & Experiment Outcomes Section */}
                <div className="space-y-4 rounded-xl border border-[#ECEAF4] bg-[#F8F7FC] p-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1E1B4B]">
                        Experiment Results & Observations
                      </h3>
                      <p className="text-xs text-[#6B688A]">
                        Optional when planning. Record actual findings after conducting the test.
                      </p>
                    </div>

                    {editingExperiment && (
                      <div className="min-w-[170px]">
                        <label htmlFor="experiment-edit-status" className="sr-only">
                          Experiment Status
                        </label>
                        <select
                          id="experiment-edit-status"
                          value={editStatus}
                          onChange={(e) =>
                            setEditStatus(e.target.value as ExperimentStatus)
                          }
                          className="h-10 w-full rounded-xl border border-[#DFDCEB] bg-white px-3 text-xs font-semibold text-[#1E1B4B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                        >
                          {EXPERIMENT_STATUSES.map((statusOption) => (
                            <option key={statusOption} value={statusOption}>
                              Status: {statusOption}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="experiment-result"
                        className="block text-sm font-medium text-[#1E1B4B]"
                      >
                        Actual Observations & Result{' '}
                        <span className="text-xs font-normal text-[#6B688A]">(Optional)</span>
                      </label>
                      <span className="text-xs text-[#6B688A] tabular-nums">
                        {resultText.trim().length}/{FIELD_LIMITS.EXPERIMENT_RESULT_MAX}
                      </span>
                    </div>
                    <textarea
                      id="experiment-result"
                      rows={3}
                      value={resultText}
                      onChange={(e) => {
                        setResultText(e.target.value);
                        if (formErrors.result) {
                          setFormErrors((prev) => ({ ...prev, result: undefined }));
                        }
                      }}
                      placeholder="Record what actually happened after conducting the experiment."
                      aria-invalid={Boolean(formErrors.result)}
                      className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                        formErrors.result
                          ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                          : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                      }`}
                    />
                    {formErrors.result && (
                      <p className="mt-1.5 text-xs font-medium text-[#D9483B]">
                        {formErrors.result}
                      </p>
                    )}
                  </div>

                  {editingExperiment && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="experiment-learnings"
                            className="block text-sm font-medium text-[#1E1B4B]"
                          >
                            What You Learned{' '}
                            <span className="text-xs font-normal text-[#6B688A]">
                              (Optional)
                            </span>
                          </label>
                          <span className="text-xs text-[#6B688A] tabular-nums">
                            {learningsText.trim().length}/{FIELD_LIMITS.EXPERIMENT_LEARNINGS_MAX}
                          </span>
                        </div>
                        <textarea
                          id="experiment-learnings"
                          rows={2}
                          value={learningsText}
                          onChange={(e) => {
                            setLearningsText(e.target.value);
                            if (formErrors.learnings) {
                              setFormErrors((prev) => ({ ...prev, learnings: undefined }));
                            }
                          }}
                          placeholder="Summarize key insights or next questions raised."
                          aria-invalid={Boolean(formErrors.learnings)}
                          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                            formErrors.learnings
                              ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                              : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                          }`}
                        />
                        {formErrors.learnings && (
                          <p className="mt-1.5 text-xs font-medium text-[#D9483B]">
                            {formErrors.learnings}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="experiment-outcome-assessment"
                          className="block text-sm font-medium text-[#1E1B4B]"
                        >
                          Hypothesis Alignment{' '}
                          <span className="text-xs font-normal text-[#6B688A]">
                            (Founder Evaluation)
                          </span>
                        </label>
                        <div className="relative mt-1.5">
                          <select
                            id="experiment-outcome-assessment"
                            value={outcomeAssessment}
                            onChange={(e) =>
                              setOutcomeAssessment(
                                e.target.value as ExperimentOutcomeAssessment,
                              )
                            }
                            className="h-11 w-full appearance-none rounded-xl border border-[#DFDCEB] bg-white pr-9 pl-3.5 text-sm text-[#1E1B4B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                          >
                            {OUTCOME_ASSESSMENTS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6B688A]"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </div>
                  )}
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
                    {editingExperiment ? 'Save Changes' : 'Save Experiment'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Experiments List + Search & Status Filter */}
          <section aria-labelledby="experiments-list-heading" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="experiments-list-heading"
                  className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
                >
                  Planned & Completed Experiments
                </h2>
                <p className="mt-0.5 text-sm text-[#6B688A]">
                  Tests linked to{' '}
                  <span className="font-medium text-[#1E1B4B]">{activeIdea?.title}</span>.
                </p>
              </div>

              {!isMentor && !isFormOpen && ideaExperiments.length > 0 && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] transition-all hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] self-start sm:self-auto whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 text-[#4338CA]" />
                  <span>Add Experiment</span>
                </button>
              )}
            </div>

            {ideaExperiments.length > 0 && (
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div
                  role="group"
                  aria-label="Filter experiments by status"
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E6E4F0] bg-white p-1"
                >
                  {statusFilterTabs.map((tab) => {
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

                <div className="relative w-full lg:max-w-sm">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8480A3]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search experiments by title or hypothesis..."
                    aria-label="Search experiments"
                    className="h-10 w-full rounded-xl border border-[#E6E4F0] bg-white pr-3 pl-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                  />
                </div>
              </div>
            )}

            {/* Empty / Filtered / Populated List */}
            {ideaExperiments.length === 0 ? (
              <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)] sm:py-12">
                <div className="mx-auto h-16 w-16 overflow-hidden rounded-2xl border border-[#ECEAF4] bg-white p-1.5">
                  <IllustrationImage
                    src={EXPERIMENT_ICON_SRC}
                    alt="Startup validation experiment illustration"
                    className="h-full w-full rounded-xl object-contain"
                    fallbackIcon={<FlaskConical className="h-7 w-7 text-[#4338CA]" />}
                    fallbackBgClassName="h-full w-full rounded-xl bg-[#EEF2FF]"
                  />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#1E1B4B]">
                  No experiments planned for {activeIdea?.title} yet
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#524E73]">
                  {isMentor
                    ? 'The student founder has not planned any experiments for this startup idea yet.'
                    : 'Design a small, practical test with a clear hypothesis and method to gather real-world evidence.'}
                </p>
                {!isMentor && !isFormOpen && (
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={openAddForm}
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Experiment</span>
                    </button>
                  </div>
                )}
              </div>
            ) : filteredExperiments.length === 0 ? (
              <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center">
                <p className="text-sm font-medium text-[#1E1B4B]">
                  No experiments match your current filter.
                </p>
                <p className="mt-1 text-xs text-[#6B688A]">
                  Try selecting All Statuses or clearing your search keyword.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredExperiments.map((experiment) => {
                  const statusMeta = STATUS_STYLE_MAP[experiment.status];
                  const StatusIcon = statusMeta.icon;
                  const linkedAssumption = experiment.assumption_id
                    ? assumptionMap.get(experiment.assumption_id) ?? null
                    : null;

                  return (
                    <article
                      key={experiment.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:border-[#C7D2FE] hover:shadow-[0_8px_20px_-6px_rgba(49,46,129,0.1)]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                            <span className="font-medium text-[#312E59]">
                              {activeIdea?.title}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Created {formatDate(experiment.createdAt)}</span>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${statusMeta.surface}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{experiment.status}</span>
                          </span>
                        </div>

                        <h3 className="mt-2.5 font-display text-lg font-semibold leading-snug text-[#1E1B4B]">
                          {experiment.title}
                        </h3>

                        {linkedAssumption && (
                          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#F8F7FC] px-3 py-2 text-xs text-[#312E59]">
                            <ShieldAlert
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4338CA]"
                              aria-hidden="true"
                            />
                            <span className="line-clamp-2">
                              <span className="font-semibold text-[#1E1B4B]">
                                Linked Assumption:{' '}
                              </span>
                              {linkedAssumption.text || linkedAssumption.statement}
                            </span>
                          </div>
                        )}

                        <div className="mt-3">
                          <p className="text-xs font-medium text-[#6B688A]">Hypothesis</p>
                          <p className="mt-0.5 text-sm leading-relaxed text-[#524E73] line-clamp-2">
                            {experiment.hypothesis}
                          </p>
                        </div>

                        <div className="mt-3">
                          <p className="text-xs font-medium text-[#6B688A]">Method</p>
                          <p className="mt-0.5 text-sm leading-relaxed text-[#524E73] line-clamp-2">
                            {experiment.method}
                          </p>
                        </div>

                        {experiment.result && (
                          <div className="mt-3 rounded-xl border border-[#ECEAF4] bg-[#FAFAFE] px-3.5 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-[#1E1B4B]">
                                Recorded Result
                              </p>
                              {experiment.outcomeAssessment &&
                                experiment.outcomeAssessment !== 'Not Evaluated' && (
                                  <span className="text-[11px] font-semibold text-[#4338CA]">
                                    {experiment.outcomeAssessment}
                                  </span>
                                )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#524E73] line-clamp-3">
                              {experiment.result}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 border-t border-[#F1EFF8] pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setViewingExperimentId(experiment.id)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] transition-all hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#4338CA]" />
                              <span>View Details</span>
                            </button>

                            {!isMentor && (
                              <div className="relative">
                                <label
                                  htmlFor={`exp-status-${experiment.id}`}
                                  className="sr-only"
                                >
                                  Update status for {experiment.title}
                                </label>
                                <select
                                  id={`exp-status-${experiment.id}`}
                                  value={experiment.status}
                                  onChange={(e) =>
                                    handleStatusChange(
                                      experiment.id,
                                      e.target.value as ExperimentStatus,
                                    )
                                  }
                                  className="h-10 appearance-none rounded-xl border border-[#DFDCEB] bg-white pr-8 pl-3 text-xs font-semibold text-[#312E59] hover:border-[#C7D2FE] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                                >
                                  {EXPERIMENT_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown
                                  className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B688A]"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </div>

                          {!isMentor && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditForm(experiment)}
                                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#524E73] transition-colors hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingExperiment(experiment)}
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

          {!isMentor && activeIdea && (
            <SmartExperimentSuggestionsPanel
              idea={activeIdea}
              assumptions={ideaAssumptions}
              existingExperiments={ideaExperiments}
              onAddExperiment={(suggestion: SmartExperimentSuggestion) => {
                const res = createExperiment({
                  ideaId: activeIdea.id,
                  title: suggestion.title,
                  hypothesis: suggestion.hypothesis,
                  method: suggestion.method,
                  assumption_id: suggestion.assumptionId,
                  result: '',
                });
                if (res.ok) {
                  setSuccessMessage(
                    `Added planned experiment "${suggestion.title}" to "${activeIdea.title}".`,
                  );
                }
              }}
              onEditIdea={() => openEditIdeaOnCanvas(activeIdea)}
            />
          )}
        </>
      )}

      {/* View Experiment Details Modal */}
      <ViewExperimentModal
        experiment={viewingExperiment}
        ideaTitle={activeIdea?.title}
        linkedAssumption={
          viewingExperiment?.assumption_id
            ? assumptionMap.get(viewingExperiment.assumption_id) ?? null
            : null
        }
        isMentor={isMentor}
        onClose={() => setViewingExperimentId(null)}
        onEdit={openEditForm}
        onDelete={setDeletingExperiment}
        onStatusChange={handleStatusChange}
      />

      {/* Delete Experiment Confirmation Modal */}
      <DeleteExperimentModal
        experiment={deletingExperiment}
        ideaTitle={activeIdea?.title}
        onCancel={() => setDeletingExperiment(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
