import { useCallback, useEffect, useState } from 'react';
import { ArchitecturePrivacyView } from './components/ArchitecturePrivacyView';
import { DashboardView } from './components/DashboardView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { revokeAllTrackedObjectUrls, revokeTrackedObjectUrl } from './modules/core/privacy';
import type { SessionMediaRecord, WorkspaceRoute } from './modules/core/types';
import { ImageWorkspace } from './modules/image/components/ImageWorkspace';
import type { ImageAssetState } from './modules/image/contracts';
import { VideoWorkspace } from './modules/video/components/VideoWorkspace';
import type { VideoAssetState } from './modules/video/contracts';

export default function App() {
  const [activeRoute, setActiveRoute] = useState<WorkspaceRoute>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [imageAsset, setImageAsset] = useState<ImageAssetState | null>(null);
  const [videoAsset, setVideoAsset] = useState<VideoAssetState | null>(null);
  const [sessionHistory, setSessionHistory] = useState<SessionMediaRecord[]>([]);

  const [imageUploadTrigger, setImageUploadTrigger] = useState(0);
  const [videoUploadTrigger, setVideoUploadTrigger] = useState(0);

  useEffect(() => {
    const handlePageHide = () => {
      revokeAllTrackedObjectUrls();
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      revokeAllTrackedObjectUrls();
    };
  }, []);

  const handleImageAssetChange = useCallback((nextAsset: ImageAssetState | null) => {
    setImageAsset((prev) => {
      if (prev && prev.objectUrl !== nextAsset?.objectUrl) {
        revokeTrackedObjectUrl(prev.objectUrl);
      }
      return nextAsset;
    });
  }, []);

  const handleVideoAssetChange = useCallback((nextAsset: VideoAssetState | null) => {
    setVideoAsset((prev) => {
      if (prev && prev.objectUrl !== nextAsset?.objectUrl) {
        revokeTrackedObjectUrl(prev.objectUrl);
      }
      return nextAsset;
    });
  }, []);

  const handleRecordMedia = useCallback((record: SessionMediaRecord) => {
    setSessionHistory((prev) => {
      const filtered = prev.filter((item) => item.name !== record.name || item.domain !== record.domain);
      return [record, ...filtered].slice(0, 12);
    });
  }, []);

  const handlePrimaryTopBarAction = () => {
    if (activeRoute === 'image') {
      setImageUploadTrigger((c) => c + 1);
      return;
    }
    if (activeRoute === 'video') {
      setVideoUploadTrigger((c) => c + 1);
      return;
    }
    setActiveRoute('image');
  };

  const handlePurgeAllSessionMedia = useCallback(() => {
    revokeAllTrackedObjectUrls();
    setImageAsset(null);
    setVideoAsset(null);
    setSessionHistory([]);
  }, []);

  return (
    <div className="min-h-screen flex bg-[#0B0E14] text-[#E6ECF8]">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        sessionCount={sessionHistory.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeRoute={activeRoute}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={handlePrimaryTopBarAction}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeRoute === 'dashboard' && (
            <DashboardView
              onNavigate={setActiveRoute}
              sessionHistory={sessionHistory}
              onClearHistory={() => setSessionHistory([])}
            />
          )}

          {activeRoute === 'image' && (
            <ImageWorkspace
              asset={imageAsset}
              onAssetChange={handleImageAssetChange}
              onRecordMedia={handleRecordMedia}
              uploadTriggerCount={imageUploadTrigger}
            />
          )}

          {activeRoute === 'video' && (
            <VideoWorkspace
              asset={videoAsset}
              onAssetChange={handleVideoAssetChange}
              onRecordMedia={handleRecordMedia}
              uploadTriggerCount={videoUploadTrigger}
            />
          )}

          {activeRoute === 'architecture' && (
            <ArchitecturePrivacyView onPurgeSessionMedia={handlePurgeAllSessionMedia} />
          )}
        </main>
      </div>
    </div>
  );
}
