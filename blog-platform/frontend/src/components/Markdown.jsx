/**
 * Safe Markdown renderer for user-written stories.
 *
 * react-markdown builds React elements from a syntax tree; it never uses
 * innerHTML and ignores raw HTML in the source (no rehype-raw), so <script>,
 * <iframe> and inline event handlers in a post are shown as text or dropped.
 * Its default urlTransform removes javascript:, vbscript: and data: URLs.
 * External links open in a new tab with rel="noopener noreferrer nofollow ugc".
 */

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { slugifyHeading } from '../utils/markdown';
import { sizedSrc } from '../utils/imageUrls';

const textOf = (children) =>
  (Array.isArray(children) ? children : [children])
    .map((child) => (typeof child === 'string' ? child : child?.props?.children ? textOf(child.props.children) : ''))
    .join('');

const heading = (Tag) =>
  function Heading({ children }) {
    return <Tag id={slugifyHeading(textOf(children))}>{children}</Tag>;
  };

const components = {
  h1: heading('h2'), // the page already has the article title as its only <h1>
  h2: heading('h2'),
  h3: heading('h3'),
  a({ href = '', children }) {
    const external = /^https?:\/\//i.test(href);
    return (
      <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer nofollow ugc' } : {})}>
        {children}
      </a>
    );
  },
  img({ src, alt }) {
    if (!src || !/^https:\/\//i.test(src)) return null;
    return <img src={sizedSrc(src, 1400)} alt={alt || ''} loading="lazy" decoding="async" />;
  }
};

export default function Markdown({ children, className = 'prose' }) {
  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
        {String(children || '')}
      </ReactMarkdown>
    </div>
  );
}
