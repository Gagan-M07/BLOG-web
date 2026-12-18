import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { timeAgo } from '../utils/format';
import Avatar from './Avatar';
import ConfirmDialog from './ConfirmDialog';
import styles from './Comments.module.css';

const PAGE_SIZE = 10;

export default function Comments({ postId, postAuthorId, initialCount = 0 }) {
  const { user } = useAuth();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(initialCount);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    api
      .get(`/comments/${postId}`, { params: { page, limit: PAGE_SIZE }, signal: controller.signal })
      .then((data) => {
        setItems((prev) => (page === 1 ? data.comments : [...prev, ...data.comments]));
        setTotal(data.pagination.total);
        setLoadError(null);
      })
      .catch((error) => {
        if (!error.canceled) setLoadError(error);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [postId, page]);

  const submit = async (event) => {
    event.preventDefault();
    const comment = text.trim();
    if (!comment || sending) return;
    setSending(true);
    try {
      const data = await api.post('/comments', { postId, comment });
      setItems((prev) => [data.comment, ...prev]);
      setTotal((t) => t + 1);
      setText('');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSending(false);
    }
  };

  const confirmDelete = async () => {
    const id = pendingDelete;
    try {
      await api.delete(`/comments/${id}`);
      setItems((prev) => prev.filter((c) => c._id !== id));
      setTotal((t) => Math.max(0, t - 1));
      toast.success('Comment removed');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPendingDelete(null);
    }
  };

  const canDelete = (comment) =>
    user && (comment.userId?._id === user.id || user.role === 'admin' || String(postAuthorId) === String(user.id));

  return (
    <section className={styles.section} aria-labelledby="comments-heading">
      <h2 id="comments-heading" className={styles.heading}>
        Conversation <span className={styles.count}>{total}</span>
      </h2>

      {user ? (
        <form onSubmit={submit} className={styles.form}>
          <label htmlFor="comment-text" className="visually-hidden">Add a comment</label>
          <textarea
            id="comment-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Add a thoughtful comment or a practical tip"
            className="input"
          />
          <div className={styles.formFooter}>
            <span className="meta">{text.length}/1000</span>
            <button type="submit" className="btn btn-small" disabled={!text.trim() || sending}>
              {sending ? 'Posting…' : 'Post comment'}
            </button>
          </div>
        </form>
      ) : (
        <p className={styles.signin}>
          <Link to="/auth/login" state={{ from: location.pathname }}>Sign in</Link> to join the conversation.
        </p>
      )}

      {loadError ? <p className="notice notice-error">{errorMessage(loadError, 'Comments could not be loaded.')}</p> : null}

      <ol className={styles.list}>
        {items.map((comment) => (
          <li key={comment._id} className={styles.item}>
            <Avatar name={comment.userId?.name} src={comment.userId?.avatar} size={36} />
            <div className={styles.content}>
              <p className={styles.byline}>
                <strong>{comment.userId?.name || 'Former member'}</strong>
                <time dateTime={comment.createdAt} className="meta"> {timeAgo(comment.createdAt)}</time>
              </p>
              <p className={styles.text}>{comment.comment}</p>
              {canDelete(comment) ? (
                <button type="button" className={styles.delete} onClick={() => setPendingDelete(comment._id)}>
                  Delete
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      {!loading && items.length === 0 && !loadError ? <p className="meta">No comments yet.</p> : null}
      {items.length < total ? (
        <button type="button" className="btn btn-secondary btn-small" onClick={() => setPage((p) => p + 1)} disabled={loading}>
          {loading ? 'Loading…' : 'Show more comments'}
        </button>
      ) : null}

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete this comment?" confirmLabel="Delete" danger onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)}>
        The comment will be removed permanently.
      </ConfirmDialog>
    </section>
  );
}
