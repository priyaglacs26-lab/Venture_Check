import { AppRouteId, UserRole } from '../types/venture';

export type HelpCategoryId =
  | 'getting-started'
  | 'managing-ideas'
  | 'idea-validation'
  | 'ai-guidance'
  | 'mentor-support'
  | 'account-technical';

export type HelpRoleScope = 'both' | UserRole;

export interface HelpCategoryItem {
  id: HelpCategoryId;
  title: string;
  description: string;
  roleScope: HelpRoleScope;
  topics: string[];
  quickLinkLabel: string;
  quickLinkRoute: AppRouteId;
}

export interface HelpArticle {
  id: string;
  categoryId: HelpCategoryId;
  roleScope: HelpRoleScope;
  title: string;
  summary: string;
  steps: string[];
  keywords: string[];
  actionLabel?: string;
  actionRoute?: AppRouteId;
}

export interface HelpFaqItem {
  id: string;
  categoryId: HelpCategoryId;
  roleScope: HelpRoleScope;
  question: string;
  answer: string;
  keywords: string[];
}

export const HELP_CATEGORIES: HelpCategoryItem[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    description:
      'Learn how to create your VentureCheck account, sign in with the right role, explore guest access, and navigate your workspace.',
    roleScope: 'both',
    topics: [
      'How to create an account',
      'How to log in as a Student Founder or Mentor',
      'How to use guest access',
      'How to navigate VentureCheck',
    ],
    quickLinkLabel: 'Open Dashboard',
    quickLinkRoute: 'dashboard',
  },
  {
    id: 'managing-ideas',
    title: 'Managing Startup Ideas',
    description:
      'Capture new concepts on Idea Canvas, edit or delete saved records, organize multiple ideas, and share them with mentors.',
    roleScope: 'student_founder',
    topics: [
      'How to create a startup idea',
      'How to edit or delete an idea',
      'How to manage multiple ideas',
      'How to share ideas with mentors',
    ],
    quickLinkLabel: 'Go to My Ideas',
    quickLinkRoute: 'my-ideas',
  },
  {
    id: 'idea-validation',
    title: 'Idea Validation',
    description:
      'Turn guesses into evidence by listing high-risk assumptions, preparing customer interview questions, and recording experiment outcomes.',
    roleScope: 'student_founder',
    topics: [
      'What are assumptions and why they matter',
      'How to write high-risk assumptions',
      'How to prepare customer interview questions',
      'How to plan and record experiments',
      'How to interpret experiment results',
    ],
    quickLinkLabel: 'Open Experiments',
    quickLinkRoute: 'experiments',
  },
  {
    id: 'ai-guidance',
    title: 'AI-Assisted Guidance',
    description:
      'Use Ask VentureCheck and inline AI suggestions grounded in your saved startup records, while keeping real-world validation in charge.',
    roleScope: 'student_founder',
    topics: [
      'How Ask VentureCheck works',
      'Generating assumption suggestions',
      'Generating interview questions',
      'Getting experiment recommendations',
      'Why AI suggestions should still be validated',
    ],
    quickLinkLabel: 'Try on Idea Canvas',
    quickLinkRoute: 'idea-canvas',
  },
  {
    id: 'mentor-support',
    title: 'Mentor Support',
    description:
      'Understand how Entrepreneurship Mentors browse shared ideas, review validation evidence, write feedback, and guide student founders.',
    roleScope: 'both',
    topics: [
      'How mentors access shared ideas',
      'How to review an idea',
      'How to provide constructive feedback',
      'How founders view mentor feedback',
    ],
    quickLinkLabel: 'View Mentor Workspace',
    quickLinkRoute: 'shared-ideas',
  },
  {
    id: 'account-technical',
    title: 'Account & Technical Issues',
    description:
      'Update your profile, manage your account password, understand browser storage vs guest sessions, and fix common validation errors.',
    roleScope: 'both',
    topics: [
      'How to edit profile information',
      'How to update account settings',
      'What happens when logging out',
      'How saved records are stored',
      'Troubleshooting common errors',
    ],
    quickLinkLabel: 'Open Profile',
    quickLinkRoute: 'profile',
  },
];

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'gs-create-account',
    categoryId: 'getting-started',
    roleScope: 'both',
    title: 'How to create an account & choose your role',
    summary:
      'Register in seconds using your name, email address, password, and role selection.',
    steps: [
      'On the welcome screen, click Sign Up.',
      'Select your role: Student Founder (to create and validate ideas) or Entrepreneurship Mentor (to review shared ideas and provide feedback).',
      'Enter your full name, a valid email address, and a password of at least 6 characters, then submit.',
      'Your registered account is stored in browser localStorage so your ideas and validation records persist across reloads on this browser.',
    ],
    keywords: ['signup', 'register', 'account', 'role', 'founder', 'mentor', 'create'],
    actionLabel: 'View Profile',
    actionRoute: 'profile',
  },
  {
    id: 'gs-login-roles',
    categoryId: 'getting-started',
    roleScope: 'both',
    title: 'Logging in as a Student Founder or Entrepreneurship Mentor',
    summary:
      'Sign back in using the same email, password, and role you registered with.',
    steps: [
      'Choose Log In on the welcome screen.',
      'Select the exact role attached to your account (Student Founder or Entrepreneurship Mentor). VentureCheck checks role matching to keep founder and mentor workspaces separate.',
      'Enter your registered email and password to open your role-specific dashboard.',
    ],
    keywords: ['login', 'sign in', 'password', 'role mismatch', 'founder', 'mentor'],
  },
  {
    id: 'gs-guest-access',
    categoryId: 'getting-started',
    roleScope: 'both',
    title: 'Using Guest Access safely',
    summary:
      'Explore VentureCheck without creating an account using temporary session storage.',
    steps: [
      'Click Continue as Guest on the welcome screen and pick Student Founder or Entrepreneurship Mentor.',
      'Guest Mode saves data only in temporary browser sessionStorage, kept completely separate from registered accounts.',
      'Signing out or closing the browser session clears temporary guest data, so register an account before creating ideas you want to keep.',
    ],
    keywords: ['guest', 'temporary', 'sessionstorage', 'demo', 'explore'],
  },
  {
    id: 'gs-navigate',
    categoryId: 'getting-started',
    roleScope: 'both',
    title: 'How to navigate VentureCheck',
    summary:
      'Use the left sidebar and top bar to move quickly between your core workspace pages.',
    steps: [
      'Student Founders have access to Dashboard, My Ideas, Idea Canvas, Assumptions, Interview Plan, Experiments, Profile, and Help & Support.',
      'Entrepreneurship Mentors see Mentor Dashboard, Shared Ideas, Feedback, Profile, and Help & Support.',
      'Use the search bar or quick action cards on your Dashboard to jump straight to any active idea or review task.',
    ],
    keywords: ['navigate', 'sidebar', 'menu', 'dashboard', 'pages', 'routes'],
    actionLabel: 'Go to Dashboard',
    actionRoute: 'dashboard',
  },
  {
    id: 'mi-create-idea',
    categoryId: 'managing-ideas',
    roleScope: 'student_founder',
    title: 'How to create a startup idea',
    summary:
      'Document your title, target audience, problem statement, and proposed solution on Idea Canvas.',
    steps: [
      'Open Idea Canvas or click New Idea from Dashboard or My Ideas.',
      'Fill in all four core fields: Idea Title, Target Audience, Problem Statement, and Proposed Solution.',
      'Toggle Share with Mentors on if you are ready for Entrepreneurship Mentors to inspect your idea, then save.',
    ],
    keywords: ['create idea', 'idea canvas', 'new idea', 'target audience', 'problem', 'solution'],
    actionLabel: 'Open Idea Canvas',
    actionRoute: 'idea-canvas',
  },
  {
    id: 'mi-edit-delete-multiple',
    categoryId: 'managing-ideas',
    roleScope: 'student_founder',
    title: 'Editing, deleting, and managing multiple ideas',
    summary:
      'Compare ideas, update problem/solution drafts as you learn, or clean up discarded concepts.',
    steps: [
      'Open My Ideas to view all your ideas with real counts of linked assumptions, interview questions, experiments, and validation progress.',
      'Search by title, audience, or problem keywords and filter by sharing or review status.',
      'Open any idea to edit its details on Idea Canvas, or use Delete to remove the idea along with its linked assumptions, interviews, and experiments.',
    ],
    keywords: ['edit idea', 'delete idea', 'multiple ideas', 'my ideas', 'search', 'filter'],
    actionLabel: 'Go to My Ideas',
    actionRoute: 'my-ideas',
  },
  {
    id: 'mi-share-mentors',
    categoryId: 'managing-ideas',
    roleScope: 'student_founder',
    title: 'Sharing ideas with Entrepreneurship Mentors',
    summary:
      'Control mentor visibility per idea from Idea Canvas, My Ideas, or Idea Details.',
    steps: [
      'Turn on Share with Mentors when creating or editing an idea, or toggle sharing directly on My Ideas.',
      'Once shared, Entrepreneurship Mentors logged in on this workspace can view the idea, read your assumptions, interview questions, and experiments, and submit feedback.',
      'You can stop sharing an idea at any time using the same toggle.',
    ],
    keywords: ['share', 'mentors', 'visibility', 'review', 'pending review'],
    actionLabel: 'Manage Sharing in My Ideas',
    actionRoute: 'my-ideas',
  },
  {
    id: 'iv-assumptions',
    categoryId: 'idea-validation',
    roleScope: 'student_founder',
    title: 'Writing and prioritizing high-risk assumptions',
    summary:
      'Identify the riskiest beliefs behind your startup before spending time building.',
    steps: [
      'Open Assumptions and pick the startup idea you are evaluating.',
      'Write a clear, specific assumption (for example: "First-year students miss deadline reminders because LMS emails get buried").',
      'Assign a Risk Level (High, Medium, or Low). Focus first on High-risk assumptions that would break the idea if proven false.',
    ],
    keywords: ['assumptions', 'high risk', 'low', 'medium', 'risky', 'desirability'],
    actionLabel: 'Go to Assumptions',
    actionRoute: 'assumptions',
  },
  {
    id: 'iv-interviews',
    categoryId: 'idea-validation',
    roleScope: 'student_founder',
    title: 'Preparing customer interview questions',
    summary:
      'Design open-ended discovery questions and track which ones you have asked.',
    steps: [
      'Open Interview Plan and select your startup idea.',
      'Add non-leading questions across categories like Problem Understanding, Current Behaviour, Existing Alternatives, Customer Needs, and Solution Feedback.',
      'Reorder questions into a natural conversation sequence and mark questions as Asked as you complete real interviews.',
    ],
    keywords: ['interview', 'questions', 'customer discovery', 'sequence', 'asked'],
    actionLabel: 'Open Interview Plan',
    actionRoute: 'interview-plan',
  },
  {
    id: 'iv-experiments',
    categoryId: 'idea-validation',
    roleScope: 'student_founder',
    title: 'Planning experiments & interpreting results',
    summary:
      'Test a single assumption with a clear hypothesis, method, and honest outcome.',
    steps: [
      'Open Experiments and create an experiment linked to an assumption you want to test.',
      'Define the Experiment Title, a testable Hypothesis, and the Method (such as a landing page test, prototype walkthrough, or concierge pilot).',
      'After running the test, update the status to Completed, record the actual Result and Learnings, and set whether the evidence Supports Hypothesis, Challenges Hypothesis, or is Inconclusive.',
    ],
    keywords: ['experiments', 'hypothesis', 'method', 'result', 'supports', 'challenges'],
    actionLabel: 'Go to Experiments',
    actionRoute: 'experiments',
  },
  {
    id: 'ai-ask-venturecheck',
    categoryId: 'ai-guidance',
    roleScope: 'student_founder',
    title: 'How Ask VentureCheck works with your saved records',
    summary:
      'Get tailored guidance, missing-detail checks, and suggestions based on your active idea.',
    steps: [
      'Whenever you open an idea across Dashboard, My Ideas, Idea Canvas, Assumptions, Interview Plan, or Experiments, VentureCheck summarizes its completeness and validation stage.',
      'Use Ask VentureCheck or the AI Generate buttons to request suggestions tailored to your exact title, audience, problem, solution, and existing records.',
      'Live AI responses are generated through the built-in server AI endpoint when configured; if the AI service is temporarily unavailable, VentureCheck shows a clear notice.',
    ],
    keywords: ['ai', 'ask venturecheck', 'gemini', 'guidance', 'suggestions', 'generate'],
    actionLabel: 'Open Dashboard Guidance',
    actionRoute: 'dashboard',
  },
  {
    id: 'ai-validate-outputs',
    categoryId: 'ai-guidance',
    roleScope: 'student_founder',
    title: 'Why AI suggestions still need real-world validation',
    summary:
      'AI can speed up brainstorming, but only real customers can prove your startup solves a real problem.',
    steps: [
      'Treat AI-suggested assumptions, interview questions, and experiment plans as starting drafts—not proof.',
      'Review and edit any suggestion before saving it so it accurately matches your real target users.',
      'Test high-risk assumptions with real interviews and small experiments before building a full product.',
    ],
    keywords: ['ai validation', 'verify', 'drafts', 'real customers', 'assumptions'],
  },
  {
    id: 'ms-mentor-workflow',
    categoryId: 'mentor-support',
    roleScope: 'entrepreneurship_mentor',
    title: 'Accessing shared ideas & conducting a structured review',
    summary:
      'Find founder ideas shared for review and inspect their validation evidence in one place.',
    steps: [
      'Open Mentor Dashboard or Shared Ideas to see all student startup ideas marked as shared with mentors.',
      'Filter between Pending Review and Reviewed, or search by idea title, target audience, or founder name.',
      'Click Review Idea to inspect the problem statement, proposed solution, assumptions, interview plan, and experiments side by side.',
    ],
    keywords: ['mentor', 'shared ideas', 'review', 'pending review', 'feedback'],
    actionLabel: 'Browse Shared Ideas',
    actionRoute: 'shared-ideas',
  },
  {
    id: 'ms-give-and-view-feedback',
    categoryId: 'mentor-support',
    roleScope: 'both',
    title: 'Providing constructive feedback & viewing mentor notes',
    summary:
      'How mentors submit categorized feedback and how student founders read it.',
    steps: [
      'Mentors: On the Mentor Review page, enter a feedback Title, choose a category (such as Problem Validation, Assumptions, or Experiments), write actionable advice, and submit.',
      'Submitting feedback automatically updates the idea review status to Reviewed and logs an activity notification.',
      'Student Founders: Open any shared idea on My Ideas or Idea Details to read all mentor feedback organized alongside your validation progress.',
    ],
    keywords: ['mentor feedback', 'constructive', 'reviewed', 'founder', 'comments'],
    actionLabel: 'Open Feedback Page',
    actionRoute: 'feedback',
  },
  {
    id: 'at-profile-settings',
    categoryId: 'account-technical',
    roleScope: 'both',
    title: 'Editing your profile & updating password settings',
    summary:
      'Customize your display name, avatar, bio, interests, goals, and password.',
    steps: [
      'Navigate to Profile from the sidebar or top bar.',
      'Click Edit Profile to update your full name, choose an avatar preset or upload an image (up to 512 KB), and add your bio, area of interest, or college/organization.',
      'Registered users can also change their password under Account Security on the Profile page (Guest users do not have a registered password).',
    ],
    keywords: ['profile', 'avatar', 'bio', 'password', 'settings', 'edit profile'],
    actionLabel: 'Go to Profile',
    actionRoute: 'profile',
  },
  {
    id: 'at-storage-logout-errors',
    categoryId: 'account-technical',
    roleScope: 'both',
    title: 'Data storage, logging out, and fixing common validation errors',
    summary:
      'Understand where VentureCheck keeps records and why forms show validation notices.',
    steps: [
      'Registered accounts persist data in your current browser’s localStorage (`venturecheck_store_v1`), keeping records when you log out and log back in on the same browser.',
      'Guest Mode uses isolated sessionStorage, which clears when you log out or end the browser session.',
      'If a form refuses to save, look for field-specific messages (such as blank required fields, duplicate assumptions, invalid email addresses, or character limits) and adjust the highlighted input.',
    ],
    keywords: ['storage', 'localstorage', 'logout', 'error', 'validation', 'lost data'],
  },
];

