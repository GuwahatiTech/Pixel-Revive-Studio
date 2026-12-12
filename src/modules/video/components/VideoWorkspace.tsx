import {
  Clock,
  Cpu,
  Film,
  Layers,
  Pause,
  Play,
  ScanLine,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ErrorBanner } from '../../../components/ErrorBanner';
import { ProgressBanner } from '../../../components/ProgressBanner';
import { createEngineNotImplementedError, createIdleJob, transitionJobState } from '../../core/pipeline';
import { revokeTrackedObjectUrl } from '../../core/privacy';
import type { ProcessingJobState, SessionMediaRecord } from '../../core/types';
import {
  formatAspectRatio,
  formatDimensions,
  formatDuration,
  formatFileSize,
} from '../../core/validation';
import { VIDEO_ENGINE_MODULES, type VideoAssetState } from '../contracts';
import { loadLocalVideoFile } from '../loader';

interface VideoWorkspaceProps {
  asset: VideoAssetState | null;
  onAssetChange: (asset: VideoAssetState | null) => void;
  onRecordMedia: (record: SessionMediaRecord) => void;
  uploadTriggerCount: number;
}

export function VideoWorkspace({
  asset,
  onAssetChange,
  onRecordMedia,
  uploadTriggerCount,
}: VideoWorkspaceProps) {
  const [job, setJob] = useState<ProcessingJobState>(() => createIdleJob());
  const [isDragging, setIsDragging] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastTriggerRef = useRef(uploadTriggerCount);

  useEffect(() => {
    if (uploadTriggerCount > lastTriggerRef.current) {
      lastTriggerRef.current = uploadTriggerCount;
      fileInputRef.current?.click();
    }
  }, [uploadTriggerCount]);

  const isBusy = job.stage === 'validating' || job.stage === 'decoding' || job.stage === 'staging';

  const handleFileSelected = async (file: File) => {
    const result = await loadLocalVideoFile(file, (update) => {
      setJob(transitionJobState(update.stage, update.progress, update.message));
    });

    if (result.error) {
      setJob(transitionJobState('error', 100, result.error.title, result.error));
      return;
    }

    if (result.asset) {
      if (asset && asset.objectUrl !== result.asset.objectUrl) {
        revokeTrackedObjectUrl(asset.objectUrl);
      }
      setIsPlaying(false);
      setCurrentTime(0);
      onAssetChange(result.asset);
      onRecordMedia({
        id: result.asset.id,
        name: result.asset.name,
        domain: 'video',
        mimeType: result.asset.mimeType,
        sizeBytes: result.asset.sizeBytes,
        width: result.asset.width,
        height: result.asset.height,
        durationSeconds: result.asset.durationSeconds,
        loadedAt: result.asset.loadedAt,
        isSample: false,
      });
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isBusy) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
  };

  const handleClearMedia = () => {
    if (asset) {
      revokeTrackedObjectUrl(asset.objectUrl);
    }
    setIsPlaying(false);
    setCurrentTime(0);
    onAssetChange(null);
    setJob(createIdleJob());
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (nextTime: number) => {
    const video = videoRef.current;
    if (video) {
      video.currentTime = nextTime;
    }
    setCurrentTime(nextTime);
  };

  const handleInvokePlannedEngine = (engineName: string, targetPhase: string) => {
    const error = createEngineNotImplementedError('video', engineName, targetPhase);
    setJob(transitionJobState('error', 100, error.title, error));
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 pb-12">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/x-matroska,.mp4,.webm,.mov,.mkv"
        onChange={handleInputChange}
        aria-label="Upload local video file"
        className="hidden"
      />

      {/* Workspace Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#1A243B] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#A78BFA]">Motion Media Workspace · Isolated Video Module</p>
          <h1 className="text-2xl font-semibold text-white">Video Restoration</h1>
        </div>

        {asset && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#35285A] bg-[#19152B] px-3.5 py-2 text-xs font-medium text-[#E2E8F0] hover:bg-[#231C3D] hover:text-white transition-colors whitespace-nowrap min-h-[38px]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replace Video</span>
            </button>
            <button
              type="button"
              onClick={handleClearMedia}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2C2433] bg-[#17131D] px-3.5 py-2 text-xs font-medium text-[#FCA5A5] hover:bg-[#241720] hover:text-white transition-colors whitespace-nowrap min-h-[38px]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Clip</span>
            </button>
          </div>
        )}
      </div>

      {/* Feedback Banners */}
      <ProgressBanner job={job} accent="violet" />
      <ErrorBanner
        error={job.error}
        onDismiss={() =>
          setJob(asset ? transitionJobState('ready', 100, 'Video stream staged locally.') : createIdleJob())
        }
      />

      {/* Studio Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <div className="min-w-0 space-y-5">
          {!asset ? (
            /* Empty Video Dropzone */
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isBusy) setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              data-testid="video-dropzone"
              className={`rounded-xl border-2 border-dashed transition-colors p-8 sm:p-12 text-center ${
                isDragging
                  ? 'border-[#8B5CF6] bg-[#1C1633]'
                  : 'border-[#2D284C] bg-[#0F1320] hover:border-[#493D7A]'
              }`}
            >
              <div className="mx-auto max-w-lg space-y-5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#352B5C] bg-[#171429] text-[#A78BFA]">
                  <Film className="h-6 w-6" aria-hidden="true" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-lg font-semibold text-white">
                    {isDragging ? 'Release video clip to inspect' : 'Drop a local video clip to stage'}
                  </h2>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    Supports MP4, WebM, MOV, and MKV containers up to 500 MB. Stage 1 validates stream
                    metadata locally and mounts the dual Original &amp; Processed video comparison monitors.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#6D28D9] disabled:opacity-50 transition-colors whitespace-nowrap min-h-[42px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B5CF6]"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>Select Video Clip</span>
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 pt-2 text-xs text-[#7B8BA8]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#A78BFA] shrink-0" aria-hidden="true" />
                  <span>Local browser inspection · Zero cloud upload</span>
                </div>
              </div>
            </div>
          ) : (
            /* Loaded Dual Video Monitor + Timeline Shell */
            <div className="rounded-xl border border-[#252847] bg-[#0F1420] overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 sm:p-5 bg-[#0A0D13]">
                {/* Original Video Stream Monitor */}
                <div className="flex flex-col rounded-lg border border-[#222B45] bg-[#0E131D] overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#1A243B] px-3.5 py-2 text-xs">
                    <span className="font-medium text-white">Original Stream</span>
                    <span className="font-mono text-[#94A3B8] tabular-nums">
                      {formatDimensions(asset.width, asset.height)}
                    </span>
                  </div>
                  <div className="flex aspect-video items-center justify-center bg-black">
                    <video
                      ref={videoRef}
                      src={asset.objectUrl}
                      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                      onEnded={() => setIsPlaying(false)}
                      className="h-full w-full object-contain"
                      playsInline
                    />
                  </div>
                </div>

                {/* Processed Video Stream Monitor (Honest Stage 1 Standby) */}
                <div className="flex flex-col rounded-lg border border-[#222B45] bg-[#0E131D] overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#1A243B] px-3.5 py-2 text-xs">
                    <span className="font-medium text-[#A78BFA]">Processed Stream</span>
                    <span className="text-[#94A3B8]">Awaiting Phase 3 Engine</span>
                  </div>
                  <div className="flex aspect-video flex-col items-center justify-center p-6 text-center studio-blueprint-grid-violet bg-[#0B0C16]">
                    <div className="max-w-xs space-y-2.5">
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#352B5C] bg-[#161329] text-[#A78BFA]">
                        <Layers className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="text-sm font-semibold text-white">Frame Output Standby</h3>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">
                        Synchronized comparison output for Phase 3 temporal denoising and restoration
                        engines. No simulated playback filters are applied in Stage 1.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Local Timeline & Transport Scrubber */}
              <div className="border-t border-[#1D2840] bg-[#121725] px-4 py-3.5 space-y-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlayback}
                    aria-label={isPlaying ? 'Pause video preview' : 'Play video preview'}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#7C3AED] text-white hover:bg-[#6D28D9] transition-colors shrink-0"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <label htmlFor="video-timeline-scrubber" className="sr-only">
                    Timeline playback position
                  </label>
                  <input
                    id="video-timeline-scrubber"
                    type="range"
                    min={0}
                    max={asset.durationSeconds || 1}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    className="flex-1 accent-[#8B5CF6]"
                  />

                  <span className="font-mono text-xs text-[#CBD5E1] tabular-nums whitespace-nowrap">
                    {formatDuration(currentTime)} / {formatDuration(asset.durationSeconds)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Dual-Monitor Architecture Preview Strip when empty */}
          {!asset && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#1E2942] bg-[#101624] p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-white">Original &amp; Processed Monitors</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Once a local clip is dropped, the left monitor plays the original source stream while
                  the right monitor reserves synchronized frame-buffer space for Phase 3 restoration output.
                </p>
              </div>
              <div className="rounded-xl border border-[#1E2942] bg-[#101624] p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-white">Decoupled Video Pipeline</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Video ingestion, container metadata parsing, and future temporal restoration contracts
                  live exclusively inside <span className="font-mono text-[#C4B5FD]">modules/video</span>,
                  isolated from still-image workflows.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Inspector Sidebar */}
        <aside className="space-y-5">
          {/* Stream Metadata */}
          <section className="rounded-xl border border-[#1E2942] bg-[#101624] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-white">Stream Inspection</h2>

            {asset ? (
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Clip</dt>
                  <dd className="font-medium text-white truncate max-w-[180px]" title={asset.name}>
                    {asset.name}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Frame Size</dt>
                  <dd className="font-mono text-[#CBD5E1] tabular-nums">
                    {formatDimensions(asset.width, asset.height)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Aspect Ratio</dt>
                  <dd className="font-mono text-[#CBD5E1] tabular-nums">
                    {formatAspectRatio(asset.width, asset.height)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Duration</dt>
                  <dd className="font-mono text-[#CBD5E1] tabular-nums">
                    {formatDuration(asset.durationSeconds)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">File Size</dt>
                  <dd className="font-mono text-[#CBD5E1] tabular-nums">
                    {formatFileSize(asset.sizeBytes)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Container</dt>
                  <dd className="font-mono text-[#CBD5E1]">{asset.mimeType}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Load a local MP4, WebM, MOV, or MKV clip to read frame resolution, aspect ratio, and
                stream duration directly in your browser.
              </p>
            )}
          </section>

          {/* Planned Phase 3 Video Engine Slots */}
          <section className="rounded-xl border border-[#1E2942] bg-[#101624] p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-white">Video Engine Slots</h2>
              <p className="text-xs text-[#7B8BA8] leading-relaxed">
                Separate Phase 3 temporal engine contracts. Selecting a planned engine reports its
                current integration status transparently.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                aria-label="Frame Extraction — Planned for Phase 3"
                onClick={() =>
                  handleInvokePlannedEngine('Frame Extraction & Timeline Decoder', 'Phase 3')
                }
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#242345] bg-[#141528] px-3.5 py-2.5 text-left hover:border-[#423873] transition-colors min-h-[44px]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Film className="h-4 w-4 text-[#A78BFA] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-white truncate">
                      Frame Extraction
                    </span>
                    <span className="block text-[11px] text-[#7B8BA8]">Planned · Phase 3</span>
                  </span>
                </span>
                <Clock className="h-3.5 w-3.5 text-[#7B8BA8] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Temporal Detection — Planned for Phase 3"
                onClick={() =>
                  handleInvokePlannedEngine('Temporal Artifact & Flicker Detector', 'Phase 3')
                }
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#242345] bg-[#141528] px-3.5 py-2.5 text-left hover:border-[#423873] transition-colors min-h-[44px]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ScanLine className="h-4 w-4 text-[#A78BFA] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-white truncate">
                      Temporal Detection
                    </span>
                    <span className="block text-[11px] text-[#7B8BA8]">Planned · Phase 3</span>
                  </span>
                </span>
                <Clock className="h-3.5 w-3.5 text-[#7B8BA8] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Temporal Restoration — Planned for Phase 3"
                onClick={() =>
                  handleInvokePlannedEngine('Multi-Frame Video Restoration Engine', 'Phase 3')
                }
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#242345] bg-[#141528] px-3.5 py-2.5 text-left hover:border-[#423873] transition-colors min-h-[44px]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Cpu className="h-4 w-4 text-[#A78BFA] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-white truncate">
                      Temporal Restoration
                    </span>
                    <span className="block text-[11px] text-[#7B8BA8]">Planned · Phase 3</span>
                  </span>
                </span>
                <Clock className="h-3.5 w-3.5 text-[#7B8BA8] shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="border-t border-[#1A243B] pt-4">
              <button
                type="button"
                onClick={() =>
                  handleInvokePlannedEngine('Video Restoration Pipeline', 'Phase 3')
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#423275] bg-[#21193D] px-4 py-2.5 text-xs font-medium text-[#C4B5FD] hover:bg-[#2C2054] hover:text-white transition-colors whitespace-nowrap min-h-[42px]"
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Run Video Restoration</span>
              </button>
              <p className="mt-2 text-[11px] text-[#7B8BA8] text-center">
                {VIDEO_ENGINE_MODULES.filter((m) => m.status === 'planned').length} video engines
                awaiting Phase 3 implementation
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
