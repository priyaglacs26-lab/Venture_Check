import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Layers,
  Lightbulb,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  AssumptionFieldKey,
  FIELD_LIMITS,
  validateAssumption,
} from '../../services/validation';
import { Assumption, AssumptionRiskLevel } from '../../types/venture';
import { IllustrationImage } from '../common/IllustrationImage';
import { DeleteAssumptionModal } from '../modals/DeleteAssumptionModal';
import { SmartAssumptionsPanel } from '../guidance/SmartModuleSuggestions';
import { SmartAssumptionSuggestion } from '../../services/guidance';

const ASSUMPTIONS_HERO_SRC =
  '/src/assets/images/assumptions_risk_analysis_1796801986587.jpg';
const IDENTIFY_RISKS_ICON_SRC =
  '/src/assets/images/action_identify_risks_1796801414727.jpg';

type RiskFilter = 'all' | AssumptionRiskLevel;

interface RiskOptionConfig {
  value: AssumptionRiskLevel;
  label: string;
  shortLabel: string;
  description: string;
  surfaceClass: string;
  selectedBorderClass: string;
  textClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const RISK_OPTIONS: RiskOptionConfig[] = [
  {
    value: 'high',
    label: 'High Risk',
    shortLabel: 'High',
    description: 'An assumption that could seriously affect the viability of the idea.',
    surfaceClass: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    selectedBorderClass: 'border-[#DC2626] bg-[#FEF2F2]/70 ring-2 ring-[#DC2626]/15',
    textClass: 'text-[#B91C1C]',
    icon: AlertTriangle,
  },
  {
    value: 'medium',
    label: 'Medium Risk',
    shortLabel: 'Medium',
    description: "An assumption that could affect the idea's success.",
    surfaceClass: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    selectedBorderClass: 'border-[#D97706] bg-[#FFFBEB]/70 ring-2 ring-[#D97706]/15',
    textClass: 'text-[#B45309]',
    icon: AlertCircle,
  },
  {
    value: 'low',
    label: 'Low Risk',
    shortLabel: 'Low',
    description: 'An assumption with relatively limited potential impact.',
    surfaceClass: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
    selectedBorderClass: 'border-[#16A34A] bg-[#F0FDF4]/70 ring-2 ring-[#16A34A]/15',
    textClass: 'text-[#15803D]',
    icon: ShieldCheck,
  },
];

const RISK_META_MAP: Record<AssumptionRiskLevel, RiskOptionConfig> = {
  high: RISK_OPTIONS[0],
  medium: RISK_OPTIONS[1],
  low: RISK_OPTIONS[2],
};

export function AssumptionsPage() {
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
    createAssumption,
    updateAssumption,
    deleteAssumption,
  } = useVenture();

  const isMentor = session?.role === 'entrepreneurship_mentor';
  const availableIdeas = isMentor ? mentorSharedIdeas : founderIdeas;

  // Resolve active idea: prefer selectedIdeaId if it belongs to availableIdeas, else first idea
  const activeIdea = useMemo(() => {
    if (availableIdeas.length === 0) return null;
    if (selectedIdeaId) {
      const matched = availableIdeas.find((idea) => idea.id === selectedIdeaId);
      if (matched) return matched;
    }
    return availableIdeas[0];
  }, [availableIdeas, selectedIdeaId]);

  const activeIdeaId = activeIdea?.id ?? '';

