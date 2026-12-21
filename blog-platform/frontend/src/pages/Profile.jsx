import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage, fieldErrors } from '../api/client';
import Seo from '../components/Seo';
import Avatar from '../components/Avatar';
import StoryCard from '../components/StoryCard';
import TextField from '../components/TextField';
import PasswordField from '../components/PasswordField';
import PasswordRules from '../components/PasswordRules';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, PageLoader } from '../components/States';
import { useAuth } from '../hooks/useAuth';
import { useApi } from '../hooks/useApi';
import { useUnsavedChanges } from '../hooks/useUnsavedChanges';
import { formatDate } from '../utils/format';
import { EmailVerificationNotice, TwoStepSettings } from '../components/AccountSecurity';
import { readImageAsDataUri } from '../utils/image';
import { passwordProblems } from '../utils/password';
import styles from './Account.module.css';

const TABS = [
  { id: 'saved', label: 'Saved stories' },
  { id: 'collections', label: 'Collections' },
  { id: 'profile', label: 'Edit profile' },
  { id: 'account', label: 'Account' }
];

function SavedTab() {
  const { data, error, loading, reload } = useApi('/auth/profile');
  if (loading && !data) return <PageLoader label="Loading saved stories" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const saved = data?.user?.bookmarks || [];
  if (!saved.length) {
    return (
      <EmptyState title="No saved stories yet" action={<Link className="btn btn-secondary" to="/search">Find something to read</Link>}>
        Use “Save” on any story to keep it here for later.
      </EmptyState>
    );
  }
  return (
    <div className={styles.storyGrid}>
      {saved.map((post) => <StoryCard key={post._id} post={post} headingLevel={2} />)}
    </div>
  );
}

