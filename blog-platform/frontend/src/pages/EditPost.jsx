/**
 * EditPost Page
 * Edit an existing blog post
 */

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { usePost } from '../hooks/usePost';
import RichEditor from '../components/RichEditor/RichEditor';
import Loader from '../components/Loader/Loader';
import styles from './Pages.module.css';

export default function EditPost() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getPostBySlug, updatePost, isLoading, error: apiError } = usePost();

  const [post, setPost] = useState(null);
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
    isDraft: false
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchPost = async () => {
      const data = await getPostBySlug(slug);
      if (data?.post) {
        const fetchedPost = data.post;
        setPost(fetchedPost);

        if (user?.id !== fetchedPost.author._id) {
          navigate('/');
          return;
        }

        setFormData({
          title: fetchedPost.title,
          content: fetchedPost.content,
          excerpt: fetchedPost.excerpt || '',
          category: fetchedPost.category || '',
          country: fetchedPost.destination?.country || '',
          city: fetchedPost.destination?.city || '',
          mapEmbedUrl: fetchedPost.destination?.mapEmbedUrl || '',
          travelType: fetchedPost.travelType || 'story',
          gallery: Array.isArray(fetchedPost.gallery) ? fetchedPost.gallery.join('\n') : '',
          bestPlaces: Array.isArray(fetchedPost.bestPlaces)
            ? fetchedPost.bestPlaces.map((place) => `${place.name || ''} - ${place.description || ''}`.trim()).join('\n')
            : '',
          tags: fetchedPost.tags?.join(', ') || '',
          isDraft: fetchedPost.isDraft
        });
      }
    };

    fetchPost();
  }, [slug, getPostBySlug, navigate, user]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title.trim() || formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters';
    }
    if (!formData.content.trim() || formData.content.length < 10) {
      newErrors.content = 'Content must be at least 10 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  const handleContentChange = (e) => {
    setFormData({ ...formData, content: e.target.value });
    if (errors.content) setErrors({ ...errors, content: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const tagsArray = formData.tags
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    const updated = await updatePost(slug, {
      title: formData.title,
      content: formData.content,
      excerpt: formData.excerpt,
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
      isDraft: formData.isDraft
    });

    if (updated?.success) {
      navigate(`/post/${slug}`);
    }
  };

  if (isLoading || !post) return <Loader />;

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>✏️ Edit Article</h1>
        </div>
      </section>

      <div className={styles.container} style={{ maxWidth: '900px' }}>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label htmlFor="title">Article Title *</label>
            <input
              id="title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
            />
            {errors.title && <span style={{ color: '#ef4444' }}>{errors.title}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className={styles.formGroup}>
              <label htmlFor="category">Category</label>
              <select id="category" name="category" value={formData.category} onChange={handleChange}>
                <option value="">Select a category</option>
                <option value="web">Web Development</option>
                <option value="nodejs">Node.js</option>
                <option value="react">React</option>
                <option value="database">Database</option>
                <option value="adventure">Adventure</option>
                <option value="culture">Culture</option>
                <option value="nature">Nature</option>
                <option value="beach">Beach</option>
                <option value="food">Food</option>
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
            <label htmlFor="mapEmbedUrl">Map Embed URL</label>
            <input id="mapEmbedUrl" type="url" name="mapEmbedUrl" value={formData.mapEmbedUrl} onChange={handleChange} />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="excerpt">Excerpt</label>
            <textarea
              id="excerpt"
              name="excerpt"
              value={formData.excerpt}
              onChange={handleChange}
              rows="2"
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="content">Article Content *</label>
            <RichEditor value={formData.content} onChange={handleContentChange} height="500px" />
            {errors.content && <span style={{ color: '#ef4444' }}>{errors.content}</span>}
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="gallery">Gallery URLs (one per line)</label>
            <textarea id="gallery" name="gallery" value={formData.gallery} onChange={handleChange} rows="4" />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="bestPlaces">Best Places (one per line: Place - note)</label>
            <textarea id="bestPlaces" name="bestPlaces" value={formData.bestPlaces} onChange={handleChange} rows="4" />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <input
              id="isDraft"
              type="checkbox"
              name="isDraft"
              checked={formData.isDraft}
              onChange={handleChange}
            />
            <label htmlFor="isDraft" style={{ margin: 0 }}>Save as draft</label>
          </div>

          {apiError && <div className={styles.error}>{apiError}</div>}

          <div className={styles.formFooter}>
            <button type="button" onClick={() => navigate(-1)} className={`${styles.btn} ${styles.secondary}`}>
              Cancel
            </button>
            <button type="submit" disabled={isLoading} className={`${styles.btn} ${styles.primary}`}>
              {isLoading ? 'Updating...' : 'Update Article'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
