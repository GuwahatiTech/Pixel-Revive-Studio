import { CheckCircle2, Clock, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  inspectLocalCapabilities,
  PRIVACY_POLICY,
  revokeAllTrackedObjectUrls,
} from '../modules/core/privacy';
import { IMAGE_ENGINE_MODULES } from '../modules/image/contracts';
import { VIDEO_ENGINE_MODULES } from '../modules/video/contracts';

interface ArchitecturePrivacyViewProps {
  onPurgeSessionMedia: () => void;
}

export function ArchitecturePrivacyView({ onPurgeSessionMedia }: ArchitecturePrivacyViewProps) {
  const [capabilities, setCapabilities] = useState(() => inspectLocalCapabilities());
  const [purgeNotice, setPurgeNotice] = useState<string | null>(null);

  const handlePurgeMemory = () => {
    const revokedCount = revokeAllTrackedObjectUrls();
    onPurgeSessionMedia();
    setCapabilities(inspectLocalCapabilities());
    setPurgeNotice(
      revokedCount > 0
        ? `Revoked ${revokedCount} local Object URL${revokedCount === 1 ? '' : 's'} and cleared staged media from browser memory.`
        : 'Browser memory is already clean with 0 active Object URLs.'
    );
  };

  const capabilityRows = [
    {
      label: 'Network Upload Prevention',
      statusText: capabilities.networkIsolationVerified ? 'Verified' : 'Not Verified',
      positive: capabilities.networkIsolationVerified,
      detail:
        'Stage 1 defines no media upload endpoints by design, but browser-level network blocking (such as strict CSP isolation) is not technically verified at runtime.',
    },
    {
      label: 'Object URL Memory API',
      statusText: capabilities.objectUrlApiAvailable ? 'Available' : 'Unavailable',
      positive: capabilities.objectUrlApiAvailable,
      detail: 'Tracks and revokes local in-memory media previews on replacement, clearing, and unload',
    },
    {
      label: 'Browser FileReader & Blob API',
      statusText: capabilities.fileReaderAvailable ? 'Available' : 'Unavailable',
      positive: capabilities.fileReaderAvailable,
      detail: 'Used for local image and video file validation',
    },
    {
      label: 'HTML Canvas 2D Surface',
      statusText: capabilities.canvasAvailable ? 'Available' : 'Unavailable',
      positive: capabilities.canvasAvailable,
      detail: 'Reserved for Phase 2 selection masks and frame rendering',
    },
    {
      label: 'WebAssembly Runtime',
      statusText: capabilities.webAssemblyAvailable ? 'Available' : 'Unavailable',
      positive: capabilities.webAssemblyAvailable,
      detail: 'Target runtime for local Phase 2/3 image & video codecs',
    },
    {
      label: 'WebGPU Compute Adapter',
      statusText: capabilities.webGpuAvailable ? 'Available' : 'Unavailable',
      positive: capabilities.webGpuAvailable,
      detail: 'Optional hardware acceleration path for local restoration models',
    },
  ];

  return (
    <div className="mx-auto max-w-[1100px] space-y-8 pb-12">
      <header className="space-y-2 border-b border-[#1A243B] pb-6">
        <p className="text-xs font-medium text-[#60A5FA]">System Foundation · GuwahatiTech</p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white">Architecture &amp; Privacy</h1>
        <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
          PixelRevive Studio separates core services, image processing, and video processing into
          independent TypeScript modules so restoration engines can be introduced phase by phase
          without coupling media pipelines.
        </p>
      </header>

      {/* Privacy & Local Runtime Inspection */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#1E2942] bg-[#101624] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">Local-First Privacy Architecture</h2>
          </div>
          <p className="text-sm text-[#94A3B8] leading-relaxed">{PRIVACY_POLICY.summary}</p>
          <ul className="space-y-2.5 text-sm text-[#CBD5E1]">
            {PRIVACY_POLICY.guarantees.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#60A5FA] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-[#1D2840] pt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#94A3B8] tabular-nums">
              Active local Object URLs:{' '}
              <span className="font-mono text-white">{capabilities.activeObjectUrlCount}</span>
            </p>
            <button
              type="button"
              onClick={handlePurgeMemory}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2B3B5E] bg-[#151F33] px-3.5 py-2 text-xs font-medium text-[#E2E8F0] hover:bg-[#1D2B47] hover:text-white transition-colors whitespace-nowrap min-h-[38px]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Purge Local Session Memory</span>
            </button>
          </div>
          {purgeNotice && (
            <p role="status" className="text-xs text-[#93C5FD]">
              {purgeNotice}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#1E2942] bg-[#101624] p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Browser Runtime Capabilities</h2>
          <p className="text-xs text-[#7B8BA8]">
            Detected directly in this browser session to prepare for local Phase 2/3 engines.
          </p>
          <div className="divide-y divide-[#1A243B]">
            {capabilityRows.map((row) => (
              <div key={row.label} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-white">{row.label}</p>
                  <p className="text-xs text-[#94A3B8] mt-0.5">{row.detail}</p>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                    row.positive ? 'text-[#60A5FA]' : 'text-[#94A3B8]'
                  }`}
                >
                  {row.statusText}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Isolated Module Boundaries */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Isolated Module Contracts</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#1E2942] bg-[#101624] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Image Processing Module</h3>
              <span className="font-mono text-xs text-[#60A5FA]">modules/image</span>
            </div>
            <div className="divide-y divide-[#1A243B]">
              {IMAGE_ENGINE_MODULES.map((mod) => (
                <div key={mod.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-[#E2E8F0]">{mod.name}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#94A3B8] whitespace-nowrap">
                      {mod.status === 'foundation-ready' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#60A5FA]" aria-hidden="true" />
                          <span className="text-[#60A5FA]">Ready</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{mod.targetPhase}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">{mod.summary}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#1E2942] bg-[#101624] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Video Processing Module</h3>
              <span className="font-mono text-xs text-[#A78BFA]">modules/video</span>
            </div>
            <div className="divide-y divide-[#1A243B]">
              {VIDEO_ENGINE_MODULES.map((mod) => (
                <div key={mod.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-[#E2E8F0]">{mod.name}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#94A3B8] whitespace-nowrap">
                      {mod.status === 'foundation-ready' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                          <span className="text-[#A78BFA]">Ready</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{mod.targetPhase}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">{mod.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
