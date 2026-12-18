import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import Seo from '../components/Seo';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, PageLoader } from '../components/States';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { formatCompact, formatShortDate, timeAgo } from '../utils/format';
import styles from './Account.module.css';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'posts', label: 'Stories' },
  { id: 'users', label: 'People' },
  { id: 'comments', label: 'Comments' },
  { id: 'subscribers', label: 'Newsletter' }
];

/** Every figure here is a live count from the database; nothing is estimated. */
function Overview() {
  const { data, error, loading, reload } = useApi('/admin/stats');
  if (loading && !data) return <PageLoader label="Loading figures" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const s = data.stats;
  const items = [
    ['Published stories', s.published],
    ['Drafts', s.drafts],
    ['People', s.users],
    ['Admins', s.admins],
    ['Comments', s.comments],
    ['Newsletter subscribers', s.subscribers],
    ['New people (30 days)', s.newUsers30d],
    ['New stories (30 days)', s.newPosts30d]
  ];
  return (
    <>
      <dl className={styles.stats}>
        {items.map(([label, value]) => (
          <div key={label} className={styles.stat}><dt>{label}</dt><dd>{formatCompact(value)}</dd></div>
        ))}
      </dl>
      <p className="meta">Counts are read directly from the database when this page loads.</p>
    </>
  );
}

