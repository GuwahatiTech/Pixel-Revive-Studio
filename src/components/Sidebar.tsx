import { Film, ImageIcon, LayoutDashboard, Layers, ShieldCheck, X } from 'lucide-react';
import type { WorkspaceRoute } from '../modules/core/types';
import { StudioLogo } from './StudioLogo';

interface SidebarProps {
  activeRoute: WorkspaceRoute;
  onNavigate: (route: WorkspaceRoute) => void;
  sessionCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  route: WorkspaceRoute;
  label: string;
  accent: 'blue' | 'violet' | 'neutral';
  icon: typeof LayoutDashboard;
}> = [
  { route: 'dashboard', label: 'Dashboard', accent: 'neutral', icon: LayoutDashboard },
  { route: 'image', label: 'Image Restoration', accent: 'blue', icon: ImageIcon },
  { route: 'video', label: 'Video Restoration', accent: 'violet', icon: Film },
  { route: 'architecture', label: 'Architecture & Privacy', accent: 'neutral', icon: Layers },
];

export function Sidebar({
  activeRoute,
  onNavigate,
  sessionCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (route: WorkspaceRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0D111A] border-r border-[#1E2942]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#1A243B]">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B82F6] rounded-md"
        >
          <StudioLogo />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#172033] hover:text-white transition-colors"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-5 pt-4 pb-2">
        <p className="text-xs font-medium text-[#7B8BA8]">Workspaces</p>
      </div>

      <nav aria-label="Primary studio navigation" className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.route;

          let activeClasses = 'bg-[#172136] text-white';
          let iconClass = 'text-[#94A3B8]';

          if (isActive && item.accent === 'blue') {
            activeClasses = 'bg-[#162442] text-white';
            iconClass = 'text-[#60A5FA]';
          } else if (isActive && item.accent === 'violet') {
            activeClasses = 'bg-[#211A3B] text-white';
            iconClass = 'text-[#A78BFA]';
          } else if (isActive) {
            iconClass = 'text-[#60A5FA]';
          }

          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleSelect(item.route)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap min-h-[42px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
                isActive ? activeClasses : 'text-[#A3B3CE] hover:bg-[#141B2B] hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-[#1A243B] space-y-3">
        <div className="rounded-lg border border-[#1E2B45] bg-[#111827] px-3.5 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#E2E8F0]">
            <ShieldCheck className="h-4 w-4 text-[#60A5FA] shrink-0" aria-hidden="true" />
            <span>Local-First Privacy</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
            Stage 1 decodes media locally in browser memory with tracked Object URLs.
          </p>
          <p className="mt-2 text-xs text-[#7B8BA8] tabular-nums">
            Session items: <span className="text-[#CBD5E1] font-mono">{sessionCount}</span>
          </p>
        </div>

        <div className="px-1 flex items-center justify-between text-xs text-[#7B8BA8]">
          <span>GuwahatiTech</span>
          <span aria-hidden="true">·</span>
          <span>Stage 1 Shell</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
