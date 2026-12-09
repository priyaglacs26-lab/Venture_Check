import React, { useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  FlaskConical,
  Pencil,
  PlayCircle,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { Assumption, Experiment, ExperimentStatus } from '../../types/venture';

interface ViewExperimentModalProps {
  experiment: Experiment | null;
  ideaTitle?: string;
  linkedAssumption?: Assumption | null;
  isMentor: boolean;
  onClose: () => void;
  onEdit: (experiment: Experiment) => void;
  onDelete: (experiment: Experiment) => void;
  onStatusChange: (experimentId: string, status: ExperimentStatus) => void;
}

const STATUS_BADGE_MAP: Record<
  ExperimentStatus,
  { className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Planned: {
    className: 'border-[#DFDCEB] bg-[#F8F7FC] text-[#312E59]',
    icon: Clock,
  },
  'In Progress': {
    className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    icon: PlayCircle,
  },
  Completed: {
    className: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
    icon: CheckCircle2,
  },
};

export function ViewExperimentModal({
  experiment,
  ideaTitle,
  linkedAssumption,
  isMentor,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}: ViewExperimentModalProps) {
  useEffect(() => {
    if (!experiment) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [experiment, onClose]);

  if (!experiment) return null;

  const statusMeta = STATUS_BADGE_MAP[experiment.status];
  const StatusIcon = statusMeta.icon;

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-experiment-title"
    >
      <div
        className="fixed inset-0 bg-[#1E1B4B]/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#E6E4F0] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#ECEAF4] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B688A]">
              {ideaTitle && <span className="font-medium text-[#312E59]">{ideaTitle}</span>}
              {ideaTitle && <span aria-hidden="true">·</span>}
              <span>Created {formatDate(experiment.createdAt)}</span>
            </div>
            <h2
              id="view-experiment-title"
              className="mt-1 font-display text-xl font-bold text-[#1E1B4B]"
            >
              {experiment.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${statusMeta.className}`}
            >
              <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{experiment.status}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close experiment details"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-5">
          {linkedAssumption && (
            <div className="rounded-xl border border-[#E6E4F0] bg-[#F8F7FC] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4338CA]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Linked Assumption</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{linkedAssumption.risk || linkedAssumption.riskLevel} Risk</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1E1B4B]">
                {linkedAssumption.text || linkedAssumption.statement}
              </p>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#6B688A]">Hypothesis</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#1E1B4B] whitespace-pre-line">
              {experiment.hypothesis}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#6B688A]">
              Experiment Method
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#524E73] whitespace-pre-line">
              {experiment.method}
            </p>
          </div>

          {/* Recorded Outcome Section */}
          <div className="border-t border-[#ECEAF4] pt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-[#6B688A]">
                Recorded Observations & Result
              </h3>
              {experiment.outcomeAssessment &&
                experiment.outcomeAssessment !== 'Not Evaluated' && (
                  <span className="text-xs font-semibold text-[#4338CA]">
                    Founder Assessment: {experiment.outcomeAssessment}
                  </span>
                )}
            </div>

            {experiment.result ? (
              <p className="rounded-xl border border-[#ECEAF4] bg-[#FAFAFE] p-4 text-sm leading-relaxed text-[#1E1B4B] whitespace-pre-line">
                {experiment.result}
              </p>
            ) : (
              <p className="text-sm italic text-[#6B688A]">
                No observations or results have been recorded yet.
              </p>
            )}

            {experiment.learnings && (
              <div>
                <h4 className="text-xs font-semibold tracking-wide text-[#6B688A]">
                  What Was Learned
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-[#524E73] whitespace-pre-line">
                  {experiment.learnings}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAF4] px-6 py-4">
          {isMentor ? (
            <div className="flex items-center gap-2 text-xs text-[#6B688A]">
              <FlaskConical className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />
              <span>Mentor read-only experiment inspection</span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="modal-status-select" className="sr-only">
                Update experiment status
              </label>
              <select
                id="modal-status-select"
                value={experiment.status}
                onChange={(e) =>
                  onStatusChange(experiment.id, e.target.value as ExperimentStatus)
                }
                className="h-10 rounded-xl border border-[#DFDCEB] bg-[#F8F7FC] px-3 text-xs font-semibold text-[#312E59] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
              >
                <option value="Planned">Status: Planned</option>
                <option value="In Progress">Status: In Progress</option>
                <option value="Completed">Status: Completed</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(experiment);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#EEF2FF] hover:text-[#3730A3] whitespace-nowrap"
              >
                <Pencil className="h-4 w-4 text-[#4338CA]" />
                <span>Edit / Record Result</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(experiment);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium text-[#D9483B] hover:bg-[#FFF1EE] whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-xl bg-[#1E1B4B] px-4 text-sm font-medium text-white hover:bg-[#312E81] whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
