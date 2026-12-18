import { useState } from 'react';
import { initials } from '../utils/format';

export default function Avatar({ name, src, size = 40 }) {
  const [failed, setFailed] = useState(false);
  const style = {
    width: size,
    height: size,
    borderRadius: '50%',
    flex: 'none',
    background: 'var(--color-sunken)',
    color: 'var(--color-text-muted)',
    display: 'grid',
    placeItems: 'center',
    fontSize: Math.max(12, size * 0.36),
    fontFamily: 'var(--font-serif)',
    overflow: 'hidden'
  };
  if (src && !failed) {
    return <img src={src} alt="" width={size} height={size} style={{ ...style, objectFit: 'cover' }} loading="lazy" onError={() => setFailed(true)} />;
  }
  return <span style={style} aria-hidden="true">{initials(name)}</span>;
}
