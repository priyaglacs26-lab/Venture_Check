import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  Lightbulb,
  LayoutGrid,
  ShieldAlert,
  MessageSquareText,
  MessageSquareQuote,
  FlaskConical,
  Layers,
  ClipboardCheck,
  UserCircle,
  HelpCircle,
  X,
} from 'lucide-react';
import {
  MENTOR_NAVIGATION_ITEMS,
  NAVIGATION_ITEMS,
  useVenture,
} from '../../context/VentureContext';
import { AppRouteId, NavigationItem } from '../../types/venture';

interface SidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const ROUTE_ICONS: Record<AppRouteId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  'my-ideas': Lightbulb,
  'idea-details': Lightbulb,
  'idea-canvas': LayoutGrid,
  assumptions: ShieldAlert,
  'interview-plan': MessageSquareText,
  experiments: FlaskConical,
  'shared-ideas': Layers,
  'mentor-review': ClipboardCheck,
  feedback: MessageSquareQuote,
  profile: UserCircle,
  help: HelpCircle,
};

export function VentureLogoMark() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 30 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="30" height="30" rx="8" fill="#3730A3" />
      <path
        d="M9 15.5L13 19.5L21 11"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22.5" cy="7.5" r="2.2" fill="#FB923C" />
    </svg>
  );
}

export function Sidebar({ isMobileOpen, onCloseMobile }: SidebarProps) {
  const { session, activeRoute, navigateTo } = useVenture();
  const isMentor = session?.role === 'entrepreneurship_mentor';
  const navItems = isMentor ? MENTOR_NAVIGATION_ITEMS : NAVIGATION_ITEMS;

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const primaryItems = navItems.filter(
    (item) => item.id !== 'profile' && item.id !== 'help',
  );
  const secondaryItems = navItems.filter(
    (item) => item.id === 'profile' || item.id === 'help',
  );

  const handleSelect = (routeId: AppRouteId) => {
    navigateTo(routeId);
    onCloseMobile();
  };

  const renderNavItem = (item: NavigationItem) => {
    const Icon = ROUTE_ICONS[item.id];
    const isActive =
      activeRoute === item.id ||
      (item.id === 'shared-ideas' && activeRoute === 'mentor-review') ||
      (item.id === 'my-ideas' && activeRoute === 'idea-details');

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelect(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] active:scale-[0.99] ${
          isActive
            ? 'bg-[#EEF2FF] text-[#3730A3] font-semibold'
            : 'text-[#524E73] hover:bg-[#F6F5FB] hover:text-[#1E1B4B]'
        }`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors duration-150 ${
            isActive ? 'text-[#4338CA]' : 'text-[#8480A3] group-hover:text-[#3730A3]'
          }`}
        />
        <span className="truncate whitespace-nowrap">{item.label}</span>
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E6E4F0]">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#E6E4F0]">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] rounded-lg py-1"
        >
          <VentureLogoMark />
          <span className="font-display text-lg font-bold tracking-tight text-[#1E1B4B] whitespace-nowrap shrink-0">
            VentureCheck
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg text-[#6B688A] hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3.5 py-5">
        <div className="space-y-1">{primaryItems.map(renderNavItem)}</div>

        <div className="my-5 border-t border-[#ECEAF4]" />

        <div className="space-y-1">{secondaryItems.map(renderNavItem)}</div>
      </nav>

      {/* Quiet Footer */}
      <div className="border-t border-[#ECEAF4] px-5 py-3.5">
        <p className="text-xs text-[#8480A3] whitespace-nowrap">
          {isMentor ? 'Entrepreneurship Mentor Workspace' : 'Startup Idea Validator'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
