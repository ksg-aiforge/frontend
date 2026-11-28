import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, isMockApi } from '@/api';
import { MutationUncertainError } from '@/api/hybrid/rest';
import type { DecisionValue, TenderStatus } from '@/model/tender';
import { useNow } from './useNow';

export function useTender(id: string) {
  const now = useNow();
  return useQuery({
    queryKey: ['tender', id, isMockApi ? now.getTime() : 'live'],
    queryFn: () => api.getTender(id, now),
    ...(isMockApi ? {} : { retry: false }),
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return (id?: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['tenders'] }),
      qc.invalidateQueries({ queryKey: id ? ['tender', id] : ['tender'] }),
    ]);
}

export function useDecision() {
  const now = useNow();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; value: DecisionValue; reason: string }) =>
      api.setDecision(v.id, v.value, v.reason, now),
    onSuccess: (_d, v) => invalidate(v.id),
  });
}

export function useStatus() {
  const now = useNow();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; status: TenderStatus; comment?: string; author?: string; expectedStatus?: TenderStatus }) =>
      api.setStatus(v.id, v.status, { comment: v.comment, author: v.author, expectedStatus: v.expectedStatus }, now),
    onSuccess: (_d, v) => invalidate(v.id),
  });
}

export function useAddComment() {
  const now = useNow();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; text: string; author: string }) =>
      api.addComment(v.id, v.text, v.author, now),
    onSuccess: (_d, v) => invalidate(v.id),
    onError: (error, v) => {
      if (error instanceof MutationUncertainError) return invalidate(v.id);
    },
  });
}

export function useUpdateComment() {
  const now = useNow();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; commentId: string; text: string }) => api.updateComment(v.id, v.commentId, v.text, now),
    onSuccess: (_d, v) => invalidate(v.id),
  });
}

export function useDeleteComment() {
  const now = useNow();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; commentId: string }) => api.deleteComment(v.id, v.commentId, now),
    onSuccess: (_d, v) => invalidate(v.id),
  });
}

export function useResetDemo() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: () => api.resetDemo(),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteTender() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteTender(id),
    // The card of a deleted tender is gone too; only the list needs a refetch.
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: ['tender', id] });
      return qc.invalidateQueries({ queryKey: ['tenders'] });
    },
  });
}
