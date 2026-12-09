import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  FileText,
  FlaskConical,
  FolderKanban,
  HelpCircle,
  Inbox,
  LifeBuoy,
  MessageSquare,
  Search,
  Send,
  Settings,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import {
  HELP_CATEGORIES,
  HelpCategoryId,
  searchHelpContent,
} from '../../data/helpContent';
import { isRouteAllowedForRole } from '../../services/storage';
import {
  FIELD_LIMITS,
  SupportFieldKey,
  VALID_SUPPORT_CATEGORIES,
} from '../../services/validation';
import {
  AppRouteId,
  SupportIssueCategory,
  SupportRequest,
  UserRole,
} from '../../types/venture';
import { IllustrationImage } from '../common/IllustrationImage';
import { SupportRequestDetailModal } from '../modals/SupportRequestDetailModal';

const CATEGORY_ICONS: Record<HelpCategoryId, React.ComponentType<{ className?: string }>> = {
  'getting-started': Compass,
  'managing-ideas': FolderKanban,
  'idea-validation': FlaskConical,
  'ai-guidance': Sparkles,
  'mentor-support': MessageSquare,
  'account-technical': Settings,
};

function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function HelpSupportPage() {
  const { session, supportRequests, submitSupportRequest, navigateTo } = useVenture();

  const userRole: UserRole = session?.role ?? 'student_founder';
  const isMentor = userRole === 'entrepreneurship_mentor';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<HelpCategoryId | 'all'>('all');
  const [expandedArticleIds, setExpandedArticleIds] = useState<Record<string, boolean>>({});
  const [expandedFaqIds, setExpandedFaqIds] = useState<Record<string, boolean>>({
    'faq-guest-vs-registered': true,
  });
  const [faqHelpfulness, setFaqHelpfulness] = useState<Record<string, 'yes' | 'no'>>({});

  // Contact Support form state
  const [fullName, setFullName] = useState(session?.name ?? '');
  const [email, setEmail] = useState(
    session?.email && session.email !== 'guest@venturecheck.local' ? session.email : '',
  );
  const [formRole, setFormRole] = useState<UserRole>(userRole);
  const [issueCategory, setIssueCategory] = useState<SupportIssueCategory>('Idea Management');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<SupportFieldKey, string>>>({});
  const [submittedConfirmation, setSubmittedConfirmation] = useState<SupportRequest | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [selectedRequest, setSelectedRequest] = useState<SupportRequest | null>(null);

  const articlesSectionRef = useRef<HTMLElement | null>(null);
  const contactSectionRef = useRef<HTMLElement | null>(null);

  // Sync prefilled user identity if session switches
  useEffect(() => {
    setFullName(session?.name ?? '');
    setEmail(
      session?.email && session.email !== 'guest@venturecheck.local' ? session.email : '',
    );
    setFormRole(session?.role ?? 'student_founder');
    setIssueCategory(
      session?.role === 'entrepreneurship_mentor' ? 'Mentor Feedback' : 'Idea Management',
    );
  }, [session?.id, session?.name, session?.email, session?.role]);

  const { categories: matchingCategories, articles: matchingArticles, faqs: matchingFaqs } =
    useMemo(() => {
      return searchHelpContent(searchQuery, selectedCategory);
    }, [searchQuery, selectedCategory]);

  // Prioritize role-relevant FAQs / guides subtly in ordering without hiding shared info
  const orderedArticles = useMemo(() => {
    return [...matchingArticles].sort((a, b) => {
      const aMatch = a.roleScope === 'both' || a.roleScope === userRole ? 0 : 1;
      const bMatch = b.roleScope === 'both' || b.roleScope === userRole ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [matchingArticles, userRole]);

  const orderedFaqs = useMemo(() => {
    return [...matchingFaqs].sort((a, b) => {
      const aMatch = a.roleScope === 'both' || a.roleScope === userRole ? 0 : 1;
      const bMatch = b.roleScope === 'both' || b.roleScope === userRole ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [matchingFaqs, userRole]);

  const toggleArticle = (articleId: string) => {
    setExpandedArticleIds((prev) => ({
      ...prev,
      [articleId]: !prev[articleId],
    }));
  };

  const toggleFaq = (faqId: string) => {
    setExpandedFaqIds((prev) => ({
      ...prev,
      [faqId]: !prev[faqId],
    }));
  };

  const handleFaqVote = (faqId: string, vote: 'yes' | 'no') => {
    setFaqHelpfulness((prev) => ({
      ...prev,
      [faqId]: vote,
    }));
  };

  const handleSelectCategoryCard = (categoryId: HelpCategoryId) => {
    setSelectedCategory((prev) => (prev === categoryId ? 'all' : categoryId));
    if (articlesSectionRef.current) {
      articlesSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  const handleQuickRoute = (route: AppRouteId) => {
    if (isRouteAllowedForRole(route, userRole)) {
      navigateTo(route);
    } else {
      navigateTo('dashboard');
    }
  };

  const scrollToContact = () => {
    if (contactSectionRef.current) {
      contactSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmitSupport = (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmittedConfirmation(null);

    try {
      const result = submitSupportRequest({
        fullName,
        email,
        userRole: formRole,
        category: issueCategory,
        subject,
        description,
      });

      if (!result.ok) {
        setFieldErrors(result.errors ?? { form: result.error });
        return;
      }

      setFieldErrors({});
      setSubject('');
      setDescription('');
      if (result.request) {
        setSubmittedConfirmation(result.request);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const quickNavLinks: Array<{
    route: AppRouteId;
    label: string;
    hint: string;
  }> = isMentor
    ? [
        { route: 'dashboard', label: 'Mentor Dashboard', hint: 'Review summary & metrics' },
        { route: 'shared-ideas', label: 'Shared Ideas', hint: 'Browse founder submissions' },
        { route: 'feedback', label: 'Feedback', hint: 'Manage written mentor notes' },
        { route: 'profile', label: 'Profile', hint: 'Account & bio settings' },
      ]
    : [
        { route: 'dashboard', label: 'Dashboard', hint: 'Overview & AI guidance' },
        { route: 'my-ideas', label: 'My Ideas', hint: 'Track & share your ideas' },
        { route: 'idea-canvas', label: 'Idea Canvas', hint: 'Define problem & solution' },
        { route: 'assumptions', label: 'Assumptions', hint: 'Prioritize risky beliefs' },
        { route: 'interview-plan', label: 'Interview Plan', hint: 'Prepare user questions' },
        { route: 'experiments', label: 'Experiments', hint: 'Test hypotheses & results' },
      ];

  const hasActiveFilter = searchQuery.trim().length > 0 || selectedCategory !== 'all';

  return (
    <div className="space-y-8 pb-10">
      {/* 1. Help Center Welcome Hero */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E4F0] bg-white">
        <div className="grid grid-cols-1 items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4338CA]">
              <LifeBuoy className="h-4 w-4 shrink-0" />
              <span>VentureCheck Help &amp; Support Desk</span>
              <span aria-hidden="true" className="text-[#9E9BB8]">
                ·
              </span>
              <span className="text-[#524E73] normal-case tracking-normal font-medium">
                Tailored for {isMentor ? 'Entrepreneurship Mentors' : 'Student Founders'}
              </span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-[#1E1B4B] sm:text-4xl [text-wrap:balance]">
              How can we help you?
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-[#524E73] sm:text-base">
              Browse step-by-step guides, explore answers to common validation and account
              questions, or save a local support request so you can keep moving forward on
              VentureCheck.
            </p>

            {/* Working Search Bar */}
            <div className="pt-1">
              <label htmlFor="help-center-search" className="sr-only">
                Search for help
              </label>
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-4 h-4 w-4 text-[#6B688A]"
                  aria-hidden="true"
                />
                <input
                  id="help-center-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for help..."
                  className="min-h-[46px] w-full rounded-xl border border-[#D7D4E7] bg-[#FAF9FD] pl-11 pr-11 text-sm text-[#1E1B4B] placeholder-[#7B7898] transition-colors focus:border-[#4338CA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear help search"
                    className="absolute right-3 rounded-lg p-1.5 text-[#6B688A] hover:bg-[#ECEAF7] hover:text-[#1E1B4B]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B688A]">
                <span className="tabular-nums">
                  {hasActiveFilter
                    ? `Showing ${orderedArticles.length} guide${
                        orderedArticles.length === 1 ? '' : 's'
                      } and ${orderedFaqs.length} FAQ${orderedFaqs.length === 1 ? '' : 's'}`
                    : `${HELP_CATEGORIES.length} help categories · ${orderedArticles.length} guides · ${orderedFaqs.length} FAQs`}
                </span>
                <div className="flex items-center gap-3">
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="font-semibold text-[#4338CA] hover:text-[#3730A3] hover:underline"
                    >
                      Reset filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={scrollToContact}
                    className="inline-flex items-center gap-1 font-semibold text-[#4338CA] hover:text-[#3730A3] hover:underline whitespace-nowrap"
                  >
                    Need specific help? Contact Support
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-[#ECEAF7] bg-[#FAF9FD]">
              <IllustrationImage
                src="/src/assets/images/help_desk_hero_1796807453511.jpg"
                alt="Founder studying VentureCheck help guides and startup validation resources"
                className="h-52 w-full object-cover sm:h-60"
                fallbackIcon={<LifeBuoy className="h-12 w-12 text-[#4338CA]" />}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Quick Help Categories (6 Categories) */}
      <section aria-labelledby="help-categories-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="help-categories-heading"
              className="font-display text-xl font-bold text-[#1E1B4B]"
            >
              Quick Help Categories
            </h2>
            <p className="mt-1 text-sm text-[#524E73]">
              Pick a topic to filter relevant step-by-step guides and FAQs below.
            </p>
          </div>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="min-h-[36px] rounded-lg border border-[#D7D4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4338CA] hover:bg-[#FAF9FD] whitespace-nowrap"
            >
              Show All Categories
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {matchingCategories.map((category) => {
            const Icon = CATEGORY_ICONS[category.id];
            const isSelected = selectedCategory === category.id;
            const isHighlightedForRole =
              category.roleScope === userRole ||
              (isMentor && category.id === 'mentor-support');

            const canJumpDirectly = isRouteAllowedForRole(category.quickLinkRoute, userRole);

            return (
              <div
                key={category.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  isSelected
                    ? 'border-[#4338CA] bg-[#F8F8FE]'
                    : 'border-[#E6E4F0] bg-white hover:border-[#C7C3E6]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isSelected
                          ? 'bg-[#4338CA] text-white'
                          : 'bg-[#EEF2FF] text-[#4338CA]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {isHighlightedForRole && (
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4338CA]">
                        {isMentor ? 'Mentor Focus' : 'Founder Focus'}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3.5 font-display text-base font-bold text-[#1E1B4B]">
                    {category.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#524E73]">
                    {category.description}
                  </p>

                  <ul className="mt-3 space-y-1 border-t border-[#F0EEF8] pt-3 text-xs text-[#433F66]">
                    {category.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#4338CA]"
                        />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EEF8] pt-3">
                  <button
                    type="button"
                    onClick={() => handleSelectCategoryCard(category.id)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#4338CA] text-white'
                        : 'bg-[#EEF2FF] text-[#4338CA] hover:bg-[#E0E7FF]'
                    }`}
                  >
                    {isSelected ? 'Viewing Category' : 'Browse Guides'}
                  </button>

                  {canJumpDirectly && (
                    <button
                      type="button"
                      onClick={() => handleQuickRoute(category.quickLinkRoute)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#524E73] hover:text-[#4338CA] whitespace-nowrap"
                    >
                      {category.quickLinkLabel}
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {matchingCategories.length === 0 && (
          <div className="rounded-2xl border border-[#E6E4F0] bg-white p-6 text-center">
            <p className="text-sm font-semibold text-[#1E1B4B]">
              No help categories matched &ldquo;{searchQuery}&rdquo;.
            </p>
            <p className="mt-1 text-xs text-[#524E73]">
              Try searching with a broader keyword such as assumptions, mentor, guest, or storage.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3 min-h-[38px] rounded-lg bg-[#EEF2FF] px-4 py-1.5 text-xs font-semibold text-[#4338CA] hover:bg-[#E0E7FF]"
            >
              Clear Search
            </button>
          </div>
        )}
      </section>

      {/* 3. Role-Based Help & Quick Navigation */}
      <section
        aria-labelledby="role-help-heading"
        className="overflow-hidden rounded-2xl border border-[#E6E4F0] bg-white"
      >
        <div className="grid grid-cols-1 items-center gap-6 p-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4338CA]">
              <span>Role-Based Playbook</span>
              <span aria-hidden="true" className="text-[#9E9BB8]">
                ·
              </span>
              <span className="text-[#1E1B4B] normal-case tracking-normal">
                {isMentor ? 'Entrepreneurship Mentor Workflow' : 'Student Founder Workflow'}
              </span>
            </div>

            <h2
              id="role-help-heading"
              className="font-display text-xl font-bold text-[#1E1B4B]"
            >
              {isMentor
                ? 'How Mentors Review Ideas & Deliver High-Impact Feedback'
                : 'Your Recommended 5-Step Startup Validation Loop'}
            </h2>

            {isMentor ? (
              <ol className="space-y-2 text-sm text-[#524E73]">
                <li>
                  <strong className="font-semibold text-[#1E1B4B]">1. Discover Shared Ideas:</strong>{' '}
                  Visit Shared Ideas to filter ideas awaiting review by title, audience, or founder.
                </li>
                <li>
                  <strong className="font-semibold text-[#1E1B4B]">2. Inspect Evidence:</strong>{' '}
                  Open Mentor Review to examine the founder’s problem, solution, high-risk assumptions,
                  interview plan, and experiment outcomes together.
                </li>
                <li>
                  <strong className="font-semibold text-[#1E1B4B]">3. Share Actionable Feedback:</strong>{' '}
                  Select a clear category (such as Assumptions or Experiments) and suggest concrete
                  next steps. You can edit or update feedback anytime on the Feedback page.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm text-[#524E73]">
                <li>
                  <strong className="font-semibold text-[#1E1B4B]">1. Draft on Idea Canvas:</strong>{' '}
                  Define your title, target audience, problem statement, and proposed solution.
                </li>
                <li>
                  <strong className="font-semibold text-[#1E1B4B]">2. Surface Risky Assumptions:</strong>{' '}
                  Add High, Medium, and Low risk assumptions—use AI suggestions as prompts, then refine them.
                </li>
                <li>
                  <strong className="font-semibold text-[#1E1B4B]">3. Plan Interviews &amp; Experiments:</strong>{' '}
                  Prepare discovery questions, run small tests, and record honest outcomes.
                </li>
                <li>
                  <strong className="font-semibold text-[#1E1B4B]">4. Share with Mentors:</strong>{' '}
                  Toggle mentor sharing on My Ideas so mentors can review your evidence and share feedback.
                </li>
              </ol>
            )}

            <div className="pt-2">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B688A]">
                Jump Straight to a Page
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {quickNavLinks.map((link) => (
                  <button
                    key={link.route}
                    type="button"
                    onClick={() => handleQuickRoute(link.route)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E4F0] bg-[#FAF9FD] px-3.5 py-2.5 text-left transition-colors hover:border-[#4338CA] hover:bg-[#F3F2FC]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1E1B4B] truncate">
                        {link.label}
                      </p>
                      <p className="text-[11px] text-[#6B688A] truncate">{link.hint}</p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#4338CA]" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-[#ECEAF7] bg-[#FAF9FD]">
              <IllustrationImage
                src="/src/assets/images/help_community_learning_1796807453474.jpg"
                alt="Student founder and entrepreneurship mentor collaborating over validation notes"
                className="h-52 w-full object-cover sm:h-60"
                fallbackIcon={<BookOpen className="h-12 w-12 text-[#4338CA]" />}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Step-by-Step Help Guides */}
      <section
        ref={articlesSectionRef}
        aria-labelledby="help-guides-heading"
        className="space-y-4 scroll-mt-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="help-guides-heading"
              className="font-display text-xl font-bold text-[#1E1B4B]"
            >
              Step-by-Step Platform Guides
            </h2>
            <p className="mt-1 text-sm text-[#524E73]">
              Detailed walkthroughs covering how every VentureCheck feature works.
            </p>
          </div>
          <span className="text-xs font-medium text-[#6B688A] tabular-nums">
            {orderedArticles.length} guide{orderedArticles.length === 1 ? '' : 's'} shown
          </span>
        </div>

        {orderedArticles.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E4F0] bg-white p-6 text-center">
            <p className="text-sm font-semibold text-[#1E1B4B]">
              No platform guides match your current search or category filter.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3 min-h-[38px] rounded-lg bg-[#EEF2FF] px-4 py-1.5 text-xs font-semibold text-[#4338CA] hover:bg-[#E0E7FF]"
            >
              Show All Guides
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {orderedArticles.map((article) => {
              const categoryMeta = HELP_CATEGORIES.find((c) => c.id === article.categoryId);
              const isExpanded =
                Boolean(expandedArticleIds[article.id]) || searchQuery.trim().length > 0;
              const canOpenRoute =
                article.actionRoute && isRouteAllowedForRole(article.actionRoute, userRole);

              return (
                <article
                  key={article.id}
                  className="rounded-2xl border border-[#E6E4F0] bg-white p-5 transition-colors hover:border-[#D2CEE9]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4338CA]">
                        {categoryMeta?.title ?? 'Guide'}
                        {article.roleScope !== 'both' && (
                          <>
                            <span aria-hidden="true" className="mx-1.5 text-[#9E9BB8]">
                              ·
                            </span>
                            <span className="text-[#6B688A]">
                              {article.roleScope === 'student_founder'
                                ? 'For Founders'
                                : 'For Mentors'}
                            </span>
                          </>
                        )}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-[#1E1B4B]">
                        {article.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#524E73]">
                        {article.summary}
                      </p>
                    </div>
                  </div>

                  {isExpanded && (
                    <ol className="mt-4 space-y-2 border-t border-[#F0EEF8] pt-3 text-xs leading-relaxed text-[#3E3A5E]">
                      {article.steps.map((step, index) => (
                        <li key={step} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#EEF2FF] font-mono text-[11px] font-bold text-[#4338CA] tabular-nums">
                            {index + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EEF8] pt-3">
                    <button
                      type="button"
                      onClick={() => toggleArticle(article.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4338CA] hover:text-[#3730A3]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {isExpanded ? 'Hide Steps' : `Read Steps (${article.steps.length})`}
                    </button>

                    {canOpenRoute && article.actionRoute && article.actionLabel && (
                      <button
                        type="button"
                        onClick={() => handleQuickRoute(article.actionRoute!)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#524E73] hover:text-[#4338CA] whitespace-nowrap"
                      >
                        {article.actionLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Interactive Frequently Asked Questions */}
      <section aria-labelledby="faq-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="faq-heading" className="font-display text-xl font-bold text-[#1E1B4B]">
              Frequently Asked Questions
            </h2>
            <p className="mt-1 text-sm text-[#524E73]">
              Expand any question to see how VentureCheck handles accounts, validation, AI, and
              mentorship.
            </p>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter FAQs by category"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-[#4338CA] text-white'
                : 'border border-[#E6E4F0] bg-white text-[#524E73] hover:border-[#C7C3E6] hover:text-[#1E1B4B]'
            }`}
          >
            All Topics
          </button>
          {HELP_CATEGORIES.map((category) => {
            const active = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category.id)}
                className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#4338CA] text-white'
                    : 'border border-[#E6E4F0] bg-white text-[#524E73] hover:border-[#C7C3E6] hover:text-[#1E1B4B]'
                }`}
              >
                {category.title}
              </button>
            );
          })}
        </div>

        {/* Expandable FAQ Accordion List */}
        {orderedFaqs.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E4F0] bg-white p-6 text-center">
            <HelpCircle className="mx-auto h-7 w-7 text-[#6B688A]" />
            <p className="mt-2 text-sm font-semibold text-[#1E1B4B]">
              No FAQs matched your search or selected category.
            </p>
            <p className="mt-1 text-xs text-[#524E73]">
              Try resetting filters or send us a question using the Contact Support form below.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[38px] rounded-lg bg-[#EEF2FF] px-4 py-1.5 text-xs font-semibold text-[#4338CA] hover:bg-[#E0E7FF]"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={scrollToContact}
                className="min-h-[38px] rounded-lg border border-[#D7D4E7] bg-white px-4 py-1.5 text-xs font-semibold text-[#1E1B4B] hover:bg-[#FAF9FD]"
              >
                Ask Support
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {orderedFaqs.map((faq) => {
              const isOpen = Boolean(expandedFaqIds[faq.id]);
              const categoryMeta = HELP_CATEGORIES.find((c) => c.id === faq.categoryId);
              const currentVote = faqHelpfulness[faq.id];

              return (
                <div
                  key={faq.id}
                  className="overflow-hidden rounded-2xl border border-[#E6E4F0] bg-white transition-colors hover:border-[#D2CEE9]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B688A]">
                        {categoryMeta?.title ?? 'FAQ'}
                      </p>
                      <h3 className="mt-0.5 font-display text-sm font-bold text-[#1E1B4B] sm:text-base">
                        {faq.question}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#FAF9FD] p-1.5 text-[#4338CA]">
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#F0EEF8] bg-[#FAF9FD]/60 px-5 py-4 space-y-3">
                      <p className="text-sm leading-relaxed text-[#3E3A5E]">{faq.answer}</p>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAF7] pt-3">
                        <span className="text-xs font-medium text-[#524E73]">
                          Was this answer useful?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleFaqVote(faq.id, 'yes')}
                            aria-pressed={currentVote === 'yes'}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                              currentVote === 'yes'
                                ? 'bg-[#16A34A] text-white'
                                : 'border border-[#D7D4E7] bg-white text-[#1E1B4B] hover:border-[#16A34A] hover:text-[#16A34A]'
                            }`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFaqVote(faq.id, 'no')}
                            aria-pressed={currentVote === 'no'}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                              currentVote === 'no'
                                ? 'bg-[#D9483B] text-white'
                                : 'border border-[#D7D4E7] bg-white text-[#1E1B4B] hover:border-[#D9483B] hover:text-[#D9483B]'
                            }`}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                            No
                          </button>
                        </div>
                      </div>

                      {currentVote === 'yes' && (
                        <p className="text-xs font-medium text-[#166534]">
                          Thanks for letting us know this guide helped.
                        </p>
                      )}
                      {currentVote === 'no' && (
                        <p className="text-xs font-medium text-[#524E73]">
                          Thanks for your feedback. Need more detail? Submit a question in the{' '}
                          <button
                            type="button"
                            onClick={scrollToContact}
                            className="font-semibold text-[#4338CA] underline"
                          >
                            Contact Support form
                          </button>{' '}
                          below.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Contact Support & My Support Requests */}
      <section
        ref={contactSectionRef}
        aria-labelledby="contact-support-heading"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12 scroll-mt-6"
      >
        {/* Contact Support Form */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E6E4F0] bg-white p-6">
          <div className="space-y-1 border-b border-[#F0EEF8] pb-4">
            <h2
              id="contact-support-heading"
              className="font-display text-xl font-bold text-[#1E1B4B]"
            >
              Contact Support
            </h2>
            <p className="text-sm text-[#524E73]">
              Describe an issue or question and save a tracked support request in your workspace.
            </p>
          </div>

          <div
            role="note"
            className="mt-4 rounded-xl border border-[#E6E4F0] bg-[#FAF9FD] px-4 py-3 text-xs leading-relaxed text-[#524E73]"
          >
            <strong className="font-semibold text-[#1E1B4B]">Local Demo Support Desk:</strong>{' '}
            Submitted requests are stored locally in your browser workspace and receive a reference
            number for tracking in My Support Requests. No emails or external administrator messages
            are sent.
          </div>

          {submittedConfirmation && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm text-[#166534]"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Support request saved locally with reference{' '}
                    <span className="font-mono font-bold">
                      {submittedConfirmation.referenceNumber}
                    </span>
                    .
                  </p>
                  <p className="text-xs text-[#15803D]">
                    Status: {submittedConfirmation.status}. Your request now appears under My
                    Support Requests on the right. (Stored as a local demo request — no external
                    email was sent.)
                  </p>
                </div>
              </div>
            </div>
          )}

          {fieldErrors.form && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-4 py-3 text-xs font-medium text-[#9A3429]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D9483B]" />
              <span>{fieldErrors.form}</span>
            </div>
          )}

          <form onSubmit={handleSubmitSupport} noValidate className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="support-full-name"
                  className="block text-xs font-semibold text-[#1E1B4B]"
                >
                  Full Name <span className="text-[#D9483B]">*</span>
                </label>
                <input
                  id="support-full-name"
                  type="text"
                  value={fullName}
                  maxLength={FIELD_LIMITS.SUPPORT_NAME_MAX}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) {
                      setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                    }
                  }}
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  className={`mt-1.5 min-h-[42px] w-full rounded-xl border px-3.5 py-2 text-sm text-[#1E1B4B] transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.fullName
                      ? 'border-[#D9483B] bg-[#FFF5F2] focus:border-[#D9483B] focus:ring-[#D9483B]/15'
                      : 'border-[#D7D4E7] bg-white focus:border-[#4338CA] focus:ring-[#4338CA]/15'
                  }`}
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-[#C43B2E]">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="support-email"
                  className="block text-xs font-semibold text-[#1E1B4B]"
                >
                  Email Address <span className="text-[#D9483B]">*</span>
                </label>
                <input
                  id="support-email"
                  type="email"
                  value={email}
                  maxLength={FIELD_LIMITS.SUPPORT_EMAIL_MAX}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="you@university.edu"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={`mt-1.5 min-h-[42px] w-full rounded-xl border px-3.5 py-2 text-sm text-[#1E1B4B] transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.email
                      ? 'border-[#D9483B] bg-[#FFF5F2] focus:border-[#D9483B] focus:ring-[#D9483B]/15'
                      : 'border-[#D7D4E7] bg-white focus:border-[#4338CA] focus:ring-[#4338CA]/15'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-[#C43B2E]">{fieldErrors.email}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="support-user-role"
                  className="block text-xs font-semibold text-[#1E1B4B]"
                >
                  User Role <span className="text-[#D9483B]">*</span>
                </label>
                <select
                  id="support-user-role"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as UserRole)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#D7D4E7] bg-white px-3.5 py-2 text-sm text-[#1E1B4B] focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15"
                >
                  <option value="student_founder">Student Founder</option>
                  <option value="entrepreneurship_mentor">Entrepreneurship Mentor</option>
                </select>
                {fieldErrors.userRole && (
                  <p className="mt-1 text-xs text-[#C43B2E]">{fieldErrors.userRole}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="support-category"
                  className="block text-xs font-semibold text-[#1E1B4B]"
                >
                  Issue Category <span className="text-[#D9483B]">*</span>
                </label>
                <select
                  id="support-category"
                  value={issueCategory}
                  onChange={(e) => {
                    setIssueCategory(e.target.value as SupportIssueCategory);
                    if (fieldErrors.category) {
                      setFieldErrors((prev) => ({ ...prev, category: undefined }));
                    }
                  }}
                  className={`mt-1.5 min-h-[42px] w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-[#1E1B4B] focus:outline-none focus:ring-2 ${
                    fieldErrors.category
                      ? 'border-[#D9483B] bg-[#FFF5F2] focus:border-[#D9483B] focus:ring-[#D9483B]/15'
                      : 'border-[#D7D4E7] focus:border-[#4338CA] focus:ring-[#4338CA]/15'
                  }`}
                >
                  {VALID_SUPPORT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <p className="mt-1 text-xs text-[#C43B2E]">{fieldErrors.category}</p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="support-subject"
                  className="block text-xs font-semibold text-[#1E1B4B]"
                >
                  Subject <span className="text-[#D9483B]">*</span>
                </label>
                <span className="text-[11px] text-[#6B688A] tabular-nums">
                  {subject.trim().length}/{FIELD_LIMITS.SUPPORT_SUBJECT_MAX}
                </span>
              </div>
              <input
                id="support-subject"
                type="text"
                value={subject}
                maxLength={FIELD_LIMITS.SUPPORT_SUBJECT_MAX}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) {
                    setFieldErrors((prev) => ({ ...prev, subject: undefined }));
                  }
                }}
                placeholder="Brief summary of your question or issue"
                aria-invalid={Boolean(fieldErrors.subject)}
                className={`mt-1.5 min-h-[42px] w-full rounded-xl border px-3.5 py-2 text-sm text-[#1E1B4B] transition-colors focus:outline-none focus:ring-2 ${
                  fieldErrors.subject
                    ? 'border-[#D9483B] bg-[#FFF5F2] focus:border-[#D9483B] focus:ring-[#D9483B]/15'
                    : 'border-[#D7D4E7] bg-white focus:border-[#4338CA] focus:ring-[#4338CA]/15'
                }`}
              />
              {fieldErrors.subject && (
                <p className="mt-1 text-xs text-[#C43B2E]">{fieldErrors.subject}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="support-description"
                  className="block text-xs font-semibold text-[#1E1B4B]"
                >
                  Detailed Description <span className="text-[#D9483B]">*</span>
                </label>
                <span className="text-[11px] text-[#6B688A] tabular-nums">
                  {description.trim().length}/{FIELD_LIMITS.SUPPORT_DESCRIPTION_MAX}
                </span>
              </div>
              <textarea
                id="support-description"
                rows={5}
                value={description}
                maxLength={FIELD_LIMITS.SUPPORT_DESCRIPTION_MAX}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (fieldErrors.description) {
                    setFieldErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                placeholder="Share what you were trying to do, which VentureCheck page you were on, and any details or error message you saw..."
                aria-invalid={Boolean(fieldErrors.description)}
                className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#1E1B4B] transition-colors focus:outline-none focus:ring-2 ${
                  fieldErrors.description
                    ? 'border-[#D9483B] bg-[#FFF5F2] focus:border-[#D9483B] focus:ring-[#D9483B]/15'
                    : 'border-[#D7D4E7] bg-white focus:border-[#4338CA] focus:ring-[#4338CA]/15'
                }`}
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs text-[#C43B2E]">{fieldErrors.description}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#6B688A]">
                All required fields are validated before saving to your account workspace.
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3730A3] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>

        {/* My Support Requests */}
        <div className="lg:col-span-5 flex flex-col rounded-2xl border border-[#E6E4F0] bg-white p-6">
          <div className="flex items-start justify-between gap-3 border-b border-[#F0EEF8] pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#1E1B4B]">
                My Support Requests
              </h2>
              <p className="mt-1 text-xs text-[#524E73]">
                Locally Stored Demo Requests for {session?.name ?? 'your account'}
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#4338CA] tabular-nums shrink-0">
              {supportRequests.length} total
            </span>
          </div>

          <div className="mt-4 flex-1 space-y-3">
            {supportRequests.length === 0 ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[#D7D4E7] bg-[#FAF9FD] p-6 text-center">
                <Inbox className="h-8 w-8 text-[#6B688A]" />
                <p className="mt-2.5 text-sm font-semibold text-[#1E1B4B]">
                  No support requests submitted yet
                </p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#524E73]">
                  Submit the Contact Support form on the left to log a question or technical issue
                  with a reference number.
                </p>
              </div>
            ) : (
              supportRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-[#E6E4F0] bg-[#FAF9FD] p-4 transition-colors hover:border-[#C7C3E6] hover:bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#4338CA] tabular-nums">
                      {req.referenceNumber}
                    </span>
                    <span className="font-semibold text-[#1E1B4B]">
                      Status: {req.status}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-display text-sm font-bold text-[#1E1B4B] line-clamp-1">
                    {req.subject}
                  </h3>

                  <p className="mt-1 text-xs text-[#524E73]">
                    {req.category}
                    <span aria-hidden="true" className="mx-1.5 text-[#9E9BB8]">
                      ·
                    </span>
                    <span className="tabular-nums">{formatShortDate(req.created_at)}</span>
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#ECEAF7] pt-2.5">
                    <span className="text-[11px] text-[#6B688A]">Saved locally (demo)</span>
                    <button
                      type="button"
                      onClick={() => setSelectedRequest(req)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:text-[#3730A3] whitespace-nowrap"
                    >
                      View Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <SupportRequestDetailModal
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
      />
    </div>
  );
}
