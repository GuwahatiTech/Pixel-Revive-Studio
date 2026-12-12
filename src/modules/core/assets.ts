/**
 * Resolves static studio asset paths against Vite's configured BASE_URL
 * so assets work identically in dev, root production builds, and sub-path deployments.
 */
export function resolveStudioAssetUrl(relativePath: string, baseUrl?: string): string {
  const configuredBase =
    baseUrl ??
    (typeof import.meta !== 'undefined' &&
    typeof (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL === 'string'
      ? (import.meta as { env?: { BASE_URL?: string } }).env!.BASE_URL!
      : '/');

  const normalizedBase = configuredBase.endsWith('/') ? configuredBase : `${configuredBase}/`;
  const normalizedPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}
