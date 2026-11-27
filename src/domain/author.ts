/**
 * The demo's current user. The frontend sends this name as the author of its comments and status changes
 * and shows «Изменить» / «Удалить» only on entries with this author (the real backend takes it from the session).
 */
export const CURRENT_USER = 'Менеджер';

/** Author of entries the system writes itself (for example «КП готово» after the КП is saved). */
export const SYSTEM_AUTHOR = 'Система';
