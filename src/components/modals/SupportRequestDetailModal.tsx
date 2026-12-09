import React, { useEffect } from 'react';
import { Calendar, CheckCircle2, Clock, Mail, Tag, User, X } from 'lucide-react';
import { SupportRequest } from '../../types/venture';

interface SupportRequestDetailModalProps {
  request: SupportRequest | null;
  onClose: () => void;
}

function formatSubmittedTimestamp(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function SupportRequestDetailModal({
  request,
  onClose,
}: SupportRequestDetailModalProps) {
  useEffect(() => {
    if (!request) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [request, onClose]);

  if (!request) return null;

  const roleLabel =
    request.userRole === 'entrepreneurship_mentor'
      ? 'Entrepreneurship Mentor'
      : 'Student Founder';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B4B]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-detail-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E6E4F0] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E4F0] bg-[#FAF9FD] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#524E73]">
              <span className="font-mono font-semibold text-[#4338CA] tabular-nums">
                {request.referenceNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#1E1B4B]">
                {request.status === 'Resolved' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-[#4338CA]" />
                )}
                Status: {request.status}
              </span>
              <span aria-hidden="true">·</span>
              <span>Locally Stored Demo Request</span>
            </div>
            <h2
              id="support-detail-title"
              className="mt-1.5 font-display text-xl font-bold text-[#1E1B4B] leading-snug"
            >
              {request.subject}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close support request details"
            className="rounded-lg p-2 text-[#524E73] transition-colors hover:bg-[#ECEAF7] hover:text-[#1E1B4B] shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-6 py-5 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-[#E6E4F0] bg-[#FAF9FD] p-4 text-sm">
            <div className="flex items-start gap-2.5">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA]" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#6B688A]">Submitted By</p>
                <p className="font-medium text-[#1E1B4B] truncate">{request.fullName}</p>
                <p className="text-xs text-[#524E73]">{roleLabel}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA]" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#6B688A]">Email Address</p>
                <p className="font-medium text-[#1E1B4B] break-all">{request.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Tag className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA]" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#6B688A]">Issue Category</p>
                <p className="font-medium text-[#1E1B4B]">{request.category}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA]" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#6B688A]">Date Submitted</p>
                <p className="font-medium text-[#1E1B4B] tabular-nums">
                  {formatSubmittedTimestamp(request.created_at)}
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B688A]">
              Detailed Description
            </h3>
            <div className="mt-2 whitespace-pre-wrap rounded-xl border border-[#E6E4F0] bg-white p-4 text-sm leading-relaxed text-[#1E1B4B]">
              {request.description}
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E4F0] bg-[#FAF9FD] px-4 py-3 text-xs leading-relaxed text-[#524E73]">
            This entry is saved locally in your browser workspace as a demo support record for your
            account. No external email or administrator response is sent automatically.
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#E6E4F0] bg-[#FAF9FD] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl bg-[#4338CA] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3730A3] whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
