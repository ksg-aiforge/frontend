import { ru } from '@/i18n/ru';
import { IconComment } from '../assets/icons/icon-comment';
import { IconCommentFilled } from '../assets/icons/icon-comment-filled';
import classes from './comments-drawer.module.css';

/** Icon with the count for the list status cell. Never lets the click reach the row. */
export function CommentsButton({
  count,
  active = false,
  onClick,
}: {
  count: number;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={classes.button}
      data-active={active || undefined}
      data-comments-button
      aria-label={ru.comments.openLabel(count)}
      aria-pressed={active}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {active ? <IconCommentFilled width={20} height={20} /> : <IconComment width={20} height={20} />}
      <span>{count}</span>
    </button>
  );
}
