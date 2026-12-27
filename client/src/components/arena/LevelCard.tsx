import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CircleAlert, Star, Sparkles } from 'lucide-react';
import { Badge } from '@client/src/components/ui/badge';
import { cn } from '@client/src/lib/utils';
import { ARENA_KIND_LABELS, type ArenaKind, type LevelListItem } from '@shared/api.interface';
import { getGlossaryTerm } from '@shared/glossary';

const KIND_TERM_ID: Partial<Record<ArenaKind, string>> = {
  http: 'http',
  login: 'weakpass',
  idor: 'idor',
  sql: 'sqli',
  xss: 'xss',
  csrf: 'csrf',
  ssrf: 'ssrf',
  upload: 'upload',
  traversal: 'traversal',
  command: 'command',
  jwt: 'jwt',
  session: 'session',
  logic: 'logic',
  headers: 'csp',
};

const LevelCard: React.FC<{ level: LevelListItem }> = ({ level }) => {
  const { progress } = level;
  const ringClass = progress.solved
    ? 'is-hit'
    : progress.wrongCount > 0
      ? 'is-wrong'
      : '';
  const orderText = String(level.order).padStart(2, '0');
  const kindTermId = KIND_TERM_ID[level.kind];
  const kindHint = kindTermId ? getGlossaryTerm(kindTermId)?.plain : undefined;

  return (
    <Link
      to={`/level/${level.id}`}
      className={cn(
        'group relative flex gap-3 rounded-lg border border-border bg-card p-4 transition-all duration-200',
        'hover:-translate-y-0.5 hover:border-primary hover:bg-accent',
        progress.mastered && 'border-success/50',
      )}
      aria-label={`第 ${level.order} 关 ${level.title}`}
    >
      <div className="flex flex-col items-center gap-1.5 shrink-0">
        <span
          className={cn('target-ring', ringClass, progress.solved && 'bullseye-hit')}
          aria-hidden="true"
        />
        <span className="tnum text-[11px] text-muted-foreground">{orderText}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-base leading-snug truncate">{level.title}</h3>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{level.subtitle}</p>
          </div>
          <span className="tnum text-xs font-bold text-warning shrink-0">{level.xp} XP</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge
            variant="outline"
            title={kindHint}
            className="text-[10px] px-1.5 py-0 text-muted-foreground"
          >
            {ARENA_KIND_LABELS[level.kind]}
          </Badge>
          {level.knowledgePoints.slice(0, 2).map((point) => (
            <span key={point} className="text-[11px] text-muted-foreground">
              #{point}
            </span>
          ))}
        </div>

        <div className="mt-2.5 flex items-center gap-2 text-[11px]">
          <span className="flex items-center gap-0.5 text-muted-foreground" aria-label={`难度 ${level.difficulty} / 5`}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Star
                key={index}
                className={cn(
                  'size-3',
                  index < level.difficulty ? 'text-primary fill-primary' : 'text-border',
                )}
              />
            ))}
          </span>
          {progress.solved && (
            <span className="flex items-center gap-1 text-success">
              <CheckCircle2 className="size-3.5" />
              已通关 <span className="tnum">+{progress.score}</span>
            </span>
          )}
          {progress.mastered && (
            <span className="flex items-center gap-1 text-warning">
              <Sparkles className="size-3.5" />
              已掌握
            </span>
          )}
          {!progress.solved && progress.wrongCount > 0 && (
            <span className="flex items-center gap-1 text-warning">
              <CircleAlert className="size-3.5" />
              错题 <span className="tnum">×{progress.wrongCount}</span>
            </span>
          )}
          {!progress.solved && progress.hintsUsed > 0 && (
            <span className="text-muted-foreground">
              已用提示 <span className="tnum">{progress.hintsUsed}</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default LevelCard;
