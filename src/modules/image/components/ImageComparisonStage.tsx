import { Columns2, Eye, Layers, SplitSquareHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';
import { clampSplitPosition, formatDimensions } from '../../core/validation';
import type { ImageAssetState } from '../contracts';

export type ComparisonMode = 'side-by-side' | 'split' | 'original';
export type ZoomLevel = 'fit' | 50 | 100 | 200;

interface ImageComparisonStageProps {
  asset: ImageAssetState;
}

const ZOOM_STEPS: ZoomLevel[] = ['fit', 50, 100, 200];

export function ImageComparisonStage({ asset }: ImageComparisonStageProps) {
  const [mode, setMode] = useState<ComparisonMode>('side-by-side');
  const [zoom, setZoom] = useState<ZoomLevel>('fit');
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  const updateSplitFromClientX = (clientX: number) => {
    const el = splitContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(clampSplitPosition(raw));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateSplitFromClientX(event.clientX);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateSplitFromClientX(event.clientX);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const cycleZoom = (direction: -1 | 1) => {
    const idx = ZOOM_STEPS.indexOf(zoom);
    const nextIdx = Math.min(ZOOM_STEPS.length - 1, Math.max(0, idx + direction));
    setZoom(ZOOM_STEPS[nextIdx]);
  };

  const imageZoomStyle =
    zoom === 'fit'
      ? 'max-h-[460px] w-auto max-w-full object-contain'
      : zoom === 50
        ? 'w-1/2 h-auto object-contain'
        : zoom === 100
          ? 'w-full h-auto object-contain'
          : 'w-[200%] max-w-none h-auto object-contain';

  return (
    <div className="rounded-xl border border-[#222E47] bg-[#0F1420] overflow-hidden">
      {/* Viewport Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1D2840] bg-[#121826] px-4 py-3">
        <div
          role="group"
          aria-label="Preview comparison mode"
          className="inline-flex items-center gap-1 rounded-lg border border-[#1E2942] bg-[#0B0E14] p-1"
        >
          <button
            type="button"
            onClick={() => setMode('side-by-side')}
            aria-pressed={mode === 'side-by-side'}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'side-by-side'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Side-by-Side</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('split')}
            aria-pressed={mode === 'split'}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'split' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Split Curtain</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('original')}
            aria-pressed={mode === 'original'}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'original' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Original Only</span>
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => cycleZoom(-1)}
            disabled={zoom === 'fit'}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#222E47] bg-[#0D121D] text-[#CBD5E1] hover:text-white disabled:opacity-40 transition-colors"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div
            role="group"
            aria-label="Zoom scale"
            className="inline-flex items-center rounded-md border border-[#222E47] bg-[#0D121D] p-0.5"
          >
            {ZOOM_STEPS.map((step) => (
              <button
                key={String(step)}
                type="button"
                onClick={() => setZoom(step)}
                className={`rounded px-2 py-1 font-mono text-xs tabular-nums transition-colors whitespace-nowrap ${
                  zoom === step ? 'bg-[#1D2A44] text-white' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {step === 'fit' ? 'Fit' : `${step}%`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => cycleZoom(1)}
            disabled={zoom === 200}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#222E47] bg-[#0D121D] text-[#CBD5E1] hover:text-white disabled:opacity-40 transition-colors"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Preview Canvas Surface */}
      <div className="p-4 sm:p-5 bg-[#0A0D13]">
        {mode === 'side-by-side' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Original Area */}
            <div className="flex flex-col rounded-lg border border-[#1E2942] bg-[#0E131D] overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#1A243B] px-3.5 py-2 text-xs">
                <span className="font-medium text-white">Original Source</span>
                <span className="font-mono text-[#94A3B8] tabular-nums">
                  {formatDimensions(asset.width, asset.height)}
                </span>
              </div>
              <div className="flex min-h-[320px] max-h-[480px] items-center justify-center overflow-auto p-3 bg-[#080A0F]">
                <img
                  src={asset.objectUrl}
                  alt={`Original image: ${asset.name}`}
                  referrerPolicy="no-referrer"
                  className={imageZoomStyle}
                />
              </div>
            </div>

            {/* Processed Output Buffer Area (Honest Stage 1 State) */}
            <div className="flex flex-col rounded-lg border border-[#1E2942] bg-[#0E131D] overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#1A243B] px-3.5 py-2 text-xs">
                <span className="font-medium text-[#60A5FA]">Processed Output</span>
                <span className="text-[#94A3B8]">Awaiting Phase 2 Engine</span>
              </div>
              <div
                data-testid="processed-output-buffer"
                className="flex min-h-[320px] max-h-[480px] flex-col items-center justify-center p-6 text-center studio-blueprint-grid bg-[#090D16]"
              >
                <div className="max-w-xs space-y-3">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#243454] bg-[#11192B] text-[#60A5FA]">
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">
                    Output Buffer Standby
                  </h3>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    Target buffer allocated for{' '}
                    <span className="font-mono text-[#CBD5E1]">
                      {formatDimensions(asset.width, asset.height)}
                    </span>
                    . No simulated filters are applied in Stage 1—real restoration output will render
                    here once Phase 2 engines are connected.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {mode === 'split' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Left: Original Source ({splitPercent}%)</span>
              <span>Right: Processed Output Buffer ({100 - splitPercent}%)</span>
            </div>

            <div
              ref={splitContainerRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              data-testid="split-comparison-stage"
              className="relative h-[380px] sm:h-[440px] w-full overflow-hidden rounded-lg border border-[#1E2942] bg-[#080A0F] select-none touch-none cursor-ew-resize"
            >
              {/* Underlying Processed Buffer Layer (Right Side) */}
              <div className="absolute inset-0 flex flex-col items-center justify-center studio-blueprint-grid bg-[#090D16] p-6 text-center">
                <div className="ml-auto mr-6 max-w-[240px] space-y-2 text-right">
                  <p className="text-xs font-semibold text-[#60A5FA]">Processed Output Buffer</p>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    Awaiting Phase 2 restoration engine integration. Drag divider to test comparison
                    framing.
                  </p>
                </div>
              </div>

              {/* Clipped Original Layer (Left Side) */}
              <div
                className="absolute inset-0 flex items-center justify-center bg-[#080A0F] overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              >
                <img
                  src={asset.objectUrl}
                  alt={`Original image split preview: ${asset.name}`}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  style={{
                    transform:
                      zoom === 50
                        ? 'scale(0.65)'
                        : zoom === 200
                          ? 'scale(1.65)'
                          : 'scale(1)',
                  }}
                  className="h-full w-full object-contain transition-transform duration-150"
                />
              </div>

              {/* Split Curtain Divider Line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#3B82F6]"
                style={{ left: `${splitPercent}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[#60A5FA] bg-[#0F172A] text-white">
                  <SplitSquareHorizontal className="h-4 w-4" />
                </div>
              </div>

              {/* Quiet Corner Labels */}
              <span className="pointer-events-none absolute top-3 left-3 rounded bg-[#0B0E14]/85 px-2.5 py-1 text-xs font-medium text-white border border-[#222E47]">
                Original
              </span>
              <span className="pointer-events-none absolute top-3 right-3 rounded bg-[#0B0E14]/85 px-2.5 py-1 text-xs font-medium text-[#93C5FD] border border-[#222E47]">
                Processed (Standby)
              </span>
            </div>

            {/* Accessible Keyboard & Fine Slider Control */}
            <div className="flex items-center gap-3 px-1">
              <label htmlFor="split-position-slider" className="text-xs text-[#94A3B8] whitespace-nowrap">
                Split Divider
              </label>
              <input
                id="split-position-slider"
                type="range"
                min={5}
                max={95}
                value={splitPercent}
                onChange={(e) => setSplitPercent(clampSplitPosition(Number(e.target.value)))}
                className="flex-1 accent-[#3B82F6]"
              />
              <span className="font-mono text-xs text-[#CBD5E1] tabular-nums w-10 text-right">
                {splitPercent}%
              </span>
            </div>
          </div>
        )}

        {mode === 'original' && (
          <div className="flex flex-col rounded-lg border border-[#1E2942] bg-[#0E131D] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#1A243B] px-3.5 py-2 text-xs">
              <span className="font-medium text-white">Original Full Inspection</span>
              <span className="font-mono text-[#94A3B8] tabular-nums">
                {formatDimensions(asset.width, asset.height)}
              </span>
            </div>
            <div className="flex min-h-[360px] max-h-[520px] items-center justify-center overflow-auto p-4 bg-[#080A0F]">
              <img
                src={asset.objectUrl}
                alt={`Original full view: ${asset.name}`}
                referrerPolicy="no-referrer"
                className={imageZoomStyle}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
