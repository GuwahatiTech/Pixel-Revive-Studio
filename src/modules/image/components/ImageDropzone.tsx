import { ImagePlus, ShieldCheck, Upload } from 'lucide-react';
import { useState, type DragEvent } from 'react';

interface ImageDropzoneProps {
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onTriggerFilePicker: () => void;
  disabled?: boolean;
}

export function ImageDropzone({
  onFileSelected,
  onLoadSample,
  onTriggerFilePicker,
  disabled = false,
}: ImageDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-testid="image-dropzone"
      className={`rounded-xl border-2 border-dashed transition-colors p-8 sm:p-12 text-center ${
        isDragging
          ? 'border-[#3B82F6] bg-[#13203B]'
          : 'border-[#253352] bg-[#0F1420] hover:border-[#344A75]'
      }`}
    >
      <div className="mx-auto max-w-lg space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#243354] bg-[#141D30] text-[#60A5FA]">
          <Upload className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-white">
            {isDragging ? 'Release image to stage locally' : 'Drop a still image to inspect'}
          </h2>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Drag and drop a PNG, JPEG, WebP, BMP, or TIFF file up to 50 MB. Your image is decoded
            strictly inside your browser memory and mounted into the Original vs. Processed comparison
            stage.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            disabled={disabled}
            onClick={onTriggerFilePicker}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors whitespace-nowrap min-h-[42px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>Select Image File</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={onLoadSample}
            className="inline-flex items-center gap-2 rounded-lg border border-[#28385A] bg-[#151E31] px-4 py-2.5 text-sm font-medium text-[#E2E8F0] hover:bg-[#1D2A44] hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap min-h-[42px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            <span>Load Sample Photograph</span>
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 pt-2 text-xs text-[#7B8BA8]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" aria-hidden="true" />
          <span>Local browser staging · Tracked Object URL memory</span>
        </div>
      </div>
    </div>
  );
}
