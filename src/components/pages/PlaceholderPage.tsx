import React from 'react';
import { ArrowLeft, Layers } from 'lucide-react';
import {
  MENTOR_NAVIGATION_ITEMS,
  NAVIGATION_ITEMS,
  useVenture,
} from '../../context/VentureContext';

export function PlaceholderPage() {
  const { session, activeRoute, selectedIdeaId, store, navigateTo } = useVenture();
  const isMentor = session?.role === 'entrepreneurship_mentor';
  const navItems = isMentor ? MENTOR_NAVIGATION_ITEMS : NAVIGATION_ITEMS;

  const currentItem = navItems.find((item) => item.id === activeRoute);
  const rawSelectedIdea = selectedIdeaId
    ? store.ideas.find((idea) => idea.id === selectedIdeaId)
    : null;
  const selectedIdea =
    rawSelectedIdea &&
    (!isMentor || Boolean(rawSelectedIdea.shared_with_mentors || rawSelectedIdea.sharedWithMentor))
      ? rawSelectedIdea
      : null;

  return (
    <section className="mx-auto max-w-2xl py-8">
      <div className="rounded-2xl border border-[#E6E4F0] bg-white p-8 text-center shadow-[0_2px_10px_-3px_rgba(30,27,75,0.05)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA]">
          <Layers className="h-6 w-6" aria-hidden="true" />
        </div>

        <h1 className="mt-4 font-display text-2xl font-bold text-[#1E1B4B]">
          {currentItem?.label ?? 'Module'}
        </h1>

        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#524E73]">
          {currentItem?.description ?? 'This workspace page is scheduled for upcoming development.'}
        </p>

        {selectedIdea && (
          <p className="mt-4 text-xs text-[#6B688A]">
            Selected idea context:{' '}
            <span className="font-semibold text-[#1E1B4B]">{selectedIdea.title}</span>
          </p>
        )}

        <div className="mt-6 border-t border-[#ECEAF4] pt-6">
          <p className="text-xs text-[#6B688A]">
            This page route is connected and ready for integration in the next build step.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#4338CA] px-4 text-sm font-semibold text-white transition-all hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isMentor ? 'Back to Mentor Dashboard' : 'Back to Dashboard'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
