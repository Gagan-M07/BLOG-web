/**
 * CreatePost Page
 * Form to create a new blog post
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { usePost } from '../hooks/usePost';
import { generateSlug } from '../utils/formatters';
import RichEditor from '../components/RichEditor/RichEditor';
import styles from './Pages.module.css';

export default function CreatePost() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { createPost, isLoading, error: apiError } = usePost();

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    excerpt: '',
    category: '',
    country: '',
    city: '',
    mapEmbedUrl: '',
    travelType: 'story',
    gallery: '',
    bestPlaces: '',
    tags: '',
    coverImage: '',
    isDraft: false
  });

  const [errors, setErrors] = useState({});

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.empty}>
            <p>You must be logged in to create posts</p>
          </div>
        </div>
      </div>
    );
  }

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim() || formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters';
    }

    if (!formData.content.trim() || formData.content.length < 10) {
      newErrors.content = 'Content must be at least 10 characters';
    }

    if (formData.excerpt && formData.excerpt.length > 500) {
      newErrors.excerpt = 'Excerpt cannot exceed 500 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const handleContentChange = (e) => {
    setFormData({ ...formData, content: e.target.value });
    if (errors.content) {
      setErrors({ ...errors, content: '' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const slug = generateSlug(formData.title);
    const tagsArray = formData.tags
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    const postData = {
      title: formData.title,
      content: formData.content,
      slug,
      excerpt: formData.excerpt || formData.content.substring(0, 150),
      category: formData.category,
      destination: {
        country: formData.country,
        city: formData.city,
        mapEmbedUrl: formData.mapEmbedUrl
      },
      travelType: formData.travelType,
      gallery: formData.gallery.split('\n').map((url) => url.trim()).filter(Boolean),
      bestPlaces: formData.bestPlaces
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [name, ...rest] = line.split(' - ');
          return { name: name.trim(), description: rest.join(' - ').trim() };
        }),
      tags: tagsArray,
      coverImage: formData.coverImage,
      isDraft: formData.isDraft
    };

    const result = await createPost(postData);

    if (result?.success) {
      navigate(`/post/${slug}`);
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>✍️ Write a New Article</h1>
          <p className={styles.heroSubtitle}>Share your knowledge with the world</p>
        </div>
      </section>

      <div className={styles.container} style={{ maxWidth: '900px' }}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Title */}
          <div className={styles.formGroup}>
            <label htmlFor="title">Article Title *</label>
            <input
              id="title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter an engaging title..."
              required
            />
            {errors.title && <span style={{ color: '#ef4444', fontSize: '0.9rem' }}>{errors.title}</span>}
          </div>

          {/* Category and Tags */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className={styles.formGroup}>
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
              >
                <option value="">Select a category</option>
                <option value="web">Web Development</option>
                <option value="nodejs">Node.js</option>
                <option value="react">React</option>
                <option value="database">Database</option>
                <option value="devops">DevOps</option>
                <option value="adventure">Adventure</option>
                <option value="culture">Culture</option>
                <option value="nature">Nature</option>
                <option value="beach">Beach</option>
                <option value="food">Food</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="tags">Tags (comma-separated)</label>
              <input
                id="tags"
                type="text"
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                placeholder="e.g. javascript, react, web"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem' }}>
            <div className={styles.formGroup}>
              <label htmlFor="country">Country</label>
              <input id="country" type="text" name="country" value={formData.country} onChange={handleChange} />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="city">City</label>
              <input id="city" type="text" name="city" value={formData.city} onChange={handleChange} />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="travelType">Travel Type</label>
              <select id="travelType" name="travelType" value={formData.travelType} onChange={handleChange}>
                <option value="story">Story</option>
                <option value="guide">Guide</option>
                <option value="itinerary">Itinerary</option>
                <option value="tips">Tips</option>
                <option value="review">Review</option>
              </select>
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="mapEmbedUrl">Map Embed URL (HTTPS, optional)</label>
            <input
              id="mapEmbedUrl"
              type="url"
              name="mapEmbedUrl"
              value={formData.mapEmbedUrl}
              onChange={handleChange}
              placeholder="https://www.google.com/maps/embed?..."
            />
          </div>

          {/* Excerpt */}
          <div className={styles.formGroup}>
            <label htmlFor="excerpt">Excerpt (optional)</label>
            <textarea
              id="excerpt"
              name="excerpt"
              value={formData.excerpt}
              onChange={handleChange}
              placeholder="Brief summary of your article..."
              rows="2"
            />
            {errors.excerpt && <span style={{ color: '#ef4444', fontSize: '0.9rem' }}>{errors.excerpt}</span>}
            <small style={{ opacity: '0.7' }}>{formData.excerpt.length}/500</small>
          </div>

          {/* Cover Image */}
          <div className={styles.formGroup}>
            <label htmlFor="coverImage">Cover Image URL (optional)</label>
            <input
              id="coverImage"
              type="url"
              name="coverImage"
              value={formData.coverImage}
              onChange={handleChange}
              placeholder="https://example.com/image.jpg"
            />
            {formData.coverImage && (
              <img
                src={formData.coverImage}
                alt="Cover preview"
                style={{
                  marginTop: '1rem',
                  maxWidth: '100%',
                  maxHeight: '200px',
                  borderRadius: '0.5rem'
                }}
                onError={() => {
                  setFormData({ ...formData, coverImage: '' });
                }}
              />
            )}
          </div>

          {/* Content Editor */}
          <div className={styles.formGroup}>
            <label htmlFor="content">Article Content * (Markdown supported)</label>
            <RichEditor
              value={formData.content}
              onChange={handleContentChange}
              placeholder="Write your article content here... Supports Markdown!"
              height="500px"
            />
            {errors.content && <span style={{ color: '#ef4444', fontSize: '0.9rem' }}>{errors.content}</span>}
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="gallery">Gallery URLs (one per line, optional)</label>
            <textarea
              id="gallery"
              name="gallery"
              value={formData.gallery}
              onChange={handleChange}
              placeholder="https://...jpg"
              rows="4"
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="bestPlaces">Best Places (one per line: Place - note)</label>
            <textarea
              id="bestPlaces"
              name="bestPlaces"
              value={formData.bestPlaces}
              onChange={handleChange}
              placeholder="Old Town Square - Best at sunrise"
              rows="4"
            />
          </div>

          {/* Draft Checkbox */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <input
              id="isDraft"
              type="checkbox"
              name="isDraft"
              checked={formData.isDraft}
              onChange={handleChange}
            />
            <label htmlFor="isDraft" style={{ margin: 0 }}>Save as draft (not published)</label>
          </div>

          {/* Error Message */}
          {apiError && <div className={styles.error}>{apiError}</div>}

          {/* Submit Buttons */}
          <div className={styles.formFooter}>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className={`${styles.btn} ${styles.secondary}`}
              style={{ textDecoration: 'none' }}
            >
              Cancel
            </button>
            <button type="submit" disabled={isLoading} className={`${styles.btn} ${styles.primary}`}>
              {isLoading ? 'Publishing...' : formData.isDraft ? 'Save Draft' : 'Publish Article'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
