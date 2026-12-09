import React from 'react';
import {
  Lightbulb,
  ShieldAlert,
  MessageSquareText,
  MessageSquareQuote,
  FlaskConical,
  ClipboardCheck,
  Clock,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';

interface StatCardItem {
  label: string;
  value: number;
  helper: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: 'indigo' | 'coral';
}

export function StatsCards() {
  const { session, founderStats, mentorStats } = useVenture();
  const isMentor = session?.role === 'entrepreneurship_mentor';

  const cards: StatCardItem[] = isMentor
    ? [
        {
          label: 'Total Shared Ideas',
          value: mentorStats.sharedIdeasCount,
          helper: 'Startup ideas open for mentoring',
          icon: Lightbulb,
          tone: 'indigo',
        },
        {
          label: 'Ideas Reviewed',
          value: mentorStats.reviewedCount,
          helper: 'Shared ideas marked reviewed',
          icon: ClipboardCheck,
          tone: 'indigo',
        },
        {
          label: 'Ideas Awaiting Review',
          value: mentorStats.pendingReviewCount,
          helper: 'Shared ideas needing review',
          icon: Clock,
          tone: 'coral',
        },
        {
          label: 'Feedback Provided',
          value: mentorStats.feedbackProvidedCount,
          helper: 'Constructive notes submitted by you',
          icon: MessageSquareQuote,
          tone: 'coral',
        },
      ]
    : [
        {
          label: 'Total Ideas Created',
          value: founderStats.totalIdeas,
          helper: 'Active concepts in your workspace',
          icon: Lightbulb,
          tone: 'indigo',
        },
        {
          label: 'Total Assumptions Identified',
          value: founderStats.totalAssumptions,
          helper: 'Across all your startup ideas',
          icon: ShieldAlert,
          tone: 'coral',
        },
        {
          label: 'Interview Questions Prepared',
          value: founderStats.totalInterviewQuestions,
          helper: 'Customer discovery prompts saved',
          icon: MessageSquareText,
          tone: 'indigo',
        },
        {
          label: 'Experiments Planned',
          value: founderStats.totalExperiments,
          helper: 'Validation tests linked to ideas',
          icon: FlaskConical,
          tone: 'coral',
        },
      ];

  return (
    <section aria-label="Validation progress statistics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const iconBoxClasses =
            card.tone === 'coral'
              ? 'bg-[#FFF1EE] text-[#E15B4C]'
              : 'bg-[#EEF2FF] text-[#4338CA]';

          return (
            <div
              key={card.label}
              className="rounded-2xl border border-[#E6E4F0] bg-white p-5 shadow-[0_2px_8px_-3px_rgba(30,27,75,0.05)] transition-all duration-150 hover:border-[#D4D0EA]"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-[#524E73]">{card.label}</p>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconBoxClasses}`}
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
  );
}
