import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import Markdown from '../components/Markdown';

describe('Markdown rendering (stored XSS defences)', () => {
  it('does not render raw HTML such as <script> or event handlers', () => {
    const { container } = render(<Markdown>{'Hello <script>alert(1)</script> <img src=x onerror="alert(2)"> world'}</Markdown>);
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.innerHTML).not.toContain('onerror');
  });

  it('neutralises javascript: links', () => {
    const { container } = render(<Markdown>{'[click](javascript:alert(1))'}</Markdown>);
    const link = container.querySelector('a');
    expect(link.getAttribute('href') || '').not.toMatch(/javascript:/i);
  });

  it('opens external links safely', () => {
    const { container } = render(<Markdown>{'[site](https://example.com)'}</Markdown>);
    const link = container.querySelector('a');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(link.getAttribute('rel')).toContain('noreferrer');
  });

  it('drops non-https images', () => {
    const { container } = render(<Markdown>{'![a](http://example.com/a.jpg) ![b](https://example.com/b.jpg)'}</Markdown>);
    const images = container.querySelectorAll('img');
    expect(images).toHaveLength(1);
    expect(images[0].getAttribute('src')).toMatch(/^https:/);
  });

  it('demotes h1 to h2 so the page keeps a single h1, and adds heading ids', () => {
    const { container } = render(<Markdown>{'# Getting there\n\n## Where to stay'}</Markdown>);
    expect(container.querySelector('h1')).toBeNull();
    expect(container.querySelector('h2#getting-there')).not.toBeNull();
  });
});
