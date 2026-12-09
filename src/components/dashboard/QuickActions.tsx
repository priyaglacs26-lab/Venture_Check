import React from 'react';
import {
  Lightbulb,
  ShieldAlert,
  MessageSquareText,
  MessageSquareQuote,
  FlaskConical,
  ArrowRight,
  Layers,
  ClipboardCheck,
  HelpCircle,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { IllustrationImage } from '../common/IllustrationImage';

interface QuickActionItem {
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  fallbackIcon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}

const ACTION_IMAGES = {
  createIdea: '/src/assets/images/action_create_idea_1796801415534.jpg',
  identifyRisks: '/src/assets/images/action_identify_risks_1796801414727.jpg',
  customerInterviews: '/src/assets/images/action_customer_interviews_1796801415209.jpg',
  planExperiment: '/src/assets/images/action_plan_experiment_1796801416291.jpg',
};

export function QuickActions() {
  const { session, mentorSharedIdeas, navigateTo, openCreateIdeaOnCanvas, openMentorIdeaReview } =
    useVenture();
  const isMentor = session?.role === 'entrepreneurship_mentor';

  const nextIdeaToReview =
    mentorSharedIdeas.find((idea) => idea.mentorReviewStatus !== 'reviewed') ??
    mentorSharedIdeas[0];

  const actions: QuickActionItem[] = isMentor
    ? [
        {
          title: 'Browse Shared Ideas',
          description: 'Explore startup ideas student founders have shared for guidance.',
          imageSrc: ACTION_IMAGES.createIdea,
          imageAlt: 'Idea review workspace illustration',
          fallbackIcon: Layers,
          onClick: () => navigateTo('shared-ideas'),
        },
        {
          title: nextIdeaToReview ? 'Review Next Shared Idea' : 'Open Idea Review Queue',
          description: nextIdeaToReview
            ? `Inspect "${nextIdeaToReview.title}" canvas, risks, interviews, and tests.`
            : 'Check ideas awaiting mentor evaluation and validation feedback.',
          imageSrc: ACTION_IMAGES.identifyRisks,
          imageAlt: 'Risk identification magnifying glass and shield illustration',
          fallbackIcon: ClipboardCheck,
          onClick: () =>
            nextIdeaToReview
              ? openMentorIdeaReview(nextIdeaToReview.id)
              : navigateTo('shared-ideas'),
        },
        {
          title: 'Manage Submitted Feedback',
          description: 'View, refine, or update constructive feedback you have written.',
          imageSrc: ACTION_IMAGES.customerInterviews,
          imageAlt: 'Mentorship feedback and conversation notebook illustration',
          fallbackIcon: MessageSquareQuote,
          onClick: () => navigateTo('feedback'),
        },
        {
          title: 'Mentoring Guidelines',
          description: 'Review best practices for guiding student validation decisions.',
          imageSrc: ACTION_IMAGES.planExperiment,
          imageAlt: 'Startup validation experiment flask and growth chart illustration',
          fallbackIcon: HelpCircle,
          onClick: () => navigateTo('help'),
        },
      ]
    : [
        {
          title: 'Create a Startup Idea',
          description: 'Capture a new venture concept, target audience, and problem.',
          imageSrc: ACTION_IMAGES.createIdea,
          imageAlt: 'Idea creation lightbulb and paper plane illustration',
          fallbackIcon: Lightbulb,
          onClick: openCreateIdeaOnCanvas,
        },
        {
          title: 'Identify Assumptions',
          description: 'List the riskiest beliefs that must hold true for success.',
          imageSrc: ACTION_IMAGES.identifyRisks,
          imageAlt: 'Risk identification magnifying glass and shield illustration',
          fallbackIcon: ShieldAlert,
          onClick: () => navigateTo('assumptions'),
        },
        {
          title: 'Prepare Interview Questions',
          description: 'Draft customer discovery prompts to test real pain points.',
          imageSrc: ACTION_IMAGES.customerInterviews,
          imageAlt: 'Customer interview speech bubbles and notebook illustration',
          fallbackIcon: MessageSquareText,
          onClick: () => navigateTo('interview-plan'),
        },
        {
          title: 'Plan an Experiment',
          description: 'Design a focused validation test with clear metrics.',
          imageSrc: ACTION_IMAGES.planExperiment,
          imageAlt: 'Startup validation experiment flask and growth chart illustration',
          fallbackIcon: FlaskConical,
          onClick: () => navigateTo('experiments'),
        },
      ];

  return (
    <section aria-labelledby="quick-actions-heading" className="space-y-4">
      <div>
        <h2
          id="quick-actions-heading"
          className="font-display text-xl font-bold tracking-tight text-[#1E1B4B]"
        >
          Quick Actions
        </h2>
        <p className="mt-0.5 text-sm text-[#6B688A]">
          Jump straight into the next step of your validation workflow.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map((action) => {
          const FallbackIcon = action.fallbackIcon;
          return (
            <button
              key={action.title}
              type="button"
              onClick={action.onClick}
              className="group flex flex-col justify-between rounded-2xl border border-[#E6E4F0] bg-white p-5 text-left shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C7D2FE] hover:shadow-[0_10px_24px_-8px_rgba(49,46,129,0.12)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#ECEAF4] bg-white p-1">
                    <IllustrationImage
                      src={action.imageSrc}
                      alt={action.imageAlt}
                      className="h-full w-full rounded-lg object-contain"
                      fallbackIcon={<FallbackIcon className="h-6 w-6 text-[#4338CA]" />}
                      fallbackBgClassName="h-full w-full rounded-lg bg-[#EEF2FF]"
                    />
                  </div>
                  <ArrowRight
                    className="mt-1 h-4 w-4 text-[#B8B3D4] transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-[#F97362]"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-sm font-semibold text-[#1E1B4B] group-hover:text-[#3730A3] transition-colors">
                  {action.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6B688A]">
                  {action.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
