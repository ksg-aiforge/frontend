const MODES = new Set(['fixtures', 'read-v1', 'work-v1']);

export function resolveDataMode(apiUrl, requestedMode) {
  const url = apiUrl?.trim() ?? '';
  const requested = requestedMode?.trim() ?? '';
  if (requested && !MODES.has(requested)) throw new Error(`Invalid NEXT_PUBLIC_DATA_MODE: ${requested}`);
  if (!url) return 'fixtures';
  return requested === 'work-v1' ? 'work-v1' : 'read-v1';
}
