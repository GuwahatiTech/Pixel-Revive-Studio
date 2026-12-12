import type { MediaDomain, ProcessingJobState, ProcessingStage, StudioError } from './types';

export function createIdleJob(): ProcessingJobState {
  return {
    stage: 'idle',
    progress: 0,
    message: 'Awaiting local media input',
    error: null,
  };
}

export function transitionJobState(
  stage: ProcessingStage,
  progress: number,
  message: string,
  error: StudioError | null = null
): ProcessingJobState {
  const clamped = Math.min(100, Math.max(0, Math.round(progress)));
  return {
    stage,
    progress: stage === 'idle' ? 0 : clamped,
    message,
    error: stage === 'error' ? error : null,
  };
}

export function createEngineNotImplementedError(
  domain: MediaDomain,
  engineName: string,
  targetPhase: string
): StudioError {
  return {
    code: 'ENGINE_NOT_IMPLEMENTED',
    title: `${engineName} is not active in Stage 1`,
    message: `PixelRevive Studio is currently running the Stage 1 application foundation. "${engineName}" is scheduled for ${targetPhase} and does not execute fake or simulated output.`,
    guidance:
      'You can inspect original media, test comparison layouts, zoom controls, and verify local file validation today. Restoration engines will plug into this module contract in upcoming phases.',
    domain,
    timestamp: new Date().toISOString(),
  };
}
