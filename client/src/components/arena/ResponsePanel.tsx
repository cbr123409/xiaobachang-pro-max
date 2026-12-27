import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Loader2, TerminalSquare } from 'lucide-react';
import { Badge } from '@client/src/components/ui/badge';
import { cn } from '@client/src/lib/utils';
import type { ArenaCallResponse } from '@shared/api.interface';

export interface ResponsePanelProps {
  response: ArenaCallResponse | null;
  loading?: boolean;
  emptyHint?: string;
  title?: string;
  children?: React.ReactNode;
}

export const ResponsePanel: React.FC<ResponsePanelProps> = ({
  response,
  loading = false,
  emptyHint = '发送请求后，这里会显示服务器的响应。',
  title = '服务器响应',
  children,
}) => {
  const [headersOpen, setHeadersOpen] = useState(true);
  const headerEntries = response ? Object.entries(response.headers) : [];

  return (
    <section className="rounded-lg border border-border bg-card overflow-hidden">
      <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <TerminalSquare className="size-4 text-primary" />
        <h3 className="text-sm font-medium">{title}</h3>
        {loading && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
        {response && (
          <Badge
            variant={response.success ? 'default' : response.status >= 400 ? 'destructive' : 'secondary'}
            className="ml-auto tnum text-[11px]"
          >
            HTTP {response.status}
          </Badge>
        )}
      </header>

      <div className="p-4 space-y-3">
        {!response && !loading && (
          <p className="text-sm text-muted-foreground">{emptyHint}</p>
        )}

        {response && (
          <>
            {response.message && (
              <p
                className={cn(
                  'text-sm rounded-md px-3 py-2',
                  response.success
                    ? 'bg-success/15 text-success'
                    : response.status >= 400
                      ? 'bg-destructive/15 text-destructive'
                      : 'bg-muted text-foreground',
                )}
              >
                {response.message}
              </p>
            )}

            {headerEntries.length > 0 && (
              <div className="rounded-md border border-border">
                <button
                  type="button"
                  onClick={() => setHeadersOpen((open) => !open)}
                  className="flex w-full items-center gap-1.5 px-3 py-2 text-xs text-muted-foreground hover:bg-accent transition-colors"
                >
                  {headersOpen ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )}
                  响应头（{headerEntries.length}）
                </button>
                {headersOpen && (
                  <dl className="border-t border-border px-3 py-2 space-y-1 font-mono text-xs">
                    {headerEntries.map(([key, value]) => (
                      <div key={key} className="flex gap-2 break-all">
                        <dt className="text-muted-foreground shrink-0">{key}:</dt>
                        <dd className="text-foreground">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}

            {children ? (
              children
            ) : response.body !== undefined && response.body !== null ? (
              <div className="rounded-md bg-muted p-3 overflow-x-auto">
                <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
                  {typeof response.body === 'string'
                    ? response.body
                    : JSON.stringify(response.body, null, 2)}
                </pre>
              </div>
            ) : null}

            {response.flag && (
              <div className="flag-pop rounded-md border border-warning/60 bg-warning/10 px-3 py-2">
                <div className="text-[11px] text-warning mb-0.5">利用成功，拿到本关 flag：</div>
                <code className="font-mono text-sm font-bold text-warning break-all">
                  {response.flag}
                </code>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export const TerminalOutput: React.FC<{ lines: string[] }> = ({ lines }) => {
  if (lines.length === 0) return null;
  return (
    <div className="rounded-md bg-background border border-border p-3 overflow-x-auto">
      {lines.map((line, index) => (
        <div
          key={index}
          className={cn(
            'font-mono text-xs leading-relaxed whitespace-pre-wrap break-words',
            line.startsWith('$') || line.startsWith('>') || line.startsWith('PS ')
              ? 'text-primary'
              : 'text-foreground',
          )}
        >
          {line || '\u00a0'}
        </div>
      ))}
    </div>
  );
};

export default ResponsePanel;