export const HELP_FAQS: HelpFaqItem[] = [
  {
    id: 'faq-guest-vs-registered',
    categoryId: 'getting-started',
    roleScope: 'both',
    question: 'What is the difference between Guest Mode and a Registered Account?',
    answer:
      'Guest Mode lets you try VentureCheck immediately without signing up, storing data temporarily in sessionStorage. When you exit Guest Mode or close your browser session, guest records are cleared. Registered accounts save your ideas, validation work, profile, and support requests in browser localStorage so they stay available across refreshes and logins on the same browser.',
    keywords: ['guest', 'registered', 'difference', 'sessionstorage', 'localstorage', 'saved'],
  },
  {
    id: 'faq-role-separation',
    categoryId: 'getting-started',
    roleScope: 'both',
    question: 'Can I switch between Student Founder and Entrepreneurship Mentor on one account?',
    answer:
      'Each registered account has a fixed role chosen during Sign Up (Student Founder or Entrepreneurship Mentor). To use the other role, log out and either register a separate account or enter Guest Mode as that role.',
    keywords: ['role', 'switch', 'founder', 'mentor', 'login'],
  },
  {
    id: 'faq-share-idea-visibility',
    categoryId: 'managing-ideas',
    roleScope: 'student_founder',
    question: 'Can mentors edit or delete my startup idea when I share it?',
    answer:
      'No. Sharing an idea only grants Entrepreneurship Mentors read access to review your idea, assumptions, interview questions, and experiments and submit feedback. Only you, the Student Founder who created the idea, can edit or delete it.',
    keywords: ['share', 'mentor', 'edit', 'delete', 'permissions', 'privacy'],
  },
  {
    id: 'faq-delete-idea-cascade',
    categoryId: 'managing-ideas',
    roleScope: 'student_founder',
    question: 'What happens when I delete a startup idea?',
    answer:
      'Deleting an idea permanently removes that idea along with all assumptions, interview questions, experiments, and mentor feedback linked to it. VentureCheck asks for confirmation before deleting so you do not remove work accidentally.',
    keywords: ['delete', 'remove', 'linked records', 'assumptions', 'experiments'],
  },
  {
    id: 'faq-assumption-vs-experiment',
    categoryId: 'idea-validation',
    roleScope: 'student_founder',
    question: 'What is the difference between an Assumption and an Experiment?',
    answer:
      'An assumption is an untested belief that must be true for your startup idea to succeed (for example, "Students are willing to pay $5/month for study reminders"). An experiment is a small, practical test you design with a hypothesis, method, and recorded outcome to check whether real evidence supports or challenges that assumption.',
    keywords: ['assumption', 'assumptions', 'experiment', 'difference', 'hypothesis', 'test'],
  },
  {
    id: 'faq-high-risk-assumptions',
    categoryId: 'idea-validation',
    roleScope: 'student_founder',
    question: 'Which assumptions should I mark as High Risk and test first?',
    answer:
      'Mark an assumption as High Risk if your startup idea would fail or become pointless if that belief turns out to be wrong—such as whether your target audience actually experiences the problem urgently enough to switch from existing alternatives. Test high-risk assumptions first through customer interviews and small experiments.',
    keywords: ['high', 'risk', 'high-risk', 'assumption', 'assumptions', 'prioritize', 'test first'],
  },
  {
    id: 'faq-validation-progress',
    categoryId: 'idea-validation',
    roleScope: 'student_founder',
    question: 'How is my validation progress calculated on My Ideas?',
    answer:
      'Validation progress reflects the actual saved records for each idea—specifically whether your idea canvas is complete and how many assumptions, interview questions (including ones marked Asked), and experiments (including completed tests) you have added.',
    keywords: ['validation progress', 'percentage', 'score', 'counts', 'my ideas'],
  },
  {
    id: 'faq-ai-reliability',
    categoryId: 'ai-guidance',
    roleScope: 'student_founder',
    question: 'Do AI suggestions replace customer interviews and experiments?',
    answer:
      'No. VentureCheck’s AI features (Ask VentureCheck and inline suggestion generators) use your saved idea context to brainstorm sharper assumptions, non-leading interview questions, and practical experiments. AI cannot know how real customers actually behave—you still need real conversations and experiments to validate the idea.',
    keywords: ['ai', 'replace', 'interviews', 'experiments', 'accurate', 'validate'],
  },
  {
    id: 'faq-ai-unavailable',
    categoryId: 'ai-guidance',
    roleScope: 'both',
    question: 'What happens if the AI service is not configured or temporarily unavailable?',
    answer:
      'All core VentureCheck modules—Idea Canvas, Assumptions, Interview Plan, Experiments, Mentor Review, Feedback, Profile, and Help & Support—continue working normally offline/locally. If an AI request cannot reach the server AI service, VentureCheck displays an explicit notice so you can keep editing your records manually.',
    keywords: ['ai error', 'unavailable', 'api key', 'offline', 'ask venturecheck'],
  },
  {
    id: 'faq-mentor-how-review',
    categoryId: 'mentor-support',
    roleScope: 'entrepreneurship_mentor',
    question: 'Why don’t I see any startup ideas on Shared Ideas?',
    answer:
      'Mentors only see ideas where a Student Founder has turned on "Share with Mentors". Also remember that registered users and Guest Mode sessions store ideas separately—a guest mentor only sees ideas in that temporary guest session.',
    keywords: ['mentor', 'empty', 'no shared ideas', 'missing', 'share'],
  },
  {
    id: 'faq-mentor-edit-feedback',
    categoryId: 'mentor-support',
    roleScope: 'entrepreneurship_mentor',
    question: 'Can I edit or remove mentor feedback after submitting it?',
    answer:
      'Yes. You can update or delete any feedback entry you submitted from the Feedback page or directly on the idea’s Mentor Review page.',
    keywords: ['feedback', 'edit', 'delete', 'mentor', 'review'],
  },
  {
    id: 'faq-support-demo-notice',
    categoryId: 'account-technical',
    roleScope: 'both',
    question: 'Are Contact Support requests sent to an email inbox or external helpdesk?',
    answer:
      'No. Support requests submitted in VentureCheck are stored locally inside your browser workspace as demo support records with a unique reference number so you can track them in My Support Requests. They are not transmitted over email or reviewed by external administrators.',
    keywords: ['support request', 'email', 'demo', 'ticket', 'admin', 'contact'],
  },
  {
    id: 'faq-data-persistence',
    categoryId: 'account-technical',
    roleScope: 'both',
    question: 'Will my data stay saved if I refresh the browser?',
    answer:
      'For registered accounts, yes—all ideas, validation work, mentor feedback, profile updates, and support requests are saved in browser localStorage and restored after refreshing on the same browser and device. Clearing site storage or switching to another browser/device will not carry local browser records over.',
    keywords: ['refresh', 'browser', 'save', 'persist', 'localstorage', 'lost'],
  },
];

