import { Clock, Cpu, RefreshCw, ScanSearch, Scissors, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ErrorBanner } from '../../../components/ErrorBanner';
import { ProgressBanner } from '../../../components/ProgressBanner';
import { createEngineNotImplementedError, createIdleJob, transitionJobState } from '../../core/pipeline';
import { revokeTrackedObjectUrl } from '../../core/privacy';
import type { ProcessingJobState, SessionMediaRecord } from '../../core/types';
import {
  formatAspectRatio,
  formatDimensions,
  formatFileSize,
  formatMegapixels,
} from '../../core/validation';
import { IMAGE_ENGINE_MODULES, type ImageAssetState } from '../contracts';
import { loadLocalImageFile, loadSampleImageAsset } from '../loader';
import { ImageComparisonStage } from './ImageComparisonStage';
import { ImageDropzone } from './ImageDropzone';

interface ImageWorkspaceProps {
  asset: ImageAssetState | null;
  onAssetChange: (asset: ImageAssetState | null) => void;
  onRecordMedia: (record: SessionMediaRecord) => void;
  uploadTriggerCount: number;
}

export function ImageWorkspace({
  asset,
  onAssetChange,
  onRecordMedia,
  uploadTriggerCount,
}: ImageWorkspaceProps) {
  const [job, setJob] = useState<ProcessingJobState>(() => createIdleJob());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastTriggerRef = useRef(uploadTriggerCount);

  useEffect(() => {
    if (uploadTriggerCount > lastTriggerRef.current) {
      lastTriggerRef.current = uploadTriggerCount;
      fileInputRef.current?.click();
    }
  }, [uploadTriggerCount]);

  const isBusy = job.stage === 'validating' || job.stage === 'decoding' || job.stage === 'staging';

  const commitLoadedAsset = (nextAsset: ImageAssetState) => {
    if (asset && asset.objectUrl !== nextAsset.objectUrl) {
      revokeTrackedObjectUrl(asset.objectUrl);
    }
    onAssetChange(nextAsset);
    onRecordMedia({
      id: nextAsset.id,
      name: nextAsset.name,
      domain: 'image',
      mimeType: nextAsset.mimeType,
      sizeBytes: nextAsset.sizeBytes,
      width: nextAsset.width,
      height: nextAsset.height,
      loadedAt: nextAsset.loadedAt,
      isSample: nextAsset.isSample,
    });
  };

  const handleFileSelected = async (file: File) => {
    const result = await loadLocalImageFile(file, (update) => {
      setJob(transitionJobState(update.stage, update.progress, update.message));
    });

    if (result.error) {
      setJob(transitionJobState('error', 100, result.error.title, result.error));
      return;
    }

    if (result.asset) {
      commitLoadedAsset(result.asset);
    }
  };

  const handleLoadSample = async () => {
    const result = await loadSampleImageAsset((update) => {
      setJob(transitionJobState(update.stage, update.progress, update.message));
    });

    if (result.error) {
      setJob(transitionJobState('error', 100, result.error.title, result.error));
      return;
    }

    if (result.asset) {
      commitLoadedAsset(result.asset);
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
    event.target.value = '';
  };

  const handleClearMedia = () => {
    if (asset) {
      revokeTrackedObjectUrl(asset.objectUrl);
    }
    onAssetChange(null);
    setJob(createIdleJob());
  };

  const handleInvokePlannedEngine = (engineName: string, targetPhase: string) => {
    const error = createEngineNotImplementedError('image', engineName, targetPhase);
    setJob(transitionJobState('error', 100, error.title, error));
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 pb-12">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/bmp,image/tiff,.png,.jpg,.jpeg,.webp,.bmp,.tif,.tiff"
        onChange={handleInputChange}
        aria-label="Upload local image file"
        className="hidden"
      />

      {/* Workspace Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#1A243B] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#60A5FA]">Still Media Workspace · Local Browser Engine</p>
          <h1 className="text-2xl font-semibold text-white">Image Restoration</h1>
        </div>

        {asset && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#28385A] bg-[#141D30] px-3.5 py-2 text-xs font-medium text-[#E2E8F0] hover:bg-[#1C2842] hover:text-white transition-colors whitespace-nowrap min-h-[38px]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replace Image</span>
            </button>
            <button
              type="button"
              onClick={handleClearMedia}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2C2433] bg-[#17131D] px-3.5 py-2 text-xs font-medium text-[#FCA5A5] hover:bg-[#241720] hover:text-white transition-colors whitespace-nowrap min-h-[38px]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Media</span>
            </button>
          </div>
        )}
      </div>

      {/* Feedback Banners */}
      <ProgressBanner job={job} accent="blue" />
      <ErrorBanner
        error={job.error}
        onDismiss={() =>
          setJob(asset ? transitionJobState('ready', 100, 'Image staged locally.') : createIdleJob())
        }
      />

      {/* Main Studio Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        {/* Left/Center: Dropzone or Comparison Workspace */}
        <div className="min-w-0 space-y-4">
          {asset ? (
            <ImageComparisonStage asset={asset} />
          ) : (
            <ImageDropzone
              onFileSelected={(file) => void handleFileSelected(file)}
              onLoadSample={() => void handleLoadSample()}
              onTriggerFilePicker={() => fileInputRef.current?.click()}
              disabled={isBusy}
            />
          )}
        </div>

        {/* Right Inspector Sidebar */}
        <aside className="space-y-5">
          {/* Source Metadata Card */}
          <section className="rounded-xl border border-[#1E2942] bg-[#101624] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-white">Source Inspection</h2>

            {asset ? (
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">File</dt>
                  <dd className="font-medium text-white truncate max-w-[180px]" title={asset.name}>
                    {asset.name}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Dimensions</dt>
                  <dd className="font-mono text-[#CBD5E1] tabular-nums">
                    {formatDimensions(asset.width, asset.height)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Resolution</dt>
                  <dd className="font-mono text-[#CBD5E1] tabular-nums">
                    {formatMegapixels(asset.width, asset.height)} · {formatAspectRatio(asset.width, asset.height)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Size</dt>
                  <dd className="font-mono text-[#CBD5E1] tabular-nums">
                    {formatFileSize(asset.sizeBytes)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Format</dt>
                  <dd className="font-mono text-[#CBD5E1]">{asset.mimeType}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#7B8BA8]">Locality</dt>
                  <dd className="text-[#60A5FA]">Browser Memory Only</dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Load a local image or the bundled archival sample to inspect dimensions, aspect ratio,
                and pixel buffer metadata.
              </p>
            )}
          </section>

          {/* Planned Phase 2 Modular Engines */}
          <section className="rounded-xl border border-[#1E2942] bg-[#101624] p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-white">Engine Pipeline Slots</h2>
              <p className="text-xs text-[#7B8BA8] leading-relaxed">
                Modular contracts ready for Phase 2 integration. Unfinished engines are clearly labeled
                and never simulated.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                aria-label="Selection and Masking — Planned for Phase 2"
                onClick={() =>
                  handleInvokePlannedEngine('Precision Selection & Masking Engine', 'Phase 2')
                }
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#1F2C47] bg-[#131B2D] px-3.5 py-2.5 text-left hover:border-[#30456E] transition-colors min-h-[44px]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Scissors className="h-4 w-4 text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-white truncate">
                      Selection &amp; Masking
                    </span>
                    <span className="block text-[11px] text-[#7B8BA8]">Planned · Phase 2</span>
                  </span>
                </span>
                <Clock className="h-3.5 w-3.5 text-[#7B8BA8] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Artifact Detection — Planned for Phase 2"
                onClick={() =>
                  handleInvokePlannedEngine('Artifact & Defect Detection Engine', 'Phase 2')
                }
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#1F2C47] bg-[#131B2D] px-3.5 py-2.5 text-left hover:border-[#30456E] transition-colors min-h-[44px]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ScanSearch className="h-4 w-4 text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-white truncate">
                      Artifact Detection
                    </span>
                    <span className="block text-[11px] text-[#7B8BA8]">Planned · Phase 2</span>
                  </span>
                </span>
                <Clock className="h-3.5 w-3.5 text-[#7B8BA8] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Restoration Engine — Planned for Phase 2"
                onClick={() =>
                  handleInvokePlannedEngine('Image Restoration & Recovery Engine', 'Phase 2')
                }
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#1F2C47] bg-[#131B2D] px-3.5 py-2.5 text-left hover:border-[#30456E] transition-colors min-h-[44px]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Cpu className="h-4 w-4 text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-white truncate">
                      Restoration Engine
                    </span>
                    <span className="block text-[11px] text-[#7B8BA8]">Planned · Phase 2</span>
                  </span>
                </span>
                <Clock className="h-3.5 w-3.5 text-[#7B8BA8] shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="border-t border-[#1A243B] pt-4">
              <button
                type="button"
                onClick={() =>
                  handleInvokePlannedEngine('Image Restoration Pipeline', 'Phase 2')
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#2B4375] bg-[#152442] px-4 py-2.5 text-xs font-medium text-[#93C5FD] hover:bg-[#1B3058] hover:text-white transition-colors whitespace-nowrap min-h-[42px]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Run Restoration Pipeline</span>
              </button>
              <p className="mt-2 text-[11px] text-[#7B8BA8] text-center">
                {IMAGE_ENGINE_MODULES.filter((m) => m.status === 'planned').length} image engines
                awaiting Phase 2 implementation
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
