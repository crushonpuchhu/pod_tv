import type { HlsConfig } from "hls.js";

/**
 * Shared hls.js tuning: quick first frame, then ABR climbs.
 * Used by both the single-title player and Live TV mode.
 */
export const hlsConfig: Partial<HlsConfig> = {
  enableWorker: true,
  lowLatencyMode: true,
  startFragPrefetch: true,
  capLevelToPlayerSize: true,
  abrEwmaDefaultEstimate: 1_200_000,
  abrBandWidthFactor: 0.9,
  abrBandWidthUpFactor: 0.7,
  maxStarvationDelay: 4,
  maxLoadingDelay: 6,
  liveSyncDurationCount: 3,
  backBufferLength: 15,
  maxBufferLength: 20,
  maxMaxBufferLength: 50,
  maxBufferSize: 48 * 1000 * 1000,
  manifestLoadingTimeOut: 9000,
  levelLoadingTimeOut: 9000,
  fragLoadingTimeOut: 20000,
  manifestLoadingMaxRetry: 2,
  levelLoadingMaxRetry: 4,
  fragLoadingMaxRetry: 6,
};
