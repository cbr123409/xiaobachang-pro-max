import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { Input } from '@client/src/components/ui/input';
import { Badge } from '@client/src/components/ui/badge';
import { cn } from '@client/src/lib/utils';
import {
  GLOSSARY_CATEGORIES,
  GLOSSARY_TERMS,
  getGlossaryTerm,
  type GlossaryCategory,
  type GlossaryTerm,
} from '@shared/glossary';
import { useGlossary } from './GlossaryContext';

export const GlossaryDrawer: React.FC = () => {
  const { isOpen, focusId, close } = useGlossary();
  const [keyword, setKeyword] = useState('');
  const focusRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setKeyword('');
    const timer = window.setTimeout(() => {
      focusRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isOpen, focusId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, close]);

  const filtered = useMemo<GlossaryTerm[]>(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (term) =>
        term.term.toLowerCase().includes(kw) ||
        term.plain.toLowerCase().includes(kw) ||
        term.analogy.toLowerCase().includes(kw),
    );
  }, [keyword]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="人话翻译词典">
      <button
        type="button"
        aria-label="关闭人话翻译"
        className="absolute inset-0 bg-black/60"
        onClick={close}
      />
      <aside className="rise relative h-full w-full max-w-md border-l border-border bg-card shadow-2xl flex flex-col">
        <header className="flex items-center gap-2 border-b border-border px-4 py-3">
          <BookOpen className="size-5 text-primary" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg leading-tight">人话翻译</h2>
            <p className="text-[11px] text-muted-foreground">遇到不懂的词，在这里都能查到大白话解释</p>
          </div>
          <button
            type="button"
            aria-label="关闭词典"
            onClick={close}
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="border-b border-border p-3">
          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索术语，比如：网址、Cookie、SQL 注入"
              className="pl-9"
              aria-label="搜索术语"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              没有找到「{keyword}」，换个说法试试。
            </p>
          )}
          {GLOSSARY_CATEGORIES.map((category: GlossaryCategory) => {
            const terms = filtered.filter((term) => term.category === category);
            if (terms.length === 0) return null;
            return (
              <section key={category} className="space-y-2">
                <h3 className="text-xs font-medium text-primary">{category}</h3>
                {terms.map((term) => (
                  <div
                    key={term.id}
                    ref={term.id === focusId ? focusRef : undefined}
                    className={cn(
                      'rounded-lg border p-3 transition-colors',
                      term.id === focusId
                        ? 'border-warning bg-warning/10'
                        : 'border-border bg-background',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{term.term}</span>
                      {term.id === focusId && (
                        <Badge variant="outline" className="text-[10px] border-warning text-warning">
                          正在看
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-foreground mt-1.5">{term.plain}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground mt-1">
                      打个比方：{term.analogy}
                    </p>
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      </aside>
    </div>
  );
};

export const Term: React.FC<{ id: string; children?: React.ReactNode; className?: string }> = ({
  id,
  children,
  className,
}) => {
  const term = getGlossaryTerm(id);
  const { open } = useGlossary();
  if (!term) return <>{children ?? id}</>;
  return (
    <button
      type="button"
      onClick={() => open(id)}
      title={`点我看人话解释：${term.plain}`}
      className={cn(
        'inline items-baseline border-b border-dashed border-primary/70 text-primary hover:border-primary transition-colors cursor-help',
        className,
      )}
    >
      {children ?? term.term}
    </button>
  );
};
