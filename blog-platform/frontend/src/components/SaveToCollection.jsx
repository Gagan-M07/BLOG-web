import { useEffect, useId, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import styles from './ConfirmDialog.module.css';

/** Dialog that lets a signed-in reader file a story into one of their private collections. */
export default function SaveToCollection({ postId, onClose }) {
  const ref = useRef(null);
  const titleId = useId();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');

  // The parent mounts this dialog only while it is open.
  useEffect(() => {
    ref.current?.showModal?.();
    const controller = new AbortController();
    api
      .get('/collections', { signal: controller.signal })
      .then((d) => setCollections(d.collections))
      .catch((e) => {
        if (!e?.canceled) toast.error(errorMessage(e));
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const contains = (collection) => collection.posts.some((p) => (p?._id || p) === postId);

  const toggle = async (collection) => {
    try {
      const path = contains(collection) ? '/collections/remove-post' : '/collections/add-post';
      const data = await api.post(path, { collectionId: collection._id, postId });
      setCollections((prev) => prev.map((c) => (c._id === collection._id ? data.collection : c)));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const create = async (event) => {
    event.preventDefault();
    if (name.trim().length < 2) return;
    try {
      const data = await api.post('/collections', { name: name.trim() });
      const added = await api.post('/collections/add-post', { collectionId: data.collection._id, postId });
      setCollections((prev) => [added.collection, ...prev]);
      setName('');
      toast.success('Collection created');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2 id={titleId} className={styles.title}>Save to a collection</h2>
      <div className={styles.body}>
        {loading ? <p>Loading your collections…</p> : null}
        {!loading && collections.length === 0 ? <p>You have no collections yet. Create one below.</p> : null}
        <ul style={{ listStyle: 'none', padding: 0, margin: 'var(--space-3) 0', display: 'grid', gap: 'var(--space-2)' }}>
          {collections.map((collection) => (
            <li key={collection._id}>
              <label className="checkbox">
                <input type="checkbox" checked={contains(collection)} onChange={() => toggle(collection)} />
                <span style={{ color: 'var(--color-text)' }}>{collection.name}</span>
              </label>
            </li>
          ))}
        </ul>
        <form onSubmit={create} style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <label htmlFor={`${titleId}-new`} className="visually-hidden">New collection name</label>
          <input id={`${titleId}-new`} className="input" style={{ flex: '1 1 12rem' }} placeholder="New collection name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          <button type="submit" className="btn btn-secondary">Create</button>
        </form>
      </div>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={onClose}>Done</button>
      </div>
    </dialog>
  );
}
