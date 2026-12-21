import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import Seo from '../components/Seo';
import Markdown from '../components/Markdown';
import TextField from '../components/TextField';
import ImageUpload from '../components/ImageUpload';
import ConfirmDialog from '../components/ConfirmDialog';
import { ErrorState, PageLoader } from '../components/States';
import { EmailVerificationNotice } from '../components/AccountSecurity';
import { useUnsavedChanges } from '../hooks/useUnsavedChanges';
import { CATEGORIES, TRAVEL_TYPES, titleCase } from '../utils/format';
import { isHttpsUrl } from '../utils/embeds';
import { EMPTY, fromPost, toPayload, validateStory } from '../utils/storyForm';
import styles from './Editor.module.css';

const FIELD_LABELS = {
  title: 'Title',
  content: 'Story',
  excerpt: 'Summary',
  coverImage: 'Cover image',
  coverImageAlt: 'Cover description',
  country: 'Country',
  city: 'City',
  mapEmbedUrl: 'Map',
  tags: 'Tags',
  itineraryDays: 'Itinerary',
  bestPlaces: 'Places',
  gallery: 'Gallery',
  destination: 'Destination'
};

const TOOLS = [
  { label: 'Bold', text: 'B', before: '**', after: '**', placeholder: 'bold text' },
  { label: 'Italic', text: 'I', before: '_', after: '_', placeholder: 'italic text' },
  { label: 'Section heading', text: 'H2', before: '\n## ', after: '\n', placeholder: 'Section heading' },
  { label: 'Sub-heading', text: 'H3', before: '\n### ', after: '\n', placeholder: 'Sub-heading' },
  { label: 'Link', text: 'Link', before: '[', after: '](https://)', placeholder: 'link text' },
  { label: 'Quote', text: '“ ”', before: '\n> ', after: '\n', placeholder: 'Quotation' },
  { label: 'Bulleted list', text: '• List', before: '\n- ', after: '\n', placeholder: 'List item' },
  { label: 'Numbered list', text: '1. List', before: '\n1. ', after: '\n', placeholder: 'First step' }
];

const countWords = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);

function RepeatList({ items, onChange, max, renderItem, addLabel, itemLabel, blank }) {
  const move = (index, delta) => {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };
  return (
    <>
      {items.length ? (
        <ol className={styles.repeat}>
          {items.map((item, index) => (
            <li key={index} className={styles.repeatItem}>
              <div className={styles.repeatHead}>
                <span>{itemLabel} {index + 1}</span>
                <span className={styles.repeatActions}>
                  <button type="button" className="btn btn-ghost btn-small" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${itemLabel.toLowerCase()} ${index + 1} up`}>↑</button>
                  <button type="button" className="btn btn-ghost btn-small" disabled={index === items.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${itemLabel.toLowerCase()} ${index + 1} down`}>↓</button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => onChange(items.filter((_, i) => i !== index))}>
                    Remove<span className="visually-hidden"> {itemLabel.toLowerCase()} {index + 1}</span>
                  </button>
                </span>
              </div>
              {renderItem(item, (patch) => onChange(items.map((it, i) => (i === index ? { ...it, ...patch } : it))), index)}
            </li>
          ))}
        </ol>
      ) : null}
      <div>
        <button type="button" className="btn btn-secondary btn-small" disabled={items.length >= max} onClick={() => onChange([...items, { ...blank }])}>
          {addLabel}
        </button>
        {items.length >= max ? <span className="meta"> Limit of {max} reached.</span> : null}
      </div>
    </>
  );
}

