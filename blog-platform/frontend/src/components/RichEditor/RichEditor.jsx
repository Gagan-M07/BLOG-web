/**
 * RichEditor Component
 * Markdown editor with preview and formatting toolbar
 */

import React, { useState } from 'react';
import Markdown from 'react-markdown';
import styles from './RichEditor.module.css';

const RichEditor = ({
  value,
  onChange,
  placeholder = 'Write your content here...',
  height = '500px'
}) => {
  const [showPreview, setShowPreview] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const insertMarkdown = (before, after = '') => {
    const textarea = document.querySelector(`.${styles.textarea}`);
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end) || 'text';

    const newText =
      text.substring(0, start) +
      before +
      selectedText +
      after +
      text.substring(end);

    onChange({ target: { value: newText } });

    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = start + before.length;
      textarea.focus();
    }, 0);
  };

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <div className={styles.buttonGroup}>
          <button
            type="button"
            title="Bold"
            onClick={() => insertMarkdown('**', '**')}
            className={styles.toolBtn}
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            title="Italic"
            onClick={() => insertMarkdown('*', '*')}
            className={styles.toolBtn}
          >
            <em>I</em>
          </button>
          <button
            type="button"
            title="Code"
            onClick={() => insertMarkdown('`', '`')}
            className={styles.toolBtn}
          >
            {'<>'}
          </button>
        </div>

        <div className={styles.buttonGroup}>
          <button
            type="button"
            title="H1"
            onClick={() => insertMarkdown('# ', '')}
            className={styles.toolBtn}
          >
            H1
          </button>
          <button
            type="button"
            title="H2"
            onClick={() => insertMarkdown('## ', '')}
            className={styles.toolBtn}
          >
            H2
          </button>
          <button
            type="button"
            title="H3"
            onClick={() => insertMarkdown('### ', '')}
            className={styles.toolBtn}
          >
            H3
          </button>
        </div>

        <div className={styles.buttonGroup}>
          <button
            type="button"
            title="Bullet List"
            onClick={() => insertMarkdown('- ', '')}
            className={styles.toolBtn}
          >
            •
          </button>
          <button
            type="button"
            title="Numbered List"
            onClick={() => insertMarkdown('1. ', '')}
            className={styles.toolBtn}
          >
            1.
          </button>
          <button
            type="button"
            title="Blockquote"
            onClick={() => insertMarkdown('> ', '')}
            className={styles.toolBtn}
          >
            "
          </button>
        </div>

        <div className={styles.buttonGroup}>
          <button
            type="button"
            title="Link"
            onClick={() => insertMarkdown('[text](', ')')}
            className={styles.toolBtn}
          >
            🔗
          </button>
          <button
            type="button"
            title="Image"
            onClick={() => insertMarkdown('![alt](', ')')}
            className={styles.toolBtn}
          >
            🖼️
          </button>
        </div>

        <div className={styles.spacer}></div>

        <div className={styles.buttonGroup}>
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className={`${styles.viewBtn} ${showPreview ? styles.active : ''}`}
          >
            {showPreview ? '✎ Edit' : '👁 Preview'}
          </button>
          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className={styles.helpBtn}
          >
            ?
          </button>
        </div>
      </div>

      <div className={styles.editorContainer} style={{ height }}>
        {!showPreview ? (
          <textarea
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={styles.textarea}
          />
        ) : (
          <div className={styles.preview}>
            <Markdown>{value}</Markdown>
          </div>
        )}
      </div>

      {showHelp && (
        <div className={styles.help}>
          <h4>Markdown Syntax Help</h4>
          <table className={styles.helpTable}>
            <tbody>
              <tr>
                <td><code>**text**</code></td>
                <td>Bold</td>
              </tr>
              <tr>
                <td><code>*text*</code></td>
                <td>Italic</td>
              </tr>
              <tr>
                <td><code>`code`</code></td>
                <td>Inline code</td>
              </tr>
              <tr>
                <td><code># Heading</code></td>
                <td>H1 Heading</td>
              </tr>
              <tr>
                <td><code>- item</code></td>
                <td>Bullet list</td>
              </tr>
              <tr>
                <td><code>[link](url)</code></td>
                <td>Link</td>
              </tr>
              <tr>
                <td><code>![alt](url)</code></td>
                <td>Image</td>
              </tr>
              <tr>
                <td><code>&gt; quote</code></td>
                <td>Blockquote</td>
              </tr>
            </tbody>
          </table>
          <button
            type="button"
            onClick={() => setShowHelp(false)}
            className={styles.closeHelp}
          >
            Close
          </button>
        </div>
      )}

      <div className={styles.footer}>
        <small>{value.length} characters</small>
      </div>
    </div>
  );
};

export default RichEditor;
