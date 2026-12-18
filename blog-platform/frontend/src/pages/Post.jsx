import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import Seo from '../components/Seo';
import Markdown from '../components/Markdown';
import SmartImage from '../components/SmartImage';
import { sizedSrc } from '../utils/imageUrls';
import StoryCard from '../components/StoryCard';
import Avatar from '../components/Avatar';
import Comments from '../components/Comments';
import ConfirmDialog from '../components/ConfirmDialog';
import SaveToCollection from '../components/SaveToCollection';
import { ErrorState, PageLoader } from '../components/States';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { formatDate, placeLabel, storyDate, titleCase, travelTypeLabel } from '../utils/format';
import { extractHeadings } from '../utils/markdown';
import { isAllowedMapEmbed, isHttpsUrl } from '../utils/embeds';
import { SITE_NAME, absoluteUrl } from '../utils/seo';
import styles from './Post.module.css';

const TYPE_PLURALS = { guide: 'Guides', itinerary: 'Itineraries', story: 'Stories', tips: 'Practical tips', review: 'Reviews' };

export default function Post() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  // Re-fetch when the user changes so like/bookmark state and edit rights are correct.
  const { data, error, loading, reload } = useApi(`/posts/${slug}`, { params: { v: user?.id || 'anon' } });
  const [viewer, setViewer] = useState({ isLiked: false, isBookmarked: false, canEdit: false });
  const [likes, setLikes] = useState(0);
  const [busy, setBusy] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);

  const post = data?.post;
  useEffect(() => {
    if (data) {
      setViewer(data.viewer || {});
      setLikes(data.post?.likesCount || 0);
    }
  }, [data]);

  const headings = useMemo(() => extractHeadings(post?.content), [post?.content]);

  if (loading && !post) return <PageLoader label="Loading story" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!post) return null;

  const requireLogin = () => {
    navigate('/auth/login', { state: { from: location.pathname } });
  };

  const toggle = async (kind) => {
    if (!user) return requireLogin();
    if (busy) return undefined;
    setBusy(kind);
    try {
      if (kind === 'like') {
        const res = await api.post(`/posts/${slug}/like`);
        setViewer((v) => ({ ...v, isLiked: res.isLiked }));
        setLikes(res.likesCount);
      } else {
        const res = await api.post(`/posts/${slug}/bookmark`);
        setViewer((v) => ({ ...v, isBookmarked: res.isBookmarked }));
        toast.success(res.isBookmarked ? 'Saved to your reading list' : 'Removed from your reading list');
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy('');
    }
    return undefined;
  };

  const share = async () => {
    const url = absoluteUrl(`/post/${post.slug}`);
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, text: post.excerpt, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied');
      }
    } catch {
      /* user cancelled the share sheet */
    }
  };

  const remove = async () => {
    setBusy('delete');
    try {
      await api.delete(`/posts/${slug}`);
      toast.success('Story deleted');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy('');
      setConfirmDelete(false);
    }
  };

  const place = placeLabel(post.destination);
  const published = storyDate(post);
  const mapUrl = post.destination?.mapEmbedUrl && isAllowedMapEmbed(post.destination.mapEmbedUrl) ? post.destination.mapEmbedUrl : null;
  const gallery = (post.gallery || []).filter(isHttpsUrl);
  const days = post.itineraryDays || [];
  const places = post.bestPlaces || [];

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.excerpt,
        image: post.coverImage ? [post.coverImage] : undefined,
        datePublished: published,
        dateModified: post.updatedAt,
        author: { '@type': 'Person', name: post.author?.name, url: post.author?._id ? absoluteUrl(`/author/${post.author._id}`) : undefined },
        publisher: { '@type': 'Organization', name: SITE_NAME, url: absoluteUrl('/') },
        mainEntityOfPage: absoluteUrl(`/post/${post.slug}`),
        keywords: (post.tags || []).join(', ') || undefined,
        wordCount: undefined
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Stories', item: absoluteUrl('/search') },
          { '@type': 'ListItem', position: 3, name: post.title, item: absoluteUrl(`/post/${post.slug}`) }
        ]
      }
    ]
  };

  return (
    <article className={styles.article}>
      <Seo
        title={post.title}
        description={post.excerpt}
        image={post.coverImage ? sizedSrc(post.coverImage, 1200) : undefined}
        type="article"
        noindex={post.isDraft}
        structuredData={post.isDraft ? undefined : structuredData}
      />

      <header className={`container ${styles.header}`}>
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          <ol>
            <li><Link to="/">Home</Link></li>
            <li><Link to={`/search?type=${post.travelType}`}>{TYPE_PLURALS[post.travelType] || 'Stories'}</Link></li>
            {post.destination?.country ? (
              <li><Link to={`/search?country=${encodeURIComponent(post.destination.country)}`}>{titleCase(post.destination.country)}</Link></li>
            ) : null}
          </ol>
        </nav>
        {post.isDraft ? <p className="notice notice-warning">Draft: only you and editors can see this story.</p> : null}
        <h1 className={styles.title}>{post.title}</h1>
        {post.excerpt ? <p className={styles.dek}>{post.excerpt}</p> : null}

        <div className={styles.byline}>
          <Avatar name={post.author?.name} src={post.author?.avatar} size={44} />
          <div>
            <p className={styles.author}>
              By{' '}
              {post.author?._id ? <Link to={`/author/${post.author._id}`}>{post.author.name}</Link> : post.author?.name || 'Wander World'}
            </p>
            <p className="meta">
              {published ? <span><time dateTime={published}>{formatDate(published)}</time></span> : null}
              <span>{post.readingTime} min read</span>
              {place ? <span>{place}</span> : null}
            </p>
          </div>
        </div>

        <div className={styles.actions} aria-label="Story actions">
          <button type="button" className="btn btn-secondary btn-small" aria-pressed={viewer.isBookmarked} onClick={() => toggle('bookmark')} disabled={busy === 'bookmark' || post.isDraft}>
            {viewer.isBookmarked ? 'Saved' : 'Save'}
          </button>
          <button type="button" className="btn btn-secondary btn-small" aria-pressed={viewer.isLiked} onClick={() => toggle('like')} disabled={busy === 'like' || post.isDraft}>
            {viewer.isLiked ? 'Appreciated' : 'Appreciate'}
            <span className={styles.likeCount} aria-label={`${likes} appreciations`}>{likes}</span>
          </button>
          {user && !post.isDraft ? (
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setCollectionsOpen(true)}>Add to collection</button>
          ) : null}
          <button type="button" className="btn btn-ghost btn-small" onClick={share}>Share</button>
          {viewer.canEdit ? (
            <>
              <Link to={`/edit/${post.slug}`} className="btn btn-ghost btn-small">Edit</Link>
              <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirmDelete(true)}>Delete</button>
            </>
          ) : null}
        </div>
      </header>

      <figure className={`container-wide ${styles.cover}`}>
        <SmartImage src={post.coverImage} alt={post.coverImageAlt || ''} ratio="16 / 9" sizes="(min-width: 90rem) 90rem, 100vw" widths={[640, 1024, 1600, 2200]} priority />
        {post.coverImageAlt ? <figcaption className={styles.caption}>{post.coverImageAlt}</figcaption> : null}
      </figure>

      <div className={`container ${styles.layout}`}>
        {headings.length >= 3 ? (
          <nav className={styles.toc} aria-label="In this story">
            <p className="kicker">In this story</p>
            <ol>
              {headings.map((h) => (
                <li key={h.id} className={h.level === 3 ? styles.tocSub : undefined}>
                  <a href={`#${h.id}`}>{h.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div className={styles.main}>
          {(place || days.length > 0) ? (
            <dl className={styles.facts}>
              {place ? (<div><dt>Destination</dt><dd>{place}</dd></div>) : null}
              <div><dt>Format</dt><dd>{travelTypeLabel(post.travelType)}</dd></div>
              {days.length ? (<div><dt>Length</dt><dd>{days.length} {days.length === 1 ? 'day' : 'days'}</dd></div>) : null}
              {post.category ? (<div><dt>Interest</dt><dd>{titleCase(post.category)}</dd></div>) : null}
            </dl>
          ) : null}

          <Markdown>{post.content}</Markdown>

          {days.length > 0 ? (
            <section className={styles.block} aria-labelledby="itinerary">
              <h2 id="itinerary" className={styles.blockTitle}>Itinerary</h2>
              <ol className={styles.days}>
                {days.map((day, index) => (
                  <li key={`${day.title}-${index}`}>
                    <p className="kicker">Day {index + 1}</p>
                    <h3>{day.title}</h3>
                    {day.description ? <p>{day.description}</p> : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {places.length > 0 ? (
            <section className={styles.block} aria-labelledby="places">
              <h2 id="places" className={styles.blockTitle}>Places worth your time</h2>
              <dl className={styles.places}>
                {places.map((p, index) => (
                  <div key={`${p.name}-${index}`}>
                    <dt>{p.name}</dt>
                    {p.description ? <dd>{p.description}</dd> : null}
                    {p.mapLink && isHttpsUrl(p.mapLink) ? (
                      <dd><a href={p.mapLink} target="_blank" rel="noopener noreferrer nofollow">Open in maps</a></dd>
                    ) : null}
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {gallery.length > 0 ? (
            <section className={styles.block} aria-labelledby="gallery">
              <h2 id="gallery" className={styles.blockTitle}>From the road</h2>
              <div className={styles.gallery}>
                {gallery.map((src, index) => (
                  <a key={src} href={src} target="_blank" rel="noopener noreferrer" className={index === 0 ? styles.galleryWide : undefined}>
                    <SmartImage src={src} alt={`${post.title}, photograph ${index + 1}`} ratio={index === 0 ? '16 / 9' : '1 / 1'} sizes="(min-width: 48rem) 40rem, 100vw" />
                  </a>
                ))}
              </div>
            </section>
          ) : null}

          {mapUrl ? (
            <section className={styles.block} aria-labelledby="map">
              <h2 id="map" className={styles.blockTitle}>Map</h2>
              <iframe
                title={`Map of ${place || post.title}`}
                src={mapUrl}
                className={styles.map}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                sandbox="allow-scripts allow-same-origin allow-popups"
              />
            </section>
          ) : null}

          {post.tags?.length ? (
            <ul className={styles.tags} aria-label="Tags">
              {post.tags.map((tag) => (
                <li key={tag}><Link to={`/search?tags=${encodeURIComponent(tag)}`}>{tag}</Link></li>
              ))}
            </ul>
          ) : null}

          {post.author ? (
            <aside className={styles.authorBox} aria-label="About the author">
              <Avatar name={post.author.name} src={post.author.avatar} size={64} />
              <div>
                <p className="kicker">Written by</p>
                <p className={styles.authorName}>
                  {post.author._id ? <Link to={`/author/${post.author._id}`}>{post.author.name}</Link> : post.author.name}
                </p>
                {post.author.bio ? <p className={styles.authorBio}>{post.author.bio}</p> : null}
              </div>
            </aside>
          ) : null}

          {!post.isDraft ? <Comments postId={post._id} postAuthorId={post.author?._id} initialCount={post.commentCount} /> : null}
        </div>
      </div>

      {data.relatedPosts?.length ? (
        <section className="container-wide section" aria-labelledby="related-heading">
          <div className="section-head">
            <h2 id="related-heading">Further reading</h2>
          </div>
          <div className={styles.related}>
            {data.relatedPosts.map((item) => <StoryCard key={item._id} post={item} />)}
          </div>
        </section>
      ) : null}

      <ConfirmDialog open={confirmDelete} title="Delete this story?" confirmLabel="Delete story" danger busy={busy === 'delete'} onConfirm={remove} onCancel={() => setConfirmDelete(false)}>
        The story, its comments and every reader’s bookmark of it will be permanently removed. This cannot be undone.
      </ConfirmDialog>
      {user && collectionsOpen ? <SaveToCollection postId={post._id} onClose={() => setCollectionsOpen(false)} /> : null}
    </article>
  );
}
