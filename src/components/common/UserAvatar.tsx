import React from 'react';
import {
  Award,
  Compass,
  Lightbulb,
  Rocket,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { AvatarPresetId } from '../../types/venture';

export interface AvatarPresetMeta {
  id: AvatarPresetId;
  label: string;
  bgClass: string;
  textClass: string;
  ringClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const AVATAR_PRESETS: AvatarPresetMeta[] = [
  {
    id: 'indigo_compass',
    label: 'Indigo Compass',
    bgClass: 'bg-[#EEF2FF]',
    textClass: 'text-[#3730A3]',
    ringClass: 'ring-[#4338CA]',
    icon: Compass,
  },
  {
    id: 'coral_spark',
    label: 'Coral Spark',
    bgClass: 'bg-[#FFF1EE]',
    textClass: 'text-[#C2412D]',
    ringClass: 'ring-[#F97362]',
    icon: Lightbulb,
  },
  {
    id: 'emerald_growth',
    label: 'Growth Emerald',
    bgClass: 'bg-[#ECFDF5]',
    textClass: 'text-[#047857]',
    ringClass: 'ring-[#10B981]',
    icon: TrendingUp,
  },
  {
    id: 'violet_craft',
    label: 'Violet Studio',
    bgClass: 'bg-[#F5F3FF]',
    textClass: 'text-[#6D28D9]',
    ringClass: 'ring-[#7C3AED]',
    icon: Sparkles,
  },
  {
    id: 'amber_mentor',
    label: 'Mentor Gold',
    bgClass: 'bg-[#FFFBEB]',
    textClass: 'text-[#B45309]',
    ringClass: 'ring-[#D97706]',
    icon: Award,
  },
  {
    id: 'navy_rocket',
    label: 'Venture Navy',
    bgClass: 'bg-[#1E1B4B]',
    textClass: 'text-white',
    ringClass: 'ring-[#1E1B4B]',
    icon: Rocket,
  },
];

export function getAvatarPresetMeta(presetId: AvatarPresetId): AvatarPresetMeta {
  return AVATAR_PRESETS.find((item) => item.id === presetId) ?? AVATAR_PRESETS[0];
}

interface UserAvatarProps {
  name: string;
  preset: AvatarPresetId;
  customAvatarDataUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function UserAvatar({
  name,
  preset,
  customAvatarDataUrl,
  size = 'md',
}: UserAvatarProps) {
  const sizeClass =
    size === 'sm'
      ? 'h-6 w-6 rounded-lg text-xs'
      : size === 'lg'
        ? 'h-20 w-20 rounded-2xl text-2xl'
        : 'h-10 w-10 rounded-xl text-sm';

  const iconSizeClass =
    size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-8 w-8' : 'h-5 w-5';

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  if (customAvatarDataUrl) {
    return (
      <img
        src={customAvatarDataUrl}
        alt={`${name} profile avatar`}
        className={`${sizeClass} shrink-0 object-cover border border-[#E6E4F0]`}
      />
    );
  }

  const meta = getAvatarPresetMeta(preset);
  const Icon = meta.icon;

  return (
    <div
      className={`${sizeClass} ${meta.bgClass} ${meta.textClass} relative flex shrink-0 items-center justify-center border border-[#E6E4F0] font-display font-bold`}
      aria-hidden="true"
    >
      {size === 'sm' ? (
        <span>{initials || 'VC'}</span>
      ) : (
        <Icon className={iconSizeClass} />
      )}
    </div>
  );
}
