import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { InterviewQuestion } from '../../types/venture';

interface DeleteInterviewQuestionModalProps {
  question: InterviewQuestion | null;
  ideaTitle?: string;
  onCancel: () => void;
  onConfirm: (questionId: string) => void;
}

export function DeleteInterviewQuestionModal({
  question,
  ideaTitle,
  onCancel,
  onConfirm,
}: DeleteInterviewQuestionModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const deletingRef = useRef(false);

  useEffect(() => {
    deletingRef.current = false;
    setIsDeleting(false);
  }, [question]);

  useEffect(() => {
    if (!question) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [question, onCancel]);

  if (!question) return null;

  const handleConfirm = () => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setIsDeleting(true);
    onConfirm(question.id);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-question-title"
    >
      <div
        className="fixed inset-0 bg-[#1E1B4B]/40 backdrop-blur-[1px]"
        onClick={onCancel}
        aria-hidden="true"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E6E4F0] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EE] text-[#E15B4C]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8480A3] hover:bg-[#F6F5FB] hover:text-[#1E1B4B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="delete-question-title"
          className="mt-4 font-display text-lg font-bold text-[#1E1B4B]"
        >
          Delete Interview Question?
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-[#524E73]">
          Are you sure you want to delete question{' '}
          <span className="font-mono font-semibold text-[#1E1B4B]">#{question.sequence}</span>
          {ideaTitle ? (
            <>
              {' '}
              from <span className="font-semibold text-[#1E1B4B]">"{ideaTitle}"</span>
            </>
          ) : null}
          ? This action cannot be undone.
        </p>

        <div className="mt-3 rounded-xl border border-[#ECEAF4] bg-[#F8F7FC] px-3.5 py-2.5 text-xs leading-relaxed text-[#312E59] line-clamp-3">
          "{question.question}"
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 items-center rounded-xl border border-[#DFDCEB] bg-white px-4 text-sm font-medium text-[#312E59] hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleConfirm}
            className="inline-flex h-10 items-center rounded-xl bg-[#D9483B] px-4 text-sm font-semibold text-white hover:bg-[#B9382C] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9483B] whitespace-nowrap"
          >
            Delete Question
          </button>
        </div>
      </div>
    </div>
  );
}