  // Keep shared selectedIdeaId aligned when an idea auto-resolves
  useEffect(() => {
    if (activeIdea && selectedIdeaId !== activeIdea.id) {
      selectIdea(activeIdea.id);
    }
  }, [activeIdea, selectedIdeaId, selectIdea]);

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAssumption, setEditingAssumption] = useState<Assumption | null>(null);
  const [description, setDescription] = useState('');
  const [riskLevel, setRiskLevel] = useState<AssumptionRiskLevel>('medium');
  const [formErrors, setFormErrors] = useState<Partial<Record<AssumptionFieldKey, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // Filter, search, feedback, delete modal
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deletingAssumption, setDeletingAssumption] = useState<Assumption | null>(null);

  const formSectionRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Assumptions belonging strictly to the selected startup idea
  const ideaAssumptions = useMemo(() => {
    if (!activeIdeaId) return [];
    return store.assumptions
      .filter((a) => (a.idea_id || a.ideaId) === activeIdeaId)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }, [store.assumptions, activeIdeaId]);

  // Real-time risk overview counts for the selected idea
  const riskOverview = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    for (const item of ideaAssumptions) {
      const r = item.risk || item.riskLevel;
      if (r === 'high') high += 1;
      else if (r === 'medium') medium += 1;
      else if (r === 'low') low += 1;
    }
    return {
      total: ideaAssumptions.length,
      high,
      medium,
      low,
    };
  }, [ideaAssumptions]);

  // Combined risk filter + keyword search
  const filteredAssumptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ideaAssumptions.filter((item) => {
      const r = item.risk || item.riskLevel;
      if (riskFilter !== 'all' && r !== riskFilter) {
        return false;
      }
      if (query) {
        const content = (item.text || item.statement || '').toLowerCase();
        return content.includes(query);
      }
      return true;
    });
  }, [ideaAssumptions, riskFilter, searchQuery]);

  // Reset form when switching selected idea
  useEffect(() => {
    setIsFormOpen(false);
    setEditingAssumption(null);
    setFormErrors({});
    setRiskFilter('all');
    setSearchQuery('');
    submittingRef.current = false;
    setIsSubmitting(false);
  }, [activeIdeaId]);

  // Focus textarea smoothly when opening add/edit form
  useEffect(() => {
    if (isFormOpen) {
      const timer = window.setTimeout(() => {
        formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        textareaRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [isFormOpen, editingAssumption]);

  const openAddForm = () => {
    setEditingAssumption(null);
    setDescription('');
    setRiskLevel('medium');
    setFormErrors({});
    setSuccessMessage(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    setIsFormOpen(true);
  };

  const openEditForm = (assumption: Assumption) => {
    setEditingAssumption(assumption);
    setDescription(assumption.text || assumption.statement);
    setRiskLevel(assumption.risk || assumption.riskLevel);
    setFormErrors({});
    setSuccessMessage(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingAssumption(null);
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

    const validation = validateAssumption(
      {
        ideaId: activeIdeaId,
        text: description,
        risk: riskLevel,
      },
      {
        session,
        ideas: store.ideas,
        existingAssumptions: store.assumptions,
        editingAssumptionId: editingAssumption?.id,
      },
    );

    if (!validation.ok) {
      setFormErrors(validation.errors);
      return;
    }

    if (!activeIdea) return;

    submittingRef.current = true;
    setIsSubmitting(true);

    if (editingAssumption) {
      const result = updateAssumption(editingAssumption.id, {
        text: validation.data.text,
        risk: validation.data.risk,
      });
      if (!result.ok) {
        setFormErrors(result.errors ?? { form: result.error });
        submittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      setSuccessMessage(
        `Updated assumption (${RISK_META_MAP[validation.data.risk].label}) for "${activeIdea.title}".`,
      );
    } else {
      const result = createAssumption(validation.data);
      if (!result.ok) {
        setFormErrors(result.errors ?? { form: result.error });
        submittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      setSuccessMessage(
        `Saved new ${RISK_META_MAP[validation.data.risk].shortLabel.toLowerCase()}-risk assumption to "${activeIdea.title}".`,
      );
    }

    setIsFormOpen(false);
    setEditingAssumption(null);
    setDescription('');
    setFormErrors({});
    submittingRef.current = false;
    setIsSubmitting(false);
  };

  const handleConfirmDelete = (assumptionId: string) => {
    deleteAssumption(assumptionId);
    if (editingAssumption?.id === assumptionId) {
      closeForm();
    }
    setDeletingAssumption(null);
    setSuccessMessage('Assumption deleted.');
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
      label: 'Total Assumptions',
      value: riskOverview.total,
      helper: activeIdea ? 'Linked to selected idea' : 'Select an idea to track',
      icon: Layers,
      iconBoxClass: 'bg-[#EEF2FF] text-[#4338CA]',
    },
    {
      label: 'High Risk',
      value: riskOverview.high,
      helper: 'Critical viability beliefs',
      icon: AlertTriangle,
      iconBoxClass: 'bg-[#FEF2F2] text-[#D9483B]',
    },
    {
      label: 'Medium Risk',
      value: riskOverview.medium,
      helper: 'Moderate uncertainty',
      icon: AlertCircle,
      iconBoxClass: 'bg-[#FFFBEB] text-[#B45309]',
    },
    {
      label: 'Low Risk',
      value: riskOverview.low,
      helper: 'Lower potential impact',
      icon: ShieldCheck,
      iconBoxClass: 'bg-[#F0FDF4] text-[#15803D]',
    },
  ];

  const filterTabs: { id: RiskFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All Risks', count: riskOverview.total },
    { id: 'high', label: 'High Risk', count: riskOverview.high },
    { id: 'medium', label: 'Medium Risk', count: riskOverview.medium },
    { id: 'low', label: 'Low Risk', count: riskOverview.low },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header Section */}
      <section
        aria-labelledby="assumptions-heading"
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
              id="assumptions-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
            >
              Assumptions
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#524E73] sm:text-base">
              Identify what you believe, uncover potential risks, and discover what needs to be
              tested.
            </p>

            {/* Header Controls: Idea Dropdown + Add Assumption + Return to Dashboard */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {availableIdeas.length > 0 && (
                <div className="relative min-w-[220px] flex-1 sm:max-w-xs sm:flex-initial">
                  <label htmlFor="assumptions-idea-select" className="sr-only">
                    Select Startup Idea
                  </label>
                  <select
                    id="assumptions-idea-select"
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
                  <span>Add Assumption</span>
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
              src={ASSUMPTIONS_HERO_SRC}
              alt="Founder analyzing startup assumptions, risk cards, and decision branches"
              className="aspect-[4/3] w-full object-cover"
              fallbackIcon={<ShieldAlert className="h-12 w-12 text-[#4338CA]" />}
              fallbackBgClassName="bg-[#EEF2FF]"
            />
          </div>
        </div>
      </section>

      {/* Risk Overview Summary Cards */}
      <section aria-label="Assumption risk overview">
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
              src={IDENTIFY_RISKS_ICON_SRC}
              alt="Startup risk identification illustration"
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
              ? 'Assumptions will appear here once student founders share a startup idea for mentor review.'
              : "You haven't created any startup ideas yet. Create an idea first to start identifying assumptions."}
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
          {/* Selected Startup Idea Details Panel */}
          {activeIdea && (
            <section
              aria-labelledby="selected-idea-context-heading"
              className="rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)]"
            >
              <div className="flex flex-col gap-3 border-b border-[#ECEAF4] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-[#6B688A]">Selected Startup Idea</p>
                  <h2
                    id="selected-idea-context-heading"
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

              <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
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
              </div>
            </section>
          )}

          {/* Add / Edit Assumption Form */}
          {!isMentor && isFormOpen && activeIdea && (
            <section
              ref={formSectionRef}
              aria-labelledby="assumption-form-heading"
              className="rounded-2xl border border-[#D8D4EC] bg-white p-6 shadow-[0_6px_24px_-6px_rgba(30,27,75,0.08)] sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#ECEAF4] pb-4">
                <div>
                  <h2
                    id="assumption-form-heading"
                    className="font-display text-xl font-bold text-[#1E1B4B]"
                  >
                    {editingAssumption ? 'Edit Assumption' : 'Add New Assumption'}
                  </h2>
                  <p className="mt-1 text-sm text-[#6B688A]">
                    Linked to{' '}
                    <span className="font-semibold text-[#1E1B4B]">{activeIdea.title}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  aria-label="Close assumption form"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
                {(formErrors.ideaId || formErrors.form) && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
                  >
                    {formErrors.ideaId || formErrors.form}
                  </div>
                )}

                {/* A. Assumption Description */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="assumption-description"
                      className="block text-sm font-semibold text-[#1E1B4B]"
                    >
                      Assumption Description <span className="text-[#E15B4C]">*</span>
                    </label>
                    <span className="text-[11px] text-[#8480A3] tabular-nums">
                      {description.trim().length}/{FIELD_LIMITS.ASSUMPTION_TEXT_MAX}
                    </span>
                  </div>
                  <textarea
                    ref={textareaRef}
                    id="assumption-description"
                    rows={3}
                    maxLength={FIELD_LIMITS.ASSUMPTION_TEXT_MAX + 30}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (formErrors.text || formErrors.form) {
                        setFormErrors((prev) => ({
                          ...prev,
                          text: undefined,
                          form: undefined,
                        }));
                      }
                    }}
                    placeholder="Example: College students are willing to pay for an affordable online learning platform."
                    aria-invalid={Boolean(formErrors.text)}
                    aria-describedby={
                      formErrors.text ? 'assumption-description-error' : undefined
                    }
                    className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:outline-none focus:ring-2 ${
                      formErrors.text
                        ? 'border-[#D9483B] focus:border-[#D9483B] focus:ring-[#D9483B]/20'
                        : 'border-[#DFDCEB] focus:border-[#4338CA] focus:ring-[#4338CA]/20'
                    }`}
                  />
                  {formErrors.text && (
                    <p
                      id="assumption-description-error"
                      className="mt-1.5 text-xs font-medium text-[#D9483B]"
                    >
                      {formErrors.text}
                    </p>
                  )}
                </div>

                {/* B. Risk Level */}
                <div>
                  <span className="block text-sm font-semibold text-[#1E1B4B]">
                    Risk Level <span className="text-[#E15B4C]">*</span>
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Risk level"
                    className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-3"
                  >
                    {RISK_OPTIONS.map((option) => {
                      const isSelected = riskLevel === option.value;
                      const OptionIcon = option.icon;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            setRiskLevel(option.value);
                            if (formErrors.risk) {
                              setFormErrors((prev) => ({ ...prev, risk: undefined }));
                            }
                          }}
                          className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] ${
                            isSelected
                              ? option.selectedBorderClass
                              : 'border-[#E6E4F0] bg-white hover:border-[#C7D2FE] hover:bg-[#FAFAFE]'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                                isSelected ? option.textClass : 'text-[#1E1B4B]'
                              }`}
                            >
                              <OptionIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{option.shortLabel}</span>
                            </span>
                            <span
                              aria-hidden="true"
                              className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                isSelected
                                  ? 'border-[#4338CA] bg-[#4338CA]'
                                  : 'border-[#C9C5DF] bg-white'
                              }`}
                            >
                              {isSelected && (
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              )}
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-[#524E73]">
                            {option.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  {formErrors.risk && (
                    <p className="mt-1.5 text-xs font-medium text-[#D9483B]">{formErrors.risk}</p>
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
                    {editingAssumption ? 'Save Changes' : 'Save Assumption'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Assumptions List + Filter & Search Section */}
          <section aria-labelledby="assumptions-list-heading" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="assumptions-list-heading"
                  className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
                >
                  Saved Assumptions
                </h2>
                <p className="mt-0.5 text-sm text-[#6B688A]">
                  Showing assumptions linked to{' '}
                  <span className="font-medium text-[#1E1B4B]">{activeIdea?.title}</span>.
                </p>
              </div>

              {!isMentor && !isFormOpen && ideaAssumptions.length > 0 && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-semibold text-[#312E59] transition-all hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] self-start sm:self-auto whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 text-[#4338CA]" />
                  <span>Add Assumption</span>
                </button>
              )}
            </div>

            {/* Filter Tabs & Search Input */}
            {ideaAssumptions.length > 0 && (
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div
                  role="group"
                  aria-label="Filter assumptions by risk level"
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E6E4F0] bg-white p-1"
                >
                  {filterTabs.map((tab) => {
                    const isActive = riskFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setRiskFilter(tab.id)}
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
                    placeholder="Search assumptions by keyword..."
                    aria-label="Search assumptions"
                    className="h-10 w-full rounded-xl border border-[#E6E4F0] bg-white pr-3 pl-10 text-sm text-[#1E1B4B] placeholder:text-[#8480A3] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
                  />
                </div>
              </div>
            )}

            {/* Assumptions Empty / Filtered / Populated States */}
            {ideaAssumptions.length === 0 ? (
              <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)] sm:py-12">
                <div className="mx-auto h-16 w-16 overflow-hidden rounded-2xl border border-[#ECEAF4] bg-white p-1.5">
                  <IllustrationImage
                    src={IDENTIFY_RISKS_ICON_SRC}
                    alt="Risk identification illustration"
                    className="h-full w-full rounded-xl object-contain"
                    fallbackIcon={<ShieldAlert className="h-7 w-7 text-[#4338CA]" />}
                    fallbackBgClassName="h-full w-full rounded-xl bg-[#EEF2FF]"
                  />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#1E1B4B]">
                  No assumptions recorded for {activeIdea?.title} yet
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#524E73]">
                  {isMentor
                    ? 'The student founder has not added assumptions for this startup idea yet.'
                    : 'List the core beliefs behind this idea and tag their risk level so you know what to test first.'}
                </p>
                {!isMentor && !isFormOpen && (
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={openAddForm}
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.3)] transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Assumption</span>
                    </button>
                  </div>
                )}
              </div>
            ) : filteredAssumptions.length === 0 ? (
              <div className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-10 text-center">
                <p className="text-sm font-medium text-[#1E1B4B]">
                  No assumptions match your current filter.
                </p>
                <p className="mt-1 text-xs text-[#6B688A]">
                  Try selecting All Risks or clearing your search keyword.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRiskFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 inline-flex h-9 items-center rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3.5 text-xs font-semibold text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3]"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredAssumptions.map((assumption) => {
                  const riskKey = assumption.risk || assumption.riskLevel;
                  const riskMeta = RISK_META_MAP[riskKey];
                  const RiskIcon = riskMeta.icon;
                  const assumptionText = assumption.text || assumption.statement;

                  return (
                    <article
                      key={assumption.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:border-[#C7D2FE] hover:shadow-[0_8px_20px_-6px_rgba(49,46,129,0.1)]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
                            <span className="font-medium text-[#312E59]">
                              {activeIdea?.title}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Added {formatDate(assumption.createdAt)}</span>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${riskMeta.surfaceClass}`}
                          >
                            <RiskIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{riskMeta.label}</span>
                          </span>
                        </div>

                        <p className="mt-3 text-sm leading-relaxed text-[#1E1B4B] whitespace-pre-line">
                          {assumptionText}
                        </p>
                      </div>

                      {!isMentor && (
                        <div className="mt-5 flex items-center justify-end gap-1.5 border-t border-[#F1EFF8] pt-3.5">
                          <button
                            type="button"
                            onClick={() => openEditForm(assumption)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#524E73] transition-colors hover:bg-[#EEF2FF] hover:text-[#3730A3] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingAssumption(assumption)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#D9483B] transition-colors hover:bg-[#FFF1EE] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {!isMentor && activeIdea && (
            <SmartAssumptionsPanel
              idea={activeIdea}
              existingAssumptions={ideaAssumptions}
              onAddSuggestion={(suggestion: SmartAssumptionSuggestion) => {
                const res = createAssumption({
                  ideaId: activeIdea.id,
                  text: suggestion.statement,
                  risk: suggestion.risk,
                });
                if (res.ok) {
                  setSuccessMessage(
                    `Added suggested ${suggestion.category} assumption to "${activeIdea.title}".`,
                  );
                }
              }}
              onEditIdea={() => openEditIdeaOnCanvas(activeIdea)}
            />
          )}
        </>
      )}

      {/* Delete Assumption Confirmation Modal */}
      <DeleteAssumptionModal
        assumption={deletingAssumption}
        ideaTitle={activeIdea?.title}
        onCancel={() => setDeletingAssumption(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