function CollectionsTab() {
  const { data, error, loading, reload, setData } = useApi('/collections');
  const [form, setForm] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState('');
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  const create = async (event) => {
    event.preventDefault();
    setFormError('');
    if (form.name.trim().length < 2) {
      setFormError('Name must be at least 2 characters');
      return;
    }
    try {
      const res = await api.post('/collections', { name: form.name.trim(), description: form.description.trim() });
      setData((prev) => ({ ...prev, collections: [{ ...res.collection, posts: [] }, ...(prev?.collections || [])] }));
      setForm({ name: '', description: '' });
      toast.success('Collection created');
    } catch (error) {
      setFormError(errorMessage(error));
    }
  };

  const removePost = async (collection, post) => {
    try {
      const res = await api.post('/collections/remove-post', { collectionId: collection._id, postId: post._id });
      setData((prev) => ({ ...prev, collections: prev.collections.map((c) => (c._id === collection._id ? res.collection : c)) }));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/collections/${pending._id}`);
      setData((prev) => ({ ...prev, collections: prev.collections.filter((c) => c._id !== pending._id) }));
      toast.success('Collection deleted');
      setPending(null);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) return <PageLoader label="Loading collections" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const collections = data?.collections || [];

  return (
    <div className={styles.two}>
      <div>
        {collections.length === 0 ? (
          <EmptyState title="No collections yet">Group stories into private lists, such as “Japan in spring” or “Weekend walks”.</EmptyState>
        ) : (
          <ul className={styles.collectionList}>
            {collections.map((collection) => (
              <li key={collection._id} className={styles.collection}>
                <div className={styles.collectionHead}>
                  <h3>{collection.name}</h3>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setPending(collection)}>
                    Delete<span className="visually-hidden"> collection {collection.name}</span>
                  </button>
                </div>
                {collection.description ? <p className="meta">{collection.description}</p> : null}
                {collection.posts?.length ? (
                  <ul className={styles.plainList}>
                    {collection.posts.filter(Boolean).map((post) => (
                      <li key={post._id} style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3)', alignItems: 'baseline' }}>
                        <Link className="text-link" to={`/post/${post.slug}`}>{post.title}</Link>
                        <button type="button" className="btn btn-ghost btn-small" onClick={() => removePost(collection, post)}>
                          Remove<span className="visually-hidden"> {post.title}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="meta">Empty. Use “Add to collection” on any story.</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <form className="form-stack" onSubmit={create} noValidate aria-labelledby="new-collection">
        <h2 id="new-collection" className="section-title" style={{ fontFamily: 'var(--font-serif)', fontSize: 'var(--text-xl)', margin: 0 }}>New collection</h2>
        {formError ? <p className="notice notice-error" role="alert">{formError}</p> : null}
        <TextField label="Name" value={form.name} maxLength={80} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
        <TextField as="textarea" rows={3} label="Description (optional)" value={form.description} maxLength={300} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        <div><button type="submit" className="btn btn-secondary">Create collection</button></div>
      </form>
      <ConfirmDialog open={Boolean(pending)} title="Delete this collection?" confirmLabel="Delete collection" danger busy={busy} onConfirm={remove} onCancel={() => setPending(null)}>
        <p>“{pending?.name}” will be deleted. The stories in it are not affected.</p>
      </ConfirmDialog>
    </div>
  );
}

function ProfileTab() {
  const { user, updateProfile } = useAuth();
  const initial = { name: user.name || '', bio: user.bio || '' };
  const [form, setForm] = useState(initial);
  const [avatar, setAvatar] = useState({ preview: user.avatar, data: null, remove: false });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const dirty = form.name !== initial.name || form.bio !== initial.bio || Boolean(avatar.data) || avatar.remove;
  useUnsavedChanges(dirty);

  const pickAvatar = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const { dataUri } = await readImageAsDataUri(file, { maxSize: 512, maxBytes: 2 * 1024 * 1024 });
      setAvatar({ preview: dataUri, data: dataUri, remove: false });
    } catch (error) {
      toast.error(error.message);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Name must be 2-50 characters';
    if (form.bio.length > 500) found.bio = 'Bio cannot exceed 500 characters';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const payload = { name: form.name.trim(), bio: form.bio.trim() };
      if (avatar.data) payload.avatarData = avatar.data;
      else if (avatar.remove) payload.avatar = '';
      const updated = await updateProfile(payload);
      setForm({ name: updated.name, bio: updated.bio || '' });
      setAvatar({ preview: updated.avatar, data: null, remove: false });
      toast.success('Profile saved');
    } catch (error) {
      setErrors(fieldErrors(error));
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={submit} noValidate style={{ maxWidth: '36rem' }}>
      <div className={styles.profileHead}>
        <Avatar name={form.name} src={avatar.preview} size={72} />
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <label className="btn btn-secondary btn-small" htmlFor="avatar-file">Choose photo</label>
          <input id="avatar-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="visually-hidden" onChange={pickAvatar} />
          {avatar.preview ? (
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setAvatar({ preview: null, data: null, remove: true })}>Remove photo</button>
          ) : null}
        </div>
      </div>
      <TextField label="Name" value={form.name} maxLength={50} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={errors.name} required />
      <TextField
        as="textarea"
        rows={5}
        label="Short bio"
        hint={`Shown on your stories and author page. ${form.bio.length} / 500`}
        value={form.bio}
        maxLength={500}
        onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
        error={errors.bio}
      />
      <TextField label="Email" value={user.email} readOnly disabled hint="Your email is private and is never shown on the site." />
      <div><button type="submit" className="btn" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save profile'}</button></div>
    </form>
  );
}

function AccountTab() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const update = (event) => setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Enter your current password';
    if (passwordProblems(form.newPassword).length) found.newPassword = 'Your new password does not meet every rule below';
    if (form.newPassword && form.newPassword === form.currentPassword) found.newPassword = 'Choose a password different from the current one';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await api.put('/auth/password', form);
      setForm({ currentPassword: '', newPassword: '' });
      toast.success('Password updated. Other devices have been signed out.');
    } catch (error) {
      setErrors(fieldErrors(error));
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: '36rem', display: 'grid', gap: 'var(--space-7)' }}>
      <EmailVerificationNotice />
      <TwoStepSettings />
      <form className="form-stack" onSubmit={submit} noValidate aria-labelledby="change-password">
        <h2 id="change-password" style={{ fontFamily: 'var(--font-serif)', fontSize: 'var(--text-xl)', margin: 0 }}>Change password</h2>
        <PasswordField label="Current password" name="currentPassword" value={form.currentPassword} onChange={update} error={errors.currentPassword} />
        <PasswordField label="New password" name="newPassword" value={form.newPassword} onChange={update} error={errors.newPassword} autoComplete="new-password" />
        <PasswordRules value={form.newPassword} />
        <div><button type="submit" className="btn" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button></div>
      </form>
      <div className={styles.danger}>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'var(--text-xl)', margin: '0 0 var(--space-3)' }}>Sign out</h2>
        <p className="meta" style={{ marginBottom: 'var(--space-3)' }}>
          To delete your account and its data, <Link className="text-link" to="/contact">contact the editors</Link>.
        </p>
        <button type="button" className="btn btn-secondary" onClick={async () => { try { await logout(); navigate('/'); } catch (error) { toast.error(errorMessage(error, 'Could not sign out. Try again.')); } }}>Sign out</button>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const active = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'saved';

  const onKeyDown = (event) => {
    const index = TABS.findIndex((t) => t.id === active);
    let next = null;
    if (event.key === 'ArrowRight') next = TABS[(index + 1) % TABS.length];
    if (event.key === 'ArrowLeft') next = TABS[(index - 1 + TABS.length) % TABS.length];
    if (next) {
      event.preventDefault();
      setParams({ tab: next.id }, { replace: true });
      document.getElementById(`tab-${next.id}`)?.focus();
    }
  };

  return (
    <div className="container">
      <Seo title="Your profile" noindex />
      <header className={styles.header}>
        <div className={styles.profileHead}>
          <Avatar name={user.name} src={user.avatar} size={64} />
          <div className={styles.headerText}>
            <h1 className="page-title" style={{ margin: 0 }}>{user.name}</h1>
            <p className="meta">Member since {formatDate(user.createdAt)} · <Link className="text-link" to={`/author/${user.id}`}>View public page</Link></p>
          </div>
        </div>
        <Link className="btn btn-secondary" to="/dashboard">My stories</Link>
      </header>
      <div className={styles.tabs} role="tablist" aria-label="Profile sections" onKeyDown={onKeyDown}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            className={styles.tab}
            aria-selected={active === tab.id}
            aria-controls={`panel-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => setParams({ tab: tab.id }, { replace: true })}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <section id={`panel-${active}`} role="tabpanel" aria-labelledby={`tab-${active}`} className={styles.section}>
        {active === 'saved' ? <SavedTab /> : null}
        {active === 'collections' ? <CollectionsTab /> : null}
        {active === 'profile' ? <ProfileTab /> : null}
        {active === 'account' ? <AccountTab /> : null}
      </section>
    </div>
  );
}
