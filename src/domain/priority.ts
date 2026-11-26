export type PriorityLevel = 'high' | 'medium' | 'low' | 'pending';

export function priorityOf(score: number | null): PriorityLevel {
  if (score === null) return 'pending';
  if (score >= 4) return 'high';
  if (score === 3) return 'medium';
  return 'low';
}
