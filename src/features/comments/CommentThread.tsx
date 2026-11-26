import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { formatMsk } from "@/domain/format";
import { useAddComment } from "@/hooks/useTender";
import { ru } from "@/i18n/ru";
import { IconButton } from "@/ui/icon-button";
import { TextArea } from "@/ui/text-area";
import { IconSend } from "@tabler/icons-react";
import { useComments } from "./useComments";
import classes from "./comment-thread.module.css";

/** Messenger-like thread: scrollable messages (oldest first) and a fixed input with a send button. */
export function CommentThread({ tenderId }: { tenderId: string }) {
  const c = ru.comments;
  const { data, isLoading, isError } = useComments(tenderId);
  const add = useAddComment();
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const trimmed = text.trim();
  const count = data?.length ?? 0;

  // To the newest message on mount and whenever the list grows (open, send).
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, tenderId]);

  const send = () => {
    if (!trimmed || add.isLoading) return;
    add.mutate(
      { id: tenderId, text: trimmed, author: ru.card.me },
      { onSuccess: () => setText("") },
    );
  };

  // On the wrapper: the ported TextArea owns its own onKeyDown (Ctrl/Cmd+Enter newline) and drops ours.
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className={classes.root}>
      <div
        ref={scroller}
        className={classes.messages}
        data-testid="comment-messages"
      >
        {isLoading && <p className={classes.hint}>{c.loading}</p>}
        {isError && <p className={classes.hint}>{c.error}</p>}
        {data && data.length === 0 && <p className={classes.hint}>{c.empty}</p>}
        {data?.map((m) => (
          <div key={m.id} className={classes.message} data-testid="comment">
            <div className={classes.meta}>
              {m.author} · {formatMsk(m.at, true)}
            </div>
            {/* Text node: comment text is never interpreted as HTML. */}
            <div className={classes.text}>{m.text}</div>
          </div>
        ))}
      </div>
      <div className={classes.composer}>
        <div className={classes.input} onKeyDown={onKeyDown}>
          <TextArea
            aria-label={c.placeholder}
            placeholder={c.placeholder}
            value={text}
            onChange={setText}
            autosize
            minRows={1}
            maxRows={5}
            size="sm"
          />
        </div>
        <IconButton
          aria-label={c.send}
          size="sm"
          disabled={!trimmed}
          loading={add.isLoading}
          onClick={send}
        >
          <IconSend size={18} />
        </IconButton>
      </div>
    </div>
  );
}
