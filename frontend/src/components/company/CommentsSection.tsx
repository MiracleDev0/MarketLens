import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import { Link, useLocation } from "react-router";
import { useAuth } from "../../context/auth";
import { useAsync } from "../../hooks/useAsync";
import { getErrorMessage } from "../../lib/api";
import { timeAgo } from "../../lib/format";
import type { Comment } from "../../lib/types";
import { commentsApi } from "../../services";
import { ErrorState, LoadingBlock, Section, Spinner, StateMessage } from "../ui";

export function CommentsSection({ symbol }: { symbol: string }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const { data, error, loading, reload } = useAsync((signal) => commentsApi.list(symbol, signal), [symbol]);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Local edits layered over the fetched list.
  const list = comments ?? data ?? [];
  const update = (next: Comment[]) => setComments(next);

  const onCreated = (c: Comment) => update([c, ...list]);
  const onSaved = (c: Comment) => {
    update(list.map((x) => (x.id === c.id ? c : x)));
    setEditingId(null);
  };
  const onDelete = async (c: Comment) => {
    if (!window.confirm("Delete this note?")) return;
    try {
      await commentsApi.remove(c.id);
      update(list.filter((x) => x.id !== c.id));
      toast.success("Note deleted");
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <Section title="Research notes" subtitle={`What the community thinks about ${symbol}`}>
      <div className="border-b border-slate-100 p-5">
        {isAuthenticated ? (
          <CommentForm
            key="new"
            submitLabel="Post note"
            onSubmit={async (title, content) => onCreated(await commentsApi.create(symbol, title, content))}
          />
        ) : (
          <p className="text-sm text-slate-500">
            <Link to="/login" state={{ from: location.pathname }} className="link">
              Sign in
            </Link>{" "}
            to share your thesis on {symbol}.
          </p>
        )}
      </div>

      {loading && !comments ? (
        <LoadingBlock rows={3} />
      ) : error && !comments ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !list.length ? (
        <StateMessage title="No notes yet" message="Be the first to share your view." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {list.map((c) => {
            const canModify = c.createdBy === user?.username || isAdmin;
            return (
              <li key={c.id} className="px-5 py-4">
                {editingId === c.id ? (
                  <CommentForm
                    initial={c}
                    submitLabel="Save changes"
                    onCancel={() => setEditingId(null)}
                    onSubmit={async (title, content) => onSaved(await commentsApi.update(c.id, title, content))}
                  />
                ) : (
                  <article>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-xs font-semibold text-white uppercase">
                          {c.createdBy.slice(0, 2)}
                        </span>
                        <p className="text-sm">
                          <span className="font-semibold text-slate-900">{c.createdBy}</span>
                          <span className="text-slate-400">
                            {" "}
                            · {timeAgo(c.createdAt)}
                            {c.updatedAt && " · edited"}
                          </span>
                        </p>
                      </div>
                      {canModify && (
                        <div className="flex gap-1">
                          <button type="button" className="btn-ghost px-2 py-1.5" aria-label="Edit note" onClick={() => setEditingId(c.id)}>
                            <FiEdit2 />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost px-2 py-1.5 hover:bg-red-50 hover:text-red-600"
                            aria-label="Delete note"
                            onClick={() => onDelete(c)}
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      )}
                    </div>
                    <h3 className="mt-3 font-semibold text-slate-900">{c.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-slate-600">{c.content}</p>
                  </article>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function CommentForm({ initial, submitLabel, onSubmit, onCancel }: {
  initial?: Pick<Comment, "title" | "content">;
  submitLabel: string;
  onSubmit: (title: string, content: string) => Promise<void>;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [busy, setBusy] = useState(false);

  const valid = title.trim().length >= 3 && content.trim().length >= 5;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    try {
      await onSubmit(title.trim(), content.trim());
      if (!initial) {
        setTitle("");
        setContent("");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't save your note."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        className="input"
        placeholder="Title, e.g. “Services growth is the story”"
        value={title}
        maxLength={120}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Note title"
      />
      <textarea
        className="input min-h-24 resize-y"
        placeholder="Share your reasoning…"
        value={content}
        maxLength={2000}
        onChange={(e) => setContent(e.target.value)}
        aria-label="Note content"
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-400">{content.length}/2000</p>
        <div className="flex gap-2">
          {onCancel && (
            <button type="button" className="btn-ghost" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button className="btn-primary" disabled={!valid || busy}>
            {busy && <Spinner className="h-4 w-4" />} {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
