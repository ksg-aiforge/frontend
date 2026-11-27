let activeChecks = 0;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

export const isMutationVerificationActive = () => activeChecks > 0;

export function subscribeMutationVerification(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function withMutationVerification<T>(check: () => Promise<T>): Promise<T> {
  activeChecks += 1;
  emit();
  try {
    return await check();
  } finally {
    activeChecks -= 1;
    emit();
  }
}
