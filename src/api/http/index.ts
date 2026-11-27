import type { TenderApi } from '../types';

// Placeholder for the real backend: it will implement the same contract.
const notImplemented = (): never => {
  throw new Error('HTTP API is not implemented yet');
};

export const httpApi: TenderApi = {
  listTenders: async () => notImplemented(),
  getTender: async () => notImplemented(),
  setDecision: async () => notImplemented(),
  setStatus: async () => notImplemented(),
  addComment: async () => notImplemented(),
  updateComment: async () => notImplemented(),
  deleteComment: async () => notImplemented(),
  listComments: async () => notImplemented(),
  getProposal: async () => notImplemented(),
  saveProposal: async () => notImplemented(),
  listCatalog: async () => notImplemented(),
  deleteTender: async () => notImplemented(),
  resetDemo: async () => notImplemented(),
};
