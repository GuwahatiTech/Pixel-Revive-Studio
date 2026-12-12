import type { ProcessingJobState } from '../modules/core/types';

interface ProgressBannerProps {
  job: ProcessingJobState;
  accent?: 'blue' | 'violet';
}

export function ProgressBanner({ job, accent = 'blue' }: ProgressBannerProps) {
  if (job.stage === 'idle' || job.stage === 'error') {
    return null;
  }

  const isBusy = job.stage === 'validating' || job.stage === 'decoding' || job.stage === 'staging';
  const fillClass = accent === 'violet' ? 'bg-[#8B5CF6]' : 'bg-[#3B82F6]';
  const labelColor = accent === 'violet' ? 'text-[#A78BFA]' : 'text-[#60A5FA]';

  const stageLabel: Record<string, string> = {
    validating: 'Validating',
    decoding: 'Decoding Locally',
    staging: 'Staging Preview',
    ready: 'Staged Locally',
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-lg border border-[#222E47] bg-[#111725] px-4 py-3"
    >
      <div className="flex items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`font-medium shrink-0 ${isBusy ? labelColor : 'text-[#94A3B8]'}`}>
            {stageLabel[job.stage] ?? 'Processing'}
          </span>
          <span className="text-[#475569]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#CBD5E1] truncate">{job.message}</span>
        </div>
        <span className="font-mono text-xs text-[#94A3B8] tabular-nums shrink-0">{job.progress}%</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1B2438]">
        <div
          className={`h-full rounded-full transition-transform duration-200 origin-left ${fillClass}`}
          style={{ transform: `scaleX(${Math.max(0.02, job.progress / 100)})` }}
        />
      </div>
    </div>
  );
}
