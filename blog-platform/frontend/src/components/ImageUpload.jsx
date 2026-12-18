import { useId, useState } from 'react';
import api, { errorMessage } from '../api/client';
import { readImageAsDataUri } from '../utils/image';

/**
 * File picker that resizes an image in the browser, uploads it to
 * POST /api/uploads/image and reports progress. Calls onUploaded(url).
 */
export default function ImageUpload({ label = 'Upload image', purpose = 'inline', onUploaded, disabled, className = 'btn btn-secondary btn-small' }) {
  const id = useId();
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');

  const onChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    try {
      setProgress(0);
      const { dataUri } = await readImageAsDataUri(file, { maxSize: purpose === 'cover' ? 2400 : 1800 });
      const data = await api.post(
        '/uploads/image',
        { image: dataUri, purpose },
        { onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded / e.total) * 100)), timeout: 120000 }
      );
      onUploaded(data.url, data);
    } catch (err) {
      setError(errorMessage(err, 'Upload failed'));
    } finally {
      setProgress(null);
    }
  };

  const busy = progress !== null;
  return (
    <span style={{ display: 'inline-grid', gap: 'var(--space-1)' }}>
      <label htmlFor={id} className={className} aria-disabled={disabled || busy ? 'true' : undefined}>
        {busy ? `Uploading ${progress}%` : label}
      </label>
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="visually-hidden" onChange={onChange} disabled={disabled || busy} />
      {busy ? <progress max="100" value={progress} aria-label="Upload progress" style={{ width: '100%' }} /> : null}
      {error ? <span role="alert" style={{ color: 'var(--color-error)', fontSize: 'var(--text-sm)' }}>{error}</span> : null}
    </span>
  );
}