function SearchBox({ value, onChange, label }) {
  return (
    <div className="field">
      <label htmlFor="admin-search">{label}</label>
      <input id="admin-search" type="search" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Posts() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const query = useDebouncedValue(q, 300);
  const { data, error, loading, reload, setData } = useApi('/admin/posts', { params: { q: query || undefined, status: status || undefined, page, limit: 20 } });
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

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
    <>
      <div className={styles.toolbar}>
        <SearchBox label="Search titles" value={q} onChange={(v) => { setQ(v); setPage(1); }} />
        <div className="field">
          <label htmlFor="admin-status">Status</label>
          <select id="admin-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </div>
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoader /> : null}
      {data && data.posts.length === 0 ? <EmptyState title="No stories match" /> : null}
      {data && data.posts.length > 0 ? (
        <div className={styles.tableWrap} aria-busy={loading}>
          <table className={styles.table}>
            <thead>
              <tr><th scope="col">Title</th><th scope="col">Author</th><th scope="col">Status</th><th scope="col">Created</th><th scope="col">Reads</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody>
              {data.posts.map((post) => (
                <tr key={post._id}>
                  <td><Link to={`/post/${post.slug}`}>{post.title}</Link></td>
                  <td>{post.author?.name || 'Unknown'}</td>
                  <td><span className={`${styles.status} ${post.isDraft ? styles.statusDraft : ''}`}>{post.isDraft ? 'Draft' : 'Published'}</span></td>
                  <td>{formatShortDate(post.createdAt)}</td>
                  <td>{formatCompact(post.views)}</td>
                  <td>
                    <div className={styles.rowActions}>
                      <Link className="btn btn-secondary btn-small" to={`/edit/${post.slug}`}>Edit<span className="visually-hidden"> {post.title}</span></Link>
                      <button type="button" className="btn btn-ghost btn-small" onClick={() => setPending(post)}>Delete<span className="visually-hidden"> {post.title}</span></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} /> : null}
      <ConfirmDialog open={Boolean(pending)} title="Delete this story?" confirmLabel="Delete story" danger busy={busy} onConfirm={remove} onCancel={() => setPending(null)}>
        <p>“{pending?.title}” by {pending?.author?.name || 'an unknown author'} and all of its comments will be removed permanently.</p>
      </ConfirmDialog>
    </>
  );
}

function Users() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const query = useDebouncedValue(q, 300);
  const { data, error, loading, reload, setData } = useApi('/admin/users', { params: { q: query || undefined, page, limit: 20 } });
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  const changeRole = async () => {
    setBusy(true);
    try {
      const res = await api.patch(`/admin/users/${pending.user._id}/role`, { role: pending.role });
      setData((prev) => ({ ...prev, users: prev.users.map((u) => (u._id === res.user._id ? { ...u, role: res.user.role } : u)) }));
      toast.success(res.message);
      setPending(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className={styles.toolbar}>
        <SearchBox label="Search by name or email" value={q} onChange={(v) => { setQ(v); setPage(1); }} />
      </div>
      {error ? <ErrorState error={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoader /> : null}
      {data && data.users.length === 0 ? <EmptyState title="No people match" /> : null}
      {data && data.users.length > 0 ? (
        <div className={styles.tableWrap} aria-busy={loading}>
          <table className={styles.table}>
            <thead>
              <tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Joined</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody>
              {data.users.map((u) => {
                const isMe = u._id === me?.id;
                const nextRole = u.role === 'admin' ? 'user' : 'admin';
                return (
                  <tr key={u._id}>
                    <td><Link to={`/author/${u._id}`}>{u.name}</Link></td>
                    <td>{u.email}</td>
                    <td><span className={styles.status}>{u.role}</span></td>
                    <td>{formatShortDate(u.createdAt)}</td>
                    <td>
                      <div className={styles.rowActions}>
                        {isMe ? (
                          <span className="meta">You</span>
                        ) : (
                          <button type="button" className="btn btn-secondary btn-small" onClick={() => setPending({ user: u, role: nextRole })}>
                            {nextRole === 'admin' ? 'Make admin' : 'Remove admin'}<span className="visually-hidden"> for {u.name}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} /> : null}
      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.role === 'admin' ? 'Give admin access?' : 'Remove admin access?'}
        confirmLabel={pending?.role === 'admin' ? 'Make admin' : 'Remove admin'}
        danger={pending?.role === 'admin'}
        busy={busy}
        onConfirm={changeRole}
        onCancel={() => setPending(null)}
      >
        <p>
          {pending?.role === 'admin'
            ? `${pending?.user.name} will be able to edit and delete any story, remove comments and change other people's roles.`
            : `${pending?.user.name} will lose access to the admin area.`}
        </p>
      </ConfirmDialog>
    </>
  );
}

function Comments() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload, setData } = useApi('/admin/comments', { params: { page, limit: 20 } });
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/comments/${pending._id}`);
      setData((prev) => ({ ...prev, comments: prev.comments.filter((c) => c._id !== pending._id) }));
      toast.success('Comment removed');
      setPending(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <PageLoader />;
  if (!data.comments.length) return <EmptyState title="No comments yet" />;
  return (
    <>
      <ul className={styles.collectionList}>
        {data.comments.map((comment) => (
          <li key={comment._id} className={styles.collection}>
            <div className={styles.collectionHead}>
              <p className="meta">
                <strong>{comment.userId?.name || 'Deleted account'}</strong> on{' '}
                {comment.postId ? <Link className="text-link" to={`/post/${comment.postId.slug}`}>{comment.postId.title}</Link> : 'a deleted story'} · {timeAgo(comment.createdAt)}
              </p>
              <button type="button" className="btn btn-ghost btn-small" onClick={() => setPending(comment)}>Remove</button>
            </div>
            <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{comment.comment}</p>
          </li>
        ))}
      </ul>
      <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} />
      <ConfirmDialog open={Boolean(pending)} title="Remove this comment?" confirmLabel="Remove comment" danger busy={busy} onConfirm={remove} onCancel={() => setPending(null)}>
        <p>The comment will be deleted permanently.</p>
      </ConfirmDialog>
    </>
  );
}

function Subscribers() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi('/newsletter/subscribers', { params: { page, limit: 20 } });
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <PageLoader />;
  if (!data.subscribers.length) return <EmptyState title="No subscribers yet" />;
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th scope="col">Email</th><th scope="col">Status</th><th scope="col">Source</th><th scope="col">Since</th></tr></thead>
          <tbody>
            {data.subscribers.map((s) => (
              <tr key={s._id}>
                <td>{s.email}</td>
                <td><span className={`${styles.status} ${s.isSubscribed ? '' : styles.statusDraft}`}>{s.isSubscribed ? 'Subscribed' : 'Unsubscribed'}</span></td>
                <td>{s.source || '—'}</td>
                <td>{formatShortDate(s.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} />
    </>
  );
}

export default function Admin() {
  const [params, setParams] = useSearchParams();
  const active = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview';
  return (
    <div className="container">
      <Seo title="Admin" noindex />
      <header className={styles.header}>
        <div className={styles.headerText}>
          <p className="kicker">Editors</p>
          <h1 className="page-title">Admin</h1>
        </div>
      </header>
      <nav className={styles.tabs} aria-label="Admin sections">
        {TABS.map((tab) => (
          <Link key={tab.id} className={styles.tab} to={`?tab=${tab.id}`} aria-current={active === tab.id ? 'page' : undefined} onClick={(e) => { e.preventDefault(); setParams({ tab: tab.id }); }}>
            {tab.label}
          </Link>
        ))}
      </nav>
      <section className={styles.section} aria-label={TABS.find((t) => t.id === active).label}>
        {active === 'overview' ? <Overview /> : null}
        {active === 'posts' ? <Posts /> : null}
        {active === 'users' ? <Users /> : null}
        {active === 'comments' ? <Comments /> : null}
        {active === 'subscribers' ? <Subscribers /> : null}
      </section>
    </div>
  );
}
