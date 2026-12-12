import { AlertTriangle, X } from 'lucide-react';
import type { StudioError } from '../modules/core/types';

interface ErrorBannerProps {
  error: StudioError | null;
  onDismiss: () => void;
}

export function ErrorBanner({ error, onDismiss }: ErrorBannerProps) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="rounded-lg border border-[#7F1D1D] bg-[#1D1116] px-4 py-3.5 text-[#FDE8E8]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <AlertTriangle className="h-4 w-4 text-[#F87171] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-white">{error.title}</h3>
              <span className="text-[#94A3B8]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-xs text-[#FCA5A5]">{error.code}</span>
            </div>
            <p className="text-sm text-[#E2E8F0] leading-relaxed">{error.message}</p>
            <p className="text-xs text-[#CBD5E1]/90 leading-relaxed">{error.guidance}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error message"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#FCA5A5] hover:bg-[#3A1922] hover:text-white transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
