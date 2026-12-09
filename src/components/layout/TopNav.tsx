import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, LogOut, Menu, User } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { formatRoleLabel } from '../../services/storage';
import { UserAvatar } from '../common/UserAvatar';

interface TopNavProps {
  onOpenMobileSidebar: () => void;
}

export function TopNav({ onOpenMobileSidebar }: TopNavProps) {
  const {
    session,
    store,
    userProfile,
    markAllNotificationsRead,
    openViewIdeaModal,
    navigateTo,
    logout,
  } = useVenture();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsNotifOpen(false);
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  if (!session) return null;

  const isMentor = session.role === 'entrepreneurship_mentor';
  const sharedIdeaIds = new Set(
    store.ideas
      .filter((idea) => Boolean(idea.shared_with_mentors || idea.sharedWithMentor))
      .map((idea) => idea.id),
  );
  const founderIdeaIds = new Set(
    store.ideas
      .filter((idea) => idea.ownerId === session.id)
      .map((idea) => idea.id),
  );

  const visibleNotifications = store.notifications.filter((item) => {
    if (item.userId && item.userId !== session.id) {
      return false;
    }
    if (!item.ideaId) {
      return item.userId === session.id;
    }
    return isMentor ? sharedIdeaIds.has(item.ideaId) : founderIdeaIds.has(item.ideaId);
  });

  const visibleUnreadCount = visibleNotifications.filter((n) => !n.read).length;

  const isGuest = session.accountType === 'guest';
  const roleLabel = formatRoleLabel(session.role);
  const accountTypeLabel = isGuest ? 'Guest Access' : 'Registered Account';

  const handleToggleNotifications = () => {
    const nextState = !isNotifOpen;
    setIsNotifOpen(nextState);
    setIsProfileOpen(false);
    if (nextState && visibleUnreadCount > 0) {
      markAllNotificationsRead();
    }
  };

  const handleToggleProfile = () => {
    setIsProfileOpen((prev) => !prev);
    setIsNotifOpen(false);
  };

  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-[#E6E4F0] bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
      {/* Left: Mobile menu button + Welcome message with User Name and Role */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#524E73] hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="truncate font-semibold text-[#1E1B4B]">
            Welcome, {session.name}
          </span>
          <span className="hidden sm:inline text-[#C9C5DF]" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline whitespace-nowrap text-[#6B688A]">
            {roleLabel}
          </span>
          {isGuest && (
            <>
              <span className="hidden md:inline text-[#C9C5DF]" aria-hidden="true">
                ·
              </span>
              <span className="hidden md:inline whitespace-nowrap text-xs font-medium text-[#B45309]">
                Guest Mode
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right: Notification Icon + Profile Menu (with Logout) */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={handleToggleNotifications}
            aria-label="View notifications"
            aria-expanded={isNotifOpen}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#524E73] transition-colors hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] active:scale-[0.97]"
          >
            <Bell className="h-4.5 w-4.5" />
            {visibleUnreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97362] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                {visibleUnreadCount > 9 ? '9+' : visibleUnreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div
              role="region"
              aria-label="Notifications"
              className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#E6E4F0] bg-white shadow-[0_12px_32px_-8px_rgba(30,27,75,0.14)]"
            >
              <div className="flex items-center justify-between border-b border-[#ECEAF4] px-4 py-3">
                <h3 className="text-sm font-semibold text-[#1E1B4B]">Notifications</h3>
                <span className="text-xs text-[#6B688A] tabular-nums">
                  {visibleNotifications.length} total
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#F1EFF8]">
                {visibleNotifications.length === 0 ? (
                  <div className="px-4 py-6 text-center">
                    <p className="text-sm text-[#524E73]">No notifications yet.</p>
                    <p className="mt-1 text-xs text-[#8480A3]">
                      {isMentor
                        ? 'Activity from shared ideas and submitted feedback will appear here.'
                        : 'Activity from creating or updating ideas will appear here.'}
                    </p>
                  </div>
                ) : (
                  visibleNotifications.map((item) => {
                    const canOpenIdea = Boolean(
                      item.ideaId &&
                        (isMentor
                          ? sharedIdeaIds.has(item.ideaId)
                          : founderIdeaIds.has(item.ideaId)),
                    );

                    if (canOpenIdea && item.ideaId) {
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            openViewIdeaModal(item.ideaId as string);
                            setIsNotifOpen(false);
                          }}
                          className="block w-full px-4 py-3 text-left transition-colors hover:bg-[#F6F5FB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4338CA]"
                        >
                          <p className="text-sm text-[#312E59] leading-snug">{item.message}</p>
                          <p className="mt-1 text-xs text-[#8480A3] tabular-nums">
                            {formatTimestamp(item.createdAt)}
                          </p>
                        </button>
                      );
                    }

                    return (
                      <div key={item.id} className="px-4 py-3">
                        <p className="text-sm text-[#312E59] leading-snug">{item.message}</p>
                        <p className="mt-1 text-xs text-[#8480A3] tabular-nums">
                          {formatTimestamp(item.createdAt)}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={handleToggleProfile}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            className="flex h-10 items-center gap-2.5 rounded-xl border border-[#E6E4F0] bg-white px-2.5 text-sm font-medium text-[#312E59] transition-colors hover:bg-[#F6F5FB] hover:text-[#1E1B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] active:scale-[0.99] whitespace-nowrap shrink-0"
          >
            <UserAvatar
              name={session.name}
              preset={userProfile.avatarPreset}
              customAvatarDataUrl={userProfile.customAvatarDataUrl}
              size="sm"
            />
            <span className="hidden md:inline max-w-[130px] truncate">{session.name}</span>
            <ChevronDown className="h-4 w-4 text-[#8480A3]" />
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-[#E6E4F0] bg-white py-1.5 shadow-[0_12px_32px_-8px_rgba(30,27,75,0.14)]"
            >
              <div className="border-b border-[#ECEAF4] px-4 py-3">
                <p className="text-sm font-semibold text-[#1E1B4B] truncate">{session.name}</p>
                <p className="mt-0.5 text-xs text-[#6B688A] truncate">{session.email}</p>
                <p className="mt-1 text-xs font-medium text-[#4338CA]">{roleLabel}</p>
                <p className="mt-0.5 text-[11px] font-medium text-[#6B688A]">{accountTypeLabel}</p>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    navigateTo('profile');
                    setIsProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-[#312E59] hover:bg-[#F6F5FB] hover:text-[#1E1B4B]"
                >
                  <User className="h-4 w-4 text-[#8480A3]" />
                  <span>Profile</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsProfileOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-[#D9483B] hover:bg-[#FFF1EE]"
                >
                  <LogOut className="h-4 w-4 text-[#E15B4C]" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
