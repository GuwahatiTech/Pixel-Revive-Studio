import { Menu, Upload, ArrowRight } from 'lucide-react';
import type { WorkspaceRoute } from '../modules/core/types';

interface TopBarProps {
  activeRoute: WorkspaceRoute;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
}

const ROUTE_META: Record<
  WorkspaceRoute,
  { section: string; primaryLabel: string; accent: 'blue' | 'violet'; isUpload: boolean }
> = {
  dashboard: {
    section: 'Dashboard',
    primaryLabel: 'Open Image Workspace',
    accent: 'blue',
    isUpload: false,
  },
  image: {
    section: 'Image Restoration',
    primaryLabel: 'Upload Image',
    accent: 'blue',
    isUpload: true,
  },
  video: {
    section: 'Video Restoration',
    primaryLabel: 'Upload Video',
    accent: 'violet',
    isUpload: true,
  },
  architecture: {
    section: 'Architecture & Privacy',
    primaryLabel: 'Open Image Workspace',
    accent: 'blue',
    isUpload: false,
  },
};

export function TopBar({ activeRoute, onOpenMobileMenu, onPrimaryAction }: TopBarProps) {
  const meta = ROUTE_META[activeRoute];
  const buttonStyle =
    meta.accent === 'violet'
      ? 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white'
      : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#1A243B] bg-[#0B0E14]/95 px-4 sm:px-6 backdrop-blur-sm">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg border border-[#222E47] bg-[#121826] text-[#CBD5E1] hover:text-white shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-[#7B8BA8] whitespace-nowrap">PixelRevive Studio</span>
          <span className="hidden sm:inline text-[#3D4D6B]" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-white truncate">{meta.section}</span>
        </nav>
      </div>

      <button
        type="button"
        onClick={onPrimaryAction}
        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${buttonStyle}`}
      >
        {meta.isUpload ? (
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{meta.primaryLabel}</span>
      </button>
    </header>
  );
}