export function matchesSearchQuery(query: string, fields: string[]): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const haystack = fields.join(' ').toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export function searchHelpContent(
  query: string,
  categoryFilter: HelpCategoryId | 'all' = 'all',
): {
  categories: HelpCategoryItem[];
  articles: HelpArticle[];
  faqs: HelpFaqItem[];
} {
  const cleanQuery = query.trim();

  const categories = HELP_CATEGORIES.filter((cat) => {
    if (categoryFilter !== 'all' && cat.id !== categoryFilter) return false;
    if (!cleanQuery) return true;
    return matchesSearchQuery(cleanQuery, [cat.title, cat.description, ...cat.topics]);
  });

  const articles = HELP_ARTICLES.filter((article) => {
    if (categoryFilter !== 'all' && article.categoryId !== categoryFilter) return false;
    if (!cleanQuery) return true;
    return matchesSearchQuery(cleanQuery, [
      article.title,
      article.summary,
      ...article.steps,
      ...article.keywords,
    ]);
  });

  const faqs = HELP_FAQS.filter((faq) => {
    if (categoryFilter !== 'all' && faq.categoryId !== categoryFilter) return false;
    if (!cleanQuery) return true;
    return matchesSearchQuery(cleanQuery, [faq.question, faq.answer, ...faq.keywords]);
  });

  return { categories, articles, faqs };
}
