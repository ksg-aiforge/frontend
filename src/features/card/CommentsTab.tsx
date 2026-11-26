import { useState } from 'react';
import { Button, Group, Textarea } from '@mantine/core';
import { formatMsk } from '@/domain/format';
import { useAddComment } from '@/hooks/useTender';
import { DECISION_LABEL, ru } from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import classes from './card.module.css';

export function CommentsTab({ tender: t }: { tender: TenderDetail }) {
  const c = ru.card.comments;
  const add = useAddComment();
  const [text, setText] = useState('');
  const trimmed = text.trim();

  return (
    <div>
      <h3>{c.history}</h3>
      {t.decisionHistory.length === 0 ? (
        <p>{c.historyEmpty}</p>
      ) : (
        <ul className={classes.list}>
          {t.decisionHistory.map((d, i) => (
            <li key={i} className={classes.entry} data-testid="history-entry">
              <div className={classes.entryMeta}>
                {formatMsk(d.at, true)} · {d.by}
              </div>
              <strong>{DECISION_LABEL[d.value]}</strong>
              {d.reason && <div>{d.reason}</div>}
            </li>
          ))}
        </ul>
      )}

      <h3 className={classes.section}>{c.comments}</h3>
      {t.comments.length === 0 ? (
        <p>{c.commentsEmpty}</p>
      ) : (
        <ul className={classes.list}>
          {t.comments.map((m) => (
            <li key={m.id} className={classes.entry}>
              <div className={classes.entryMeta}>
                {formatMsk(m.at, true)} · {m.author}
              </div>
              {/* Rendered as a text node: comment text is never interpreted as HTML. */}
              <div className={classes.commentText}>{m.text}</div>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!trimmed) return;
          add.mutate(
            { id: t.id, text: trimmed, author: ru.card.me },
            { onSuccess: () => setText('') },
          );
        }}
      >
        <Textarea
          aria-label={c.placeholder}
          placeholder={c.placeholder}
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
          autosize
          minRows={2}
          mt="sm"
        />
        <Group justify="flex-end" mt="xs">
          <Button type="submit" disabled={!trimmed} loading={add.isLoading}>
            {c.add}
          </Button>
        </Group>
      </form>
    </div>
  );
}
