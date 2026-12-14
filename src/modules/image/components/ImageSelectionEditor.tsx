import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  createPolygonMask,
  createRectangleMask,
  paintBrushSegment,
  featherSelectionMask,
  type SelectionMask,
  type SelectionPoint,
} from '../selection/selectionEngine';
import { exportSelectionMask } from '../selection/maskExport';import type { ImageAssetState } from '../contracts';

type SelectionTool = 'rectangle' | 'brush' | 'polygon';

interface ImageSelectionEditorProps {
  asset: ImageAssetState;
}

const MAX_HISTORY = 5;
const MAX_SELECTION_PIXELS = 16_000_000;


  
export function ImageSelectionEditor({ asset }: ImageSelectionEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<SelectionPoint | null>(null);
  const brushWorkingMaskRef = useRef<SelectionMask | null>(null);
const brushLastPointRef = useRef<SelectionPoint | null>(null);

  const [dimensions, setDimensions] = useState({
    width: asset.width,
    height: asset.height,
  });
  const [mask, setMask] = useState<SelectionMask | null>(null);
  const [history, setHistory] = useState<SelectionMask[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [tool, setTool] = useState<SelectionTool>('rectangle');
  const [brushSize, setBrushSize] = useState(24);
  const [featherRadius, setFeatherRadius] = useState(5);
  const [isExporting, setIsExporting] = useState(false);
  const [polygonPoints, setPolygonPoints] = useState<SelectionPoint[]>([]);
  const [previewMask, setPreviewMask] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const image = new Image();

    image.onload = () => {
      if (!active) return;

    const width = image.naturalWidth;
const height = image.naturalHeight;

if (
  !Number.isSafeInteger(width) ||
  !Number.isSafeInteger(height) ||
  width <= 0 ||
  height <= 0 ||
  width * height > MAX_SELECTION_PIXELS
) {
  setMask(null);
  setHistory([]);
  setHistoryIndex(-1);
  setError(
    'This image exceeds the selection editor limit of 16 megapixels. Use a smaller image for selection editing.',
  );
  return;
}

const emptyMask: SelectionMask = {
  width,
  height,
  data: new Uint8Array(width * height),
};

      setDimensions({ width, height });
      setMask(emptyMask);
      setHistory([emptyMask]);
      setHistoryIndex(0);
      setPolygonPoints([]);
      setPreviewMask(false);
      setError('');
    };

    image.onerror = () => {
      if (active) setError('The source image could not be loaded into the selection editor.');
    };

    image.src = asset.objectUrl;

    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [asset.id, asset.objectUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !mask) return;

    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    const context = canvas.getContext('2d');
    if (!context) return;

    const imageData = context.createImageData(dimensions.width, dimensions.height);

        if (previewMask) {
      for (let index = 0; index < mask.data.length; index += 1) {
        const value = mask.data[index];

        if (value > 0) {
          const offset = index * 4;
          imageData.data[offset] = 59;
          imageData.data[offset + 1] = 130;
          imageData.data[offset + 2] = 246;
          imageData.data[offset + 3] = Math.round((value / 255) * 150);
        }
      }
    }

    context.putImageData(imageData, 0, 0);

// Live polygon preview
if (polygonPoints.length > 0) {
  context.save();

  context.lineWidth = Math.max(
    2,
    Math.min(dimensions.width, dimensions.height) * 0.002,
  );
  context.strokeStyle = '#38BDF8';
  context.fillStyle = 'rgba(56, 189, 248, 0.18)';

  context.beginPath();
  context.moveTo(polygonPoints[0].x, polygonPoints[0].y);

  for (let index = 1; index < polygonPoints.length; index += 1) {
    context.lineTo(polygonPoints[index].x, polygonPoints[index].y);
  }

  if (polygonPoints.length >= 3) {
    context.closePath();
    context.fill();
  }

  context.stroke();

  polygonPoints.forEach((point) => {
    context.beginPath();
    context.arc(
      point.x,
      point.y,
      Math.max(4, Math.min(dimensions.width, dimensions.height) * 0.006),
      0,
      Math.PI * 2,
    );
    context.fillStyle = '#FACC15';
    context.fill();
    context.strokeStyle = '#FFFFFF';
    context.stroke();
  });

  context.restore();
}
  }, [dimensions, mask, previewMask, polygonPoints]);

  const getImagePoint = (
    event: PointerEvent<HTMLCanvasElement>,
  ): SelectionPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return null;

    return {
      x: Math.max(
        0,
        Math.min(dimensions.width, ((event.clientX - bounds.left) / bounds.width) * dimensions.width),
      ),
      y: Math.max(
        0,
        Math.min(dimensions.height, ((event.clientY - bounds.top) / bounds.height) * dimensions.height),
      ),
    };
  };

  const commitMask = (nextMask: SelectionMask) => {
    const nextHistory = history.slice(0, historyIndex + 1);
    nextHistory.push(nextMask);

    if (nextHistory.length > MAX_HISTORY + 1) {
      nextHistory.shift();
    }

    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    setMask(nextMask);
    setPreviewMask(true);
    setError('');
  };

