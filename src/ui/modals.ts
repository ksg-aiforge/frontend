import { CommentModal } from './comment-modal';
import { ConfirmationModal } from './confirmation-modal';

/** Context modals of the app (Dealmate registers them the same way in `_app.tsx`); tests mount the same registry. */
export const UI_MODALS = { confirmationModal: ConfirmationModal, commentModal: CommentModal };
