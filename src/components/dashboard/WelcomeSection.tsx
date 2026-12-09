import React from 'react';
import { Plus, ArrowRight, Lightbulb, ClipboardCheck } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { IllustrationImage } from '../common/IllustrationImage';

const WELCOME_ILLUSTRATION_SRC =
  '/src/assets/images/welcome_founder_illustration_1796801412579.jpg';
const MENTOR_WELCOME_ILLUSTRATION_SRC =
  '/src/assets/images/mentor_review_collaboration_1796802701964.jpg';

export function WelcomeSection() {
  const { session, openCreateIdeaOnCanvas, navigateTo } = useVenture();

  const isMentor = session?.role === 'entrepreneurship_mentor';

  return (
    <section
      aria-labelledby="welcome-heading"
      className="rounded-2xl border border-[#E6E4F0] bg-white px-6 py-6 shadow-[0_2px_10px_-3px_rgba(30,27,75,0.06)] sm:px-8 sm:py-7"
    >
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_300px] xl:grid-cols-[1fr_340px]">
        <div className="max-w-2xl">
          {isMentor ? (
            <>
              <h1
                id="welcome-heading"
                className="font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
              >
                Welcome to Your Mentor Workspace
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#524E73] sm:text-base">
                Explore student startup ideas, review their validation progress, and help founders
                make better decisions.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo('shared-ideas')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.32)] transition-all duration-150 hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                >
                  <span>Browse Shared Ideas</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('feedback')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D8D4EC] bg-[#F8F7FC] px-4 text-sm font-semibold text-[#3730A3] transition-all duration-150 hover:border-[#A5B4FC] hover:bg-[#EEF2FF] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] whitespace-nowrap shrink-0"
                >
                  <span>View Submitted Feedback</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <h1
                id="welcome-heading"
                className="font-display text-2xl font-bold tracking-tight text-[#1E1B4B] sm:text-3xl [text-wrap:balance]"
              >
                Your Startup Journey Starts Here
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#524E73] sm:text-base">
                Organise your ideas, identify risks, understand your customers, and test your
                assumptions.
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={openCreateIdeaOnCanvas}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338CA] px-5 text-sm font-semibold text-white shadow-[0_4px_12px_-2px_rgba(67,56,202,0.32)] transition-all duration-150 hover:bg-[#3730A3] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create New Idea</span>
                </button>
              </div>
            </>
          )}
        </div>

        <div className="mx-auto w-full max-w-[280px] sm:max-w-[320px] lg:max-w-none overflow-hidden rounded-xl border border-[#ECEAF4] bg-[#F7F6FC]">
          <IllustrationImage
            src={isMentor ? MENTOR_WELCOME_ILLUSTRATION_SRC : WELCOME_ILLUSTRATION_SRC}
            alt={
              isMentor
                ? 'Entrepreneurship mentor reviewing startup validation progress with student founders'
                : 'Student founder brainstorming a startup idea on a laptop'
            }
            className="aspect-[4/3] w-full object-cover"
            fallbackIcon={
              isMentor ? (
                <ClipboardCheck className="h-12 w-12 text-[#4338CA]" />
              ) : (
                <Lightbulb className="h-12 w-12 text-[#4338CA]" />
              )
            }
            fallbackBgClassName="bg-[#EEF2FF]"
          />
        </div>
      </div>
    </section>
  );
}
