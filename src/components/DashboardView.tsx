import { ArrowRight, CheckCircle2, Clock, Film, ImageIcon, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { EngineModuleDescriptor, SessionMediaRecord, WorkspaceRoute } from '../modules/core/types';
import { formatDimensions, formatDuration, formatFileSize } from '../modules/core/validation';
import { IMAGE_ENGINE_MODULES, SAMPLE_IMAGE_ASSET } from '../modules/image/contracts';
import { VIDEO_ENGINE_MODULES, VIDEO_PREVIEW_REFERENCE_STILL } from '../modules/video/contracts';

interface DashboardViewProps {
  onNavigate: (route: WorkspaceRoute) => void;
  sessionHistory: SessionMediaRecord[];
  onClearHistory: () => void;
}

const ALL_MODULES: EngineModuleDescriptor[] = [
  ...IMAGE_ENGINE_MODULES,
  ...VIDEO_ENGINE_MODULES,
];

export function DashboardView({
  onNavigate,
  sessionHistory,
  onClearHistory,
}: DashboardViewProps) {
  const [moduleFilter, setModuleFilter] = useState<'all' | 'image' | 'video'>('all');
  const [imgFallback, setImgFallback] = useState(false);
  const [vidFallback, setVidFallback] = useState(false);

  const filteredModules = ALL_MODULES.filter((mod) =>
    moduleFilter === 'all' ? true : mod.domain === moduleFilter
  );

  const readyCount = ALL_MODULES.filter((m) => m.status === 'foundation-ready').length;
  const plannedCount = ALL_MODULES.filter((m) => m.status === 'planned').length;

  return (
    <div className="mx-auto max-w-[1200px] space-y-8 pb-12">
      {/* Studio Overview Header */}
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-[#1A243B] pb-8">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium text-[#60A5FA]">
            GuwahatiTech · Stage 1 Application Foundation
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            PixelRevive Studio
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#CBD5E1]">
            Restore. Refine. Reimagine.
          </p>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            A privacy-first image and video restoration platform designed for local browser processing.
            Stage 1 establishes the workspace shell, media ingestion, and Original vs. Processed comparison
            architecture ahead of Phase 2 and Phase 3 restoration engines.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-6 border-t border-[#1A243B] pt-4 lg:border-t-0 lg:pt-0 shrink-0">
          <div>
            <p className="text-xs text-[#7B8BA8]">Workspaces</p>
            <p className="mt-1 font-mono text-xl font-medium text-white tabular-nums">2</p>
            <p className="text-xs text-[#94A3B8]">Image · Video</p>
          </div>
          <div>
            <p className="text-xs text-[#7B8BA8]">Foundation Active</p>
            <p className="mt-1 font-mono text-xl font-medium text-[#60A5FA] tabular-nums">{readyCount}</p>
            <p className="text-xs text-[#94A3B8]">of {ALL_MODULES.length} modules</p>
          </div>
          <div>
            <p className="text-xs text-[#7B8BA8]">Planned Engines</p>
            <p className="mt-1 font-mono text-xl font-medium text-[#A78BFA] tabular-nums">{plannedCount}</p>
            <p className="text-xs text-[#94A3B8]">Phase 2–3</p>
          </div>
        </div>
      </section>

      {/* Primary Workspace Launch Cards */}
      <section aria-labelledby="workspaces-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="workspaces-heading" className="text-lg font-semibold text-white">
            Restoration Workspaces
          </h2>
          <span className="text-xs text-[#7B8BA8]">Isolated image and video modules</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Image Restoration Workspace Card */}
          <article className="flex flex-col overflow-hidden rounded-xl border border-[#222E47] bg-[#111725]">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0D1320] border-b border-[#1D2840]">
              {!imgFallback ? (
                <img
                  src={SAMPLE_IMAGE_ASSET.url}
                  alt="Archival 35mm architectural photograph preview for the Image Restoration workspace"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFallback(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 studio-blueprint-grid text-[#60A5FA]">
                  <ImageIcon className="h-8 w-8" aria-hidden="true" />
                  <span className="text-xs text-[#94A3B8]">Image Restoration Viewport</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E14]/90 via-[#0B0E14]/35 to-transparent" />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs">
                <span className="font-medium text-white">Still Media Module</span>
                <span className="font-mono text-[#93C5FD]">PNG · JPEG · WebP · TIFF</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-white">Image Restoration</h3>
                  <span className="text-xs font-medium text-[#60A5FA]">Stage 1 Shell Active</span>
                </div>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Drag-and-drop still image ingestion, real local pixel metadata decoding, zoomable
                  Original vs. Processed comparison views, and modular contracts for selection, detection,
                  and restoration engines.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1D2840] pt-4">
                <span className="text-xs text-[#7B8BA8]">
                  Local memory cap: <span className="font-mono text-[#CBD5E1]">50 MB</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('image')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                >
                  <span>Launch Image Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>

          {/* Video Restoration Workspace Card */}
          <article className="flex flex-col overflow-hidden rounded-xl border border-[#222E47] bg-[#111725]">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0D1320] border-b border-[#1D2840]">
              {!vidFallback ? (
                <img
                  src={VIDEO_PREVIEW_REFERENCE_STILL.url}
                  alt={VIDEO_PREVIEW_REFERENCE_STILL.alt}
                  referrerPolicy="no-referrer"
                  onError={() => setVidFallback(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 studio-blueprint-grid-violet text-[#A78BFA]">
                  <Film className="h-8 w-8" aria-hidden="true" />
                  <span className="text-xs text-[#94A3B8]">Video Restoration Monitor</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E14]/90 via-[#0B0E14]/35 to-transparent" />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs">
                <span className="font-medium text-white">Motion Media Module</span>
                <span className="font-mono text-[#C4B5FD]">MP4 · WebM · MOV · MKV</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-white">Video Restoration</h3>
                  <span className="text-xs font-medium text-[#A78BFA]">Stage 1 Shell Active</span>
                </div>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Dedicated video container validation, dual Original &amp; Processed stream monitors,
                  local timeline playback scrubbing, and separate contracts for Phase 3 temporal
                  denoising and frame restoration engines.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1D2840] pt-4">
                <span className="text-xs text-[#7B8BA8]">
                  Local memory cap: <span className="font-mono text-[#CBD5E1]">500 MB</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('video')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B5CF6]"
                >
                  <span>Launch Video Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Privacy-First Commitment Strip */}
      <section
        aria-labelledby="privacy-strip-heading"
        className="rounded-xl border border-[#1E2B45] bg-[#101624] p-6"
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
              <h2 id="privacy-strip-heading">Privacy-First Local Architecture</h2>
            </div>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Every file staged in PixelRevive Studio is decoded inside your browser via ephemeral
              Object URLs. Nothing is transmitted to external servers, and memory references are revoked
              when cleared.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('architecture')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#28385A] bg-[#162033] px-4 py-2 text-sm font-medium text-[#E2E8F0] hover:bg-[#1D2A44] hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            <Lock className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
            <span>Inspect Privacy &amp; Modules</span>
          </button>
        </div>
      </section>

      {/* Local Session Media Table */}
      <section aria-labelledby="session-media-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="session-media-heading" className="text-lg font-semibold text-white">
              Local Session Media
            </h2>
            <p className="text-xs text-[#7B8BA8] mt-0.5">
              Files inspected during this browser session (cleared automatically on page reload)
            </p>
          </div>
          {sessionHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-[#94A3B8] hover:text-white transition-colors whitespace-nowrap px-2 py-1"
            >
              Clear History
            </button>
          )}
        </div>

        {sessionHistory.length === 0 ? (
          <div className="rounded-xl border border-[#1E2942] bg-[#0F1420] px-6 py-8 text-center">
            <p className="text-sm font-medium text-[#E2E8F0]">No media staged in this session yet</p>
            <p className="mt-1 text-xs text-[#94A3B8] max-w-md mx-auto">
              Open the Image Restoration or Video Restoration workspace to upload a local file or load
              the bundled sample photograph.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#1E2942] bg-[#101624]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#1E2942] text-xs font-medium text-[#7B8BA8]">
                <tr>
                  <th className="px-4 py-3">File Name</th>
                  <th className="px-4 py-3">Workspace</th>
                  <th className="px-4 py-3">Resolution</th>
                  <th className="px-4 py-3 text-right">Size</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A243B]">
                {sessionHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#151D2F] transition-colors">
                    <td className="px-4 py-3 font-medium text-white">
                      <span className="truncate block max-w-[260px]">{item.name}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#CBD5E1]">
                      {item.domain === 'image' ? 'Image Restoration' : 'Video Restoration'}
                      {item.isSample ? ' · Sample' : ''}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#94A3B8] tabular-nums">
                      {formatDimensions(item.width, item.height)}
                      {item.durationSeconds ? ` · ${formatDuration(item.durationSeconds)}` : ''}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                      {formatFileSize(item.sizeBytes)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate(item.domain)}
                        className="text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD] transition-colors whitespace-nowrap"
                      >
                        Open Workspace
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modular Engine Readiness Matrix */}
      <section aria-labelledby="modules-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="modules-heading" className="text-lg font-semibold text-white">
              Modular Architecture Readiness
            </h2>
            <p className="text-xs text-[#7B8BA8] mt-0.5">
              Transparent module status across Stage 1 foundation and upcoming restoration phases
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter modules by workspace"
            className="inline-flex items-center gap-1 rounded-lg border border-[#1E2942] bg-[#0E131E] p-1 self-start sm:self-auto"
          >
            {(['all', 'image', 'video'] as const).map((tab) => {
              const active = moduleFilter === tab;
              const label = tab === 'all' ? 'All Modules' : tab === 'image' ? 'Image' : 'Video';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setModuleFilter(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? 'bg-[#1B2742] text-white' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#1E2942] bg-[#101624]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#1E2942] text-xs font-medium text-[#7B8BA8]">
              <tr>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3">Phase</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A243B]">
              {filteredModules.map((mod) => {
                const isReady = mod.status === 'foundation-ready';
                return (
                  <tr key={mod.id} className="hover:bg-[#151D2F] transition-colors">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-white">{mod.name}</p>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{mod.summary}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      <span className={mod.domain === 'image' ? 'text-[#60A5FA]' : 'text-[#A78BFA]'}>
                        {mod.domain === 'image' ? 'Image' : 'Video'}
                      </span>{' '}
                      <span className="text-[#475569]" aria-hidden="true">
                        ·
                      </span>{' '}
                      <span className="text-[#94A3B8]">{mod.category}</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#CBD5E1] whitespace-nowrap tabular-nums">
                      {mod.targetPhase}
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      {isReady ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#60A5FA]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Foundation Ready</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Planned</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