const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
  if (!mask) return;

  const point = getImagePoint(event);
  if (!point) return;

  if (tool === 'polygon') {
    setPolygonPoints((current) => [...current, point]);
    return;
  }

  event.currentTarget.setPointerCapture(event.pointerId);

  if (tool === 'rectangle') {
    dragStartRef.current = point;
    return;
  }

  const workingMask: SelectionMask = {
    width: mask.width,
    height: mask.height,
    data: new Uint8Array(mask.data),
  };

  paintBrushSegment(workingMask, point, point, brushSize / 2);

  brushWorkingMaskRef.current = workingMask;
  brushLastPointRef.current = point;

  setMask({ ...workingMask });
  setPreviewMask(true);
};
  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!mask) return;

    const point = getImagePoint(event);
    if (!point) return;

    if (tool === 'rectangle' && dragStartRef.current) {
      const start = dragStartRef.current;
      const x = Math.min(start.x, point.x);
      const y = Math.min(start.y, point.y);
      const width = Math.abs(point.x - start.x);
      const height = Math.abs(point.y - start.y);

      if (width > 0 && height > 0) {
        try {
          const nextMask = createRectangleMask(
            dimensions.width,
            dimensions.height,
            { x, y, width, height },
          );
          setMask(nextMask);
          setPreviewMask(true);
        } catch {
          // Ignore incomplete pointer movement.
        }
      }
    }

    if (
  tool === 'brush' &&
  brushWorkingMaskRef.current &&
  brushLastPointRef.current
) {
  try {
    paintBrushSegment(
      brushWorkingMaskRef.current,
      brushLastPointRef.current,
      point,
      brushSize / 2,
    );

    brushLastPointRef.current = point;

    setMask({ ...brushWorkingMaskRef.current });
    setPreviewMask(true);
  } catch {
    setError('Unable to update the brush selection.');
  }
}
  };

  const handlePointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'rectangle' && dragStartRef.current) {
      const start = dragStartRef.current;
      const end = getImagePoint(event);
      dragStartRef.current = null;

      if (!end) return;

      const x = Math.min(start.x, end.x);
      const y = Math.min(start.y, end.y);
      const width = Math.abs(end.x - start.x);
      const height = Math.abs(end.y - start.y);

      if (width < 1 || height < 1) {
        setMask(history[historyIndex] ?? null);
        return;
      }

      try {
        commitMask(
          createRectangleMask(dimensions.width, dimensions.height, {
            x,
            y,
            width,
            height,
          }),
        );
      } catch {
        setError('The rectangle selection is outside the image bounds.');
      }
    }

    if (tool === 'brush' && brushWorkingMaskRef.current) {
  const workingMask = brushWorkingMaskRef.current;
  const lastPoint = brushLastPointRef.current;
  const endPoint = getImagePoint(event);

  brushWorkingMaskRef.current = null;
  brushLastPointRef.current = null;

  try {
    if (endPoint && lastPoint) {
      paintBrushSegment(
        workingMask,
        lastPoint,
        endPoint,
        brushSize / 2,
      );
    }

    commitMask(workingMask);
  } catch {
    setError('Unable to finish the brush selection.');
  }
}
  };

  const finishPolygon = () => {
    if (polygonPoints.length < 3) {
      setError('Add at least three points to finish a polygon.');
      return;
    }

    try {
      commitMask(
        createPolygonMask(dimensions.width, dimensions.height, polygonPoints),
      );
      setPolygonPoints([]);
    } catch {
      setError('Unable to finish the polygon selection.');
    }
  };

  const undo = () => {
    if (historyIndex <= 0) return;
    const nextIndex = historyIndex - 1;
    setHistoryIndex(nextIndex);
    setMask(history[nextIndex]);
    setPreviewMask(true);
    setPolygonPoints([]);
  };

  const redo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIndex = historyIndex + 1;
    setHistoryIndex(nextIndex);
    setMask(history[nextIndex]);
    setPreviewMask(true);
    setPolygonPoints([]);
  };
  const applyFeather = () => {
    if (!mask || selectedPixels === 0 || featherRadius === 0) return;

    try {
      commitMask(featherSelectionMask(mask, featherRadius));
    } catch {
      setError('Unable to feather the current selection.');
    }
  };
  const handleExport = async () => {
    if (!mask || selectedPixels === 0) return;

    setIsExporting(true);
    setError('');

    let downloadUrl = '';

    try {
      const blob = await exportSelectionMask(mask);
      downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      const safeName =
        asset.name
          .replace(/\.[^.]+$/, '')
          .replace(/[^a-z0-9-_]+/gi, '-') || 'image';

      link.href = downloadUrl;
      link.download = `${safeName}-selection-mask.png`;

      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setError('Unable to export the selection mask as PNG.');
    } finally {
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
      }

      setIsExporting(false);
    }
  };
  const clearSelection = () => {
    if (!mask) return;

    commitMask({
      width: dimensions.width,
      height: dimensions.height,
      data: new Uint8Array(dimensions.width * dimensions.height),
    });
    setPolygonPoints([]);
  };

  const selectedPixels = mask
    ? mask.data.reduce((total, value) => total + (value === 255 ? 1 : 0), 0)
    : 0;

  return (
    <section className="overflow-hidden rounded-xl border border-[#222E47] bg-[#0F1420]">
      <div className="border-b border-[#1D2840] bg-[#121826] px-4 py-3">
        <h2 className="text-sm font-semibold text-white">Image Selection Editor</h2>
        <p className="mt-1 text-xs text-[#94A3B8]">
          Select an area on the original image. Selection masks use original image pixels.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-[#1D2840] p-3">
        {(['rectangle', 'brush', 'polygon'] as const).map((selectionTool) => (
          <button
            key={selectionTool}
            type="button"
            onClick={() => {
              setTool(selectionTool);
              setPolygonPoints([]);
              setPreviewMask(true);
            }}
            aria-pressed={tool === selectionTool}
            className={`rounded-md border px-3 py-2 text-xs capitalize ${
              tool === selectionTool
                ? 'border-blue-500 bg-blue-600 text-white'
                : 'border-[#293750] bg-[#101827] text-[#CBD5E1]'
            }`}
          >
            {selectionTool}
          </button>
        ))}

        {tool === 'brush' && (
          <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
            Brush: {brushSize}px
            <input
              type="range"
              min="4"
              max="120"
              step="2"
              value={brushSize}
              onChange={(event) => setBrushSize(Number(event.target.value))}
              className="w-24 accent-blue-500"
            />
          </label>
        )}
        <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
          Feather: {featherRadius}px
          <input
            type="range"
            min="0"
            max="50"
            step="1"
            value={featherRadius}
            onChange={(event) => setFeatherRadius(Number(event.target.value))}
            className="w-24 accent-blue-500"
          />
        </label>
        <button
          type="button"
          onClick={applyFeather}
          disabled={!mask || selectedPixels === 0 || featherRadius === 0}
          className="rounded-md border border-blue-500/50 px-3 py-2 text-xs text-blue-300 disabled:opacity-40"
        >
          Apply Feather
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-[#1D2840] p-3">
        <button
          type="button"
          onClick={undo}
          disabled={historyIndex <= 0}
          className="rounded-md border border-[#293750] px-3 py-2 text-xs text-white disabled:opacity-40"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={historyIndex >= history.length - 1}
          className="rounded-md border border-[#293750] px-3 py-2 text-xs text-white disabled:opacity-40"
        >
          Redo
        </button>
        <button
          type="button"
          onClick={clearSelection}
          disabled={!mask || selectedPixels === 0}
          className="rounded-md border border-[#293750] px-3 py-2 text-xs text-white disabled:opacity-40"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={() => setPreviewMask((current) => !current)}
          disabled={!mask}
          aria-pressed={previewMask}
          className="rounded-md border border-blue-500/50 px-3 py-2 text-xs text-blue-300 disabled:opacity-40"
        >
          {previewMask ? 'Hide Mask' : 'Preview Mask'}
        </button>
        <button
          type="button"
          onClick={handleExport}
          disabled={!mask || selectedPixels === 0 || isExporting}
          className="rounded-md border border-emerald-500/50 px-3 py-2 text-xs text-emerald-300 disabled:opacity-40"
        >
          {isExporting ? 'Exporting...' : 'Export PNG'}
        </button>
        {tool === 'polygon' && (
          <button
            type="button"
            onClick={finishPolygon}
            disabled={polygonPoints.length < 3}
            className="rounded-md bg-blue-600 px-3 py-2 text-xs text-white disabled:opacity-40"
          >
            Finish Polygon ({polygonPoints.length})
          </button>
        )}
      </div>

      <div className="bg-[#080A0F] p-3 sm:p-4">
        {error && (
          <p role="alert" className="mb-3 rounded-md border border-red-500/40 bg-red-950/30 p-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <div className="relative mx-auto w-full overflow-hidden" style={{ maxWidth: '100%' }}>
          <img
            src={asset.objectUrl}
            alt={`Selection source: ${asset.name}`}
            draggable={false}
            className="pointer-events-none block h-auto w-full select-none"
          />
          <canvas
            ref={canvasRef}
            aria-label="Image selection canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="absolute inset-0 h-full w-full touch-none"
            style={{ cursor: tool === 'polygon' ? 'crosshair' : 'crosshair' }}
          />
        </div>

        <p className="mt-3 text-xs text-[#94A3B8]">
          Source: {dimensions.width} × {dimensions.height}px.
          Selected: {selectedPixels.toLocaleString()} pixels.
        </p>
        {polygonPoints.length > 0 && (
          <p className="mt-1 text-xs text-blue-300">
            Polygon points: {polygonPoints.length}. Select Finish Polygon when ready.
          </p>
        )}
      </div>
    </section>
  );
}
