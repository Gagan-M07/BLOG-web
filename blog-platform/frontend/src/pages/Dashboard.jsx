import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import Seo from '../components/Seo';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, PageLoader } from '../components/States';
import { useApi } from '../hooks/useApi';
import { formatCompact, formatShortDate, placeLabel, travelTypeLabel } from '../utils/format';
import styles from './Account.module.css';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' }
];

/** "My stories": every post the signed-in writer owns, drafts included. */
export default function Dashboard() {
  const { data, error, loading, reload, setData } = useApi('/posts/user/my-posts');
  const [filter, setFilter] = useState('all');
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  const posts = useMemo(() => data?.posts || [], [data]);
  const counts = useMemo(
    () => ({
      all: posts.length,
      published: posts.filter((p) => !p.isDraft).length,
      draft: posts.filter((p) => p.isDraft).length,
      views: posts.reduce((sum, p) => sum + (p.views || 0), 0)
    }),
    [posts]
  );
  const visible = posts.filter((p) => (filter === 'all' ? true : filter === 'draft' ? p.isDraft : !p.isDraft));

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/posts/${pending.slug}`);
      setData((prev) => ({ ...prev, posts: prev.posts.filter((p) => p._id !== pending._id) }));
      toast.success('Story deleted');
      setPending(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <Seo title="My stories" noindex />
      <header className={styles.header}>
        <div className={styles.headerText}>
          <p className="kicker">Your desk</p>
          <h1 className="page-title">My stories</h1>
        </div>
        <Link className="btn" to="/write">Write a new story</Link>
      </header>

      {loading && !data ? <PageLoader label="Loading your stories" /> : null}
      {error ? <ErrorState error={error} onRetry={reload} /> : null}

      {data ? (
        <section className={styles.section}>
          <dl className={styles.stats}>
            <div className={styles.stat}><dt>Published</dt><dd>{counts.published}</dd></div>
            <div className={styles.stat}><dt>Drafts</dt><dd>{counts.draft}</dd></div>
            <div className={styles.stat}><dt>Total reads</dt><dd>{formatCompact(counts.views)}</dd></div>
          </dl>

          {posts.length === 0 ? (
            <EmptyState title="Nothing here yet" action={<Link className="btn" to="/write">Start your first story</Link>}>
              Drafts you save and stories you publish will appear here.
            </EmptyState>
          ) : (
            <>
              <div className={styles.tabs} role="tablist" aria-label="Filter stories">
                {FILTERS.map((f) => (
                  <button key={f.value} type="button" role="tab" className={styles.tab} aria-selected={filter === f.value} onClick={() => setFilter(f.value)}>
                    {f.label} ({counts[f.value]})
                  </button>
                ))}
              </div>
              <div className={styles.tableWrap} role="tabpanel">
                <table className={styles.table}>
                  <caption className="visually-hidden">Your stories</caption>
                  <thead>
                    <tr>
                      <th scope="col">Title</th>
                      <th scope="col">Status</th>
                      <th scope="col">Place</th>
                      <th scope="col">Updated</th>
                      <th scope="col">Reads</th>
                      <th scope="col"><span className="visually-hidden">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((post) => (
                      <tr key={post._id}>
                        <td>
                          <Link to={`/post/${post.slug}`}>{post.title}</Link>
                          <div className="meta">{travelTypeLabel(post.travelType)}</div>
                        </td>
                        <td>
                          <span className={`${styles.status} ${post.isDraft ? styles.statusDraft : ''}`}>{post.isDraft ? 'Draft' : 'Published'}</span>
                        </td>
                        <td>{placeLabel(post.destination) || '—'}</td>
                        <td><time dateTime={post.updatedAt}>{formatShortDate(post.updatedAt)}</time></td>
                        <td>{post.isDraft ? '—' : formatCompact(post.views)}</td>
                        <td>
                          <div className={styles.rowActions}>
                            <Link className="btn btn-secondary btn-small" to={`/edit/${post.slug}`} aria-label={`Edit ${post.title}`}>Edit</Link>
                            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPending(post)} aria-label={`Delete ${post.title}`}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(pending)}
        title="Delete this story?"
        confirmLabel="Delete story"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setPending(null)}
      >
        <p>“{pending?.title}” and its comments will be removed permanently. This cannot be undone.</p>
      </ConfirmDialog>
    </div>
  );
}