export default function Editor() {
  const { slug } = useParams();
  const isEdit = Boolean(slug);
  const navigate = useNavigate();
  const contentRef = useRef(null);

  const [loadState, setLoadState] = useState({ loading: isEdit, error: null });
  const [form, setForm] = useState(EMPTY);
  const [saved, setSaved] = useState(EMPTY);
  const [original, setOriginal] = useState(null); // the post as loaded (edit mode)
  const [mode, setMode] = useState('write');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [redirectTo, setRedirectTo] = useState(null);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(saved), [form, saved]);
  useUnsavedChanges(dirty && !redirectTo);

  useEffect(() => {
    if (redirectTo && !dirty) navigate(redirectTo);
  }, [redirectTo, dirty, navigate]);

  useEffect(() => {
    if (!isEdit) {
      setForm(EMPTY);
      setSaved(EMPTY);
      setOriginal(null);
      return undefined;
    }
    const controller = new AbortController();
    setLoadState({ loading: true, error: null });
    api
      .get(`/posts/${slug}`, { signal: controller.signal })
      .then((data) => {
        if (!data.viewer?.canEdit) {
          setLoadState({ loading: false, error: { status: 403, message: 'You can only edit your own stories.' } });
          return;
        }
        const initial = fromPost(data.post);
        setForm(initial);
        setSaved(initial);
        setOriginal(data.post);
        setLoadState({ loading: false, error: null });
      })
      .catch((error) => {
        if (!error?.canceled) setLoadState({ loading: false, error });
      });
    return () => controller.abort();
  }, [isEdit, slug]);

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));
  const patch = (values) => setForm((prev) => ({ ...prev, ...values }));

  const insert = (before, after = '', placeholder = '') => {
    const el = contentRef.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const selected = value.slice(start, end) || placeholder;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    patch({ content: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const save = async (isDraft) => {
    const found = validateStory(form, { publishing: !isDraft });
    setErrors(found);
    if (Object.keys(found).length) {
      setConfirmPublish(false);
      toast.error('Please fix the highlighted fields');
      requestAnimationFrame(() => document.getElementById('editor-errors')?.focus());
      return;
    }
    setBusy(true);
    try {
      const payload = toPayload(form, isDraft);
      const data = isEdit ? await api.put(`/posts/${slug}`, payload) : await api.post('/posts', payload);
      toast.success(isDraft ? 'Draft saved' : isEdit && !original?.isDraft ? 'Story updated' : 'Story published');
      const next = fromPost(data.post);
      setForm(next);
      setSaved(next);
      setOriginal(data.post);
      setConfirmPublish(false);
      if (!isDraft) setRedirectTo(`/post/${data.post.slug}`);
      else if (!isEdit || data.post.slug !== slug) setRedirectTo(`/edit/${data.post.slug}`);
    } catch (error) {
      const apiErrors = Object.fromEntries((error?.errors || []).map((e) => [String(e.field || '').split(/[.[]/)[0], e.message]));
      setErrors(apiErrors);
      toast.error(errorMessage(error));
      setConfirmPublish(false);
    } finally {
      setBusy(false);
    }
  };

  if (loadState.loading) return <PageLoader label="Loading the story" />;
  if (loadState.error) return <div className="container"><ErrorState error={loadState.error} /></div>;

  const isPublished = isEdit && original && !original.isDraft;
  const words = countWords(form.content);
  const errorEntries = Object.entries(errors).filter(([, msg]) => msg);

  return (
    <div className={`container-wide ${styles.page}`}>
      <Seo title={isEdit ? 'Edit story' : 'Write a story'} noindex />
      <div className={styles.top}>
        <div>
          <p className="kicker">{isEdit ? (isPublished ? 'Editing a published story' : 'Editing a draft') : 'New story'}</p>
          <h1 className="page-title" style={{ fontSize: 'var(--text-2xl)' }}>{isEdit ? 'Edit story' : 'Write a story'}</h1>
        </div>
        <p className="meta" aria-live="polite">{dirty ? 'Unsaved changes' : isEdit ? 'All changes saved' : ''}</p>
      </div>

      <div style={{ marginBottom: 'var(--space-5)' }}><EmailVerificationNotice /></div>

      {errorEntries.length ? (
        <div id="editor-errors" className="notice notice-error" role="alert" tabIndex={-1} style={{ marginBottom: 'var(--space-5)' }}>
          <p style={{ margin: '0 0 var(--space-2)' }}><strong>Some fields need attention:</strong></p>
          <ul className={styles.errorList}>
            {errorEntries.map(([field, message]) => (
              <li key={field}>{FIELD_LABELS[field] || field}: {message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <form
        className={styles.layout}
        onSubmit={(event) => {
          event.preventDefault();
          const found = validateStory(form, { publishing: true });
          setErrors(found);
          if (Object.keys(found).length) {
            requestAnimationFrame(() => document.getElementById('editor-errors')?.focus());
            return;
          }
          setConfirmPublish(true);
        }}
        noValidate
      >
        <div className={styles.main}>
          <div className={styles.block}>
            <label htmlFor="story-title" className="visually-hidden">Title</label>
            <input
              id="story-title"
              className={styles.titleInput}
              placeholder="Title"
              value={form.title}
              onChange={set('title')}
              maxLength={200}
              aria-invalid={errors.title ? 'true' : 'false'}
              aria-describedby={errors.title ? 'story-title-error' : undefined}
            />
            {errors.title ? <p id="story-title-error" className={styles.error}>{errors.title}</p> : null}
          </div>

          <TextField
            as="textarea"
            rows={2}
            label="Summary"
            hint={`Shown on cards and in search results. Leave blank to use the opening lines. ${form.excerpt.length} / 500`}
            value={form.excerpt}
            onChange={set('excerpt')}
            maxLength={500}
            error={errors.excerpt}
          />

          <div className={styles.block}>
            <div className={styles.editorHead}>
              <label htmlFor="story-content" className={styles.label}>Story</label>
              <div className={styles.modeTabs} role="tablist" aria-label="Editor view">
                <button type="button" role="tab" aria-selected={mode === 'write'} onClick={() => setMode('write')}>Write</button>
                <button type="button" role="tab" aria-selected={mode === 'preview'} onClick={() => setMode('preview')}>Preview</button>
              </div>
            </div>
            {mode === 'write' ? (
              <>
                <div className={styles.toolbar} role="toolbar" aria-label="Formatting" aria-controls="story-content">
                  {TOOLS.map((tool) => (
                    <button key={tool.label} type="button" title={tool.label} onClick={() => insert(tool.before, tool.after, tool.placeholder)}>
                      {tool.text}<span className="visually-hidden"> ({tool.label})</span>
                    </button>
                  ))}
                  <ImageUpload
                    label="Image"
                    purpose="inline"
                    className="btn btn-ghost btn-small"
                    onUploaded={(url) => insert('\n![', `](${url})\n`, 'Describe the photo')}
                  />
                </div>
                <textarea
                  id="story-content"
                  ref={contentRef}
                  className={styles.content}
                  value={form.content}
                  onChange={set('content')}
                  aria-invalid={errors.content ? 'true' : 'false'}
                  aria-describedby="story-content-hint"
                  placeholder="Start with the moment you arrived…"
                  spellCheck
                />
              </>
            ) : (
              <div className={`${styles.preview} prose`} aria-label="Preview">
                {form.content.trim() ? <Markdown>{form.content}</Markdown> : <p className="meta">Nothing to preview yet.</p>}
              </div>
            )}
            <p id="story-content-hint" className={styles.counter}>
              {words.toLocaleString()} words · about {Math.max(1, Math.round(words / 220))} min read · Markdown supported: **bold**, _italic_, ## headings, - lists, [links](https://)
            </p>
            {errors.content ? <p className={styles.error}>{errors.content}</p> : null}
          </div>

          <fieldset className={styles.fieldset}>
            <legend>Cover image</legend>
            <div className={styles.cover}>
              {form.coverImage && isHttpsUrl(form.coverImage) ? <img className={styles.coverPreview} src={form.coverImage} alt="" /> : null}
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'start' }}>
                <ImageUpload label={form.coverImage ? 'Replace photo' : 'Upload photo'} purpose="cover" onUploaded={(url) => patch({ coverImage: url })} />
                {form.coverImage ? <button type="button" className="btn btn-ghost btn-small" onClick={() => patch({ coverImage: '', coverImageAlt: '' })}>Remove</button> : null}
              </div>
              <TextField label="Or paste an image address" type="url" inputMode="url" placeholder="https://" value={form.coverImage} onChange={set('coverImage')} error={errors.coverImage} />
              <TextField
                label="Describe the image"
                hint="Alternative text for screen readers, e.g. “Fishing boats in Essaouira harbour at dusk”."
                value={form.coverImageAlt}
                onChange={set('coverImageAlt')}
                maxLength={200}
                error={errors.coverImageAlt}
              />
            </div>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>Itinerary</legend>
            <p className="meta" style={{ margin: 0 }}>Optional. Add day-by-day plans for itinerary stories.</p>
            {errors.itineraryDays ? <p className="error">{errors.itineraryDays}</p> : null}
            <RepeatList
              items={form.itineraryDays}
              onChange={(itineraryDays) => patch({ itineraryDays })}
              max={30}
              itemLabel="Day"
              addLabel="Add a day"
              blank={{ title: '', description: '' }}
              renderItem={(day, update, index) => (
                <>
                  <TextField label={`Day ${index + 1} title`} value={day.title} maxLength={120} onChange={(e) => update({ title: e.target.value })} />
                  <TextField as="textarea" rows={3} label="What happens" value={day.description} maxLength={2000} onChange={(e) => update({ description: e.target.value })} />
                </>
              )}
            />
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>Places worth knowing</legend>
            <p className="meta" style={{ margin: 0 }}>Optional. Cafés, viewpoints or stays you recommend.</p>
            {errors.bestPlaces ? <p className="error">{errors.bestPlaces}</p> : null}
            <RepeatList
              items={form.bestPlaces}
              onChange={(bestPlaces) => patch({ bestPlaces })}
              max={20}
              itemLabel="Place"
              addLabel="Add a place"
              blank={{ name: '', description: '', mapLink: '' }}
              renderItem={(place, update) => (
                <>
                  <TextField label="Name" value={place.name} maxLength={120} onChange={(e) => update({ name: e.target.value })} />
                  <TextField as="textarea" rows={2} label="Why go" value={place.description} maxLength={500} onChange={(e) => update({ description: e.target.value })} />
                  <TextField label="Map link (optional)" type="url" placeholder="https://" value={place.mapLink} onChange={(e) => update({ mapLink: e.target.value })} />
                </>
              )}
            />
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>Gallery</legend>
            <p className="meta" style={{ margin: 0 }}>Optional. Up to 12 photos shown after the story.</p>
            {form.gallery.length ? (
              <ul className={styles.gallery}>
                {form.gallery.map((url, index) => (
                  <li key={url}>
                    <img src={url} alt={`Gallery photo ${index + 1}`} loading="lazy" />
                    <button type="button" className="btn btn-ghost btn-small" onClick={() => patch({ gallery: form.gallery.filter((u) => u !== url) })}>
                      Remove<span className="visually-hidden"> photo {index + 1}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {form.gallery.length < 12 ? (
              <div>
                <ImageUpload label="Add a photo" purpose="gallery" onUploaded={(url) => setForm((prev) => ({ ...prev, gallery: [...prev.gallery, url].slice(0, 12) }))} />
              </div>
            ) : null}
          </fieldset>
        </div>

        <aside className={styles.sidebar} aria-label="Publishing options">
          <div className={styles.publishBox}>
            <h2>{isPublished ? 'Update' : 'Publish'}</h2>
            <p className="meta" style={{ margin: 0 }}>
              {isPublished ? 'This story is live. Changes appear as soon as you update it.' : 'Drafts are private to you until you publish.'}
            </p>
            <button type="submit" className="btn" disabled={busy}>{isPublished ? 'Update story' : 'Publish…'}</button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => save(true)}>
              {isPublished ? 'Move back to drafts' : 'Save draft'}
            </button>
            {isEdit ? <Link className="text-link" to={`/post/${slug}`}>View {isPublished ? 'story' : 'draft'}</Link> : null}
          </div>

          <fieldset className={styles.fieldset}>
            <legend>Details</legend>
            <TextField as="select" label="Type of story" value={form.travelType} onChange={set('travelType')}>
              {TRAVEL_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </TextField>
            <TextField as="select" label="Category" value={form.category} onChange={set('category')}>
              <option value="">None</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
            </TextField>
            <TextField label="Tags" hint="Separate with commas, up to 10." value={form.tags} onChange={set('tags')} error={errors.tags} />
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>Destination</legend>
            <TextField label="Country" value={form.country} maxLength={80} onChange={set('country')} error={errors.country} autoComplete="country-name" />
            <TextField label="City or region" value={form.city} maxLength={80} onChange={set('city')} error={errors.city} />
            <TextField
              label="Map embed link (optional)"
              hint="From Google Maps (Share → Embed a map) or OpenStreetMap (Share → HTML). Paste only the src address."
              type="url"
              placeholder="https://www.google.com/maps/embed?…"
              value={form.mapEmbedUrl}
              onChange={set('mapEmbedUrl')}
              error={errors.mapEmbedUrl}
            />
          </fieldset>
        </aside>
      </form>

      <ConfirmDialog
        open={confirmPublish}
        title={isPublished ? 'Update this story?' : 'Publish this story?'}
        confirmLabel={isPublished ? 'Update' : 'Publish'}
        busy={busy}
        onConfirm={() => save(false)}
        onCancel={() => setConfirmPublish(false)}
      >
        <p>
          {isPublished
            ? 'Readers will see your changes immediately.'
            : `“${form.title.trim() || 'Untitled'}” will be visible to everyone and listed on the front page and in search.`}
        </p>
      </ConfirmDialog>
    </div>
  );
}
