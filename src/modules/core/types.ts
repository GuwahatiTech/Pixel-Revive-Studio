export type WorkspaceRoute = 'dashboard' | 'image' | 'video' | 'architecture';

export type MediaDomain = 'image' | 'video';

export type ProcessingStage =
  | 'idle'
  | 'validating'
  | 'decoding'
  | 'staging'
  | 'ready'
  | 'error';

export type EngineImplementationStatus = 'foundation-ready' | 'planned';

export type StudioErrorCode =
  | 'UNSUPPORTED_FORMAT'
  | 'FILE_TOO_LARGE'
  | 'EMPTY_FILE'
  | 'DECODE_FAILED'
  | 'ENGINE_NOT_IMPLEMENTED'
  | 'LOCAL_STORAGE_UNAVAILABLE';

export interface StudioError {
  code: StudioErrorCode;
  title: string;
  message: string;
  guidance: string;
  timestamp: string;
  domain: MediaDomain | 'core';
}

export interface ProcessingJobState {
  stage: ProcessingStage;
  progress: number; // 0 to 100
  message: string;
  error: StudioError | null;
}

export interface EngineModuleDescriptor {
  id: string;
  name: string;
  domain: MediaDomain | 'core';
  category: 'Ingestion' | 'Selection' | 'Detection' | 'Restoration' | 'Temporal' | 'Privacy';
  targetPhase: string;
  status: EngineImplementationStatus;
  executionMode: 'Local Browser' | 'Local WebAssembly / WebGPU (Planned)';
  summary: string;
}

export interface SessionMediaRecord {
  id: string;
  name: string;
  domain: MediaDomain;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationSeconds?: number;
  loadedAt: string;
  isSample: boolean;
}

export interface LocalPrivacyCapabilities {
  localExecutionEnforced: boolean;
  externalUploadsAllowed: boolean;
  fileReaderAvailable: boolean;
  canvasAvailable: boolean;
  webAssemblyAvailable: boolean;
  webGpuAvailable: boolean;
  activeObjectUrlCount: number;
}
