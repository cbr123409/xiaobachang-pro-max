import React from 'react';
import { Puzzle } from 'lucide-react';
import { cn } from '@client/src/lib/utils';

export interface PayloadBlock {
  label: string;
  value: string;
  hint: string;
}

export interface PayloadBlocksProps {
  title?: string;
  blocks: PayloadBlock[];
  onPick: (value: string) => void;
  className?: string;
}

export const PayloadBlocks: React.FC<PayloadBlocksProps> = ({
  title = '点一下积木，自动帮你填好',
  blocks,
  onPick,
  className,
}) => {
  if (blocks.length === 0) return null;

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Puzzle className="size-3.5 text-primary" />
        <span>{title}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {blocks.map((block) => (
          <button
            key={`${block.label}-${block.value}`}
            type="button"
            onClick={() => onPick(block.value)}
            aria-label={`${block.label}：${block.hint}`}
            className="rounded-md border border-border bg-card px-2 py-1.5 text-left transition-colors hover:border-primary hover:bg-accent"
          >
            <span className="block font-mono text-xs text-foreground break-all">{block.label}</span>
            <span className="block text-[11px] text-muted-foreground">{block.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default PayloadBlocks;
