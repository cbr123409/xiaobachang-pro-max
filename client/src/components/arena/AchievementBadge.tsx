import React from 'react';
import {
  CalendarCheck,
  Crown,
  Flag,
  FlaskConical,
  Flame,
  Lock,
  ShieldCheck,
  Target,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@client/src/lib/utils';
import type { Achievement } from '@shared/api.interface';

const ICON_MAP: Record<string, LucideIcon> = {
  target: Target,
  flag: Flag,
  flask: FlaskConical,
  crown: Crown,
  zap: Zap,
  flame: Flame,
  calendar: CalendarCheck,
  trophy: Trophy,
  shield: ShieldCheck,
};

const AchievementBadge: React.FC<{ achievement: Achievement; compact?: boolean }> = ({
  achievement,
  compact = false,
}) => {
  const Icon = ICON_MAP[achievement.icon] ?? Trophy;
  return (
    <div
      className={cn(
        'rounded-lg border p-3 flex items-start gap-2.5 transition-colors',
        achievement.unlocked
          ? 'border-warning/50 bg-warning/10'
          : 'border-border bg-muted/40 opacity-70',
      )}
    >
      <span
        className={cn(
          'flex size-8 items-center justify-center rounded-full shrink-0',
          achievement.unlocked ? 'bg-warning/20 text-warning' : 'bg-muted text-muted-foreground',
        )}
        aria-hidden="true"
      >
        {achievement.unlocked ? <Icon className="size-4" /> : <Lock className="size-3.5" />}
      </span>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-medium truncate">{achievement.name}</span>
          {achievement.unlocked && (
            <span className="text-[10px] text-warning shrink-0">已解锁</span>
          )}
        </div>
        {!compact && (
          <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
            {achievement.description}
          </p>
        )}
        {achievement.progressText && (
          <p className="tnum text-[11px] text-muted-foreground mt-0.5">{achievement.progressText}</p>
        )}
      </div>
    </div>
  );
};

export default AchievementBadge;
