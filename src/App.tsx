import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { VentureProvider, useVenture } from './context/VentureContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopNav } from './components/layout/TopNav';
import { WelcomeSection } from './components/dashboard/WelcomeSection';
import { StatsCards } from './components/dashboard/StatsCards';
import { MyIdeasSection } from './components/dashboard/MyIdeasSection';
import { QuickActions } from './components/dashboard/QuickActions';
import { IdeaFormModal } from './components/modals/IdeaFormModal';
import { ViewIdeaModal } from './components/modals/ViewIdeaModal';
import { DeleteConfirmModal } from './components/modals/DeleteConfirmModal';
import { PlaceholderPage } from './components/pages/PlaceholderPage';
import { IdeaCanvasPage } from './components/pages/IdeaCanvasPage';
import { MyIdeasPage } from './components/pages/MyIdeasPage';
import { IdeaDetailsPage } from './components/pages/IdeaDetailsPage';
import { AssumptionsPage } from './components/pages/AssumptionsPage';
import { InterviewPlanPage } from './components/pages/InterviewPlanPage';
import { ExperimentsPage } from './components/pages/ExperimentsPage';
import { SharedIdeasPage } from './components/pages/SharedIdeasPage';
import { MentorIdeaReviewPage } from './components/pages/MentorIdeaReviewPage';
import { MentorFeedbackPage } from './components/pages/MentorFeedbackPage';
import { ProfilePage } from './components/pages/ProfilePage';
import { HelpSupportPage } from './components/pages/HelpSupportPage';
import { DemoSessionGate } from './components/auth/DemoSessionGate';
import { DashboardGuidanceSection } from './components/guidance/IdeaGuidanceWidgets';

function VentureShell() {
  const {
    session,
    activeRoute,
    accessNotice,
    clearAccessNotice,
    workspaceNotice,
    clearWorkspaceNotice,
    logout,
  } = useVenture();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  if (!session) {
    return <DemoSessionGate />;
  }

  const isMentor = session.role === 'entrepreneurship_mentor';

  const renderMainContent = () => {
    if (activeRoute === 'dashboard') {
      return (
        <div className="space-y-8">
          <WelcomeSection />
          <StatsCards />
          {!isMentor && <DashboardGuidanceSection />}
          <MyIdeasSection />
          <QuickActions />
        </div>
      );
    }

    if (isMentor) {
      if (activeRoute === 'shared-ideas') return <SharedIdeasPage />;
      if (activeRoute === 'mentor-review') return <MentorIdeaReviewPage />;
      if (activeRoute === 'feedback') return <MentorFeedbackPage />;
      if (activeRoute === 'profile') return <ProfilePage />;
      if (activeRoute === 'help') return <HelpSupportPage />;
      return (
        <div className="space-y-8">
          <WelcomeSection />
          <StatsCards />
          <MyIdeasSection />
          <QuickActions />
        </div>
      );
    }

    if (activeRoute === 'my-ideas') return <MyIdeasPage />;
    if (activeRoute === 'idea-details') return <IdeaDetailsPage />;
    if (activeRoute === 'idea-canvas') return <IdeaCanvasPage />;
    if (activeRoute === 'assumptions') return <AssumptionsPage />;
    if (activeRoute === 'interview-plan') return <InterviewPlanPage />;
    if (activeRoute === 'experiments') return <ExperimentsPage />;
    if (activeRoute === 'profile') return <ProfilePage />;
    if (activeRoute === 'help') return <HelpSupportPage />;
    return <PlaceholderPage />;
  };

  return (
    <div className="min-h-screen bg-[#F6F5FB] text-[#1E1B4B]">
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <TopNav onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)} />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-5">
            {accessNotice && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-xl border border-[#F4C7BF] bg-[#FFF5F2] px-4 py-3 text-sm text-[#9A3429]"
              >
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D9483B]" />
                  <span>{accessNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={clearAccessNotice}
                  aria-label="Dismiss access notice"
                  className="rounded-lg p-1 text-[#9A3429] hover:bg-[#FFE8E2]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {workspaceNotice && (
              <div
                role={workspaceNotice.type === 'error' ? 'alert' : 'status'}
                className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                  workspaceNotice.type === 'error'
                    ? 'border-[#F4C7BF] bg-[#FFF5F2] text-[#9A3429]'
                    : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {workspaceNotice.type === 'error' ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D9483B]" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  )}
                  <span className="font-medium">{workspaceNotice.message}</span>
                </div>
                <button
                  type="button"
                  onClick={clearWorkspaceNotice}
                  aria-label="Dismiss workspace notification"
                  className={`rounded-lg p-1 ${
                    workspaceNotice.type === 'error'
                      ? 'text-[#9A3429] hover:bg-[#FFE8E2]'
                      : 'text-[#15803D] hover:bg-[#DCFCE7]'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {session.accountType === 'guest' && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F3D7B6] bg-[#FFF8F0] px-4 py-2.5 text-xs text-[#7A4414]"
              >
                <span>
                  <strong className="font-semibold text-[#5C310C]">Guest Mode:</strong> Your data is
                  stored in a temporary guest session separate from registered accounts and may not
                  be permanently saved.
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="font-semibold text-[#9A3412] underline hover:text-[#5C310C] whitespace-nowrap shrink-0"
                >
                  Exit Guest & Sign Up
                </button>
              </div>
            )}

            {renderMainContent()}
          </div>
        </main>
      </div>

      {/* Idea CRUD & Inspection Modals (Founder) */}
      {!isMentor && (
        <>
          <IdeaFormModal />
          <ViewIdeaModal />
          <DeleteConfirmModal />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <VentureProvider>
      <VentureShell />
    </VentureProvider>
  );
}
