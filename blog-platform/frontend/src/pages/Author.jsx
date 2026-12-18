import { useParams } from 'react-router-dom';
import { useState } from 'react';
import Seo from '../components/Seo';
import Avatar from '../components/Avatar';
import StoryCard from '../components/StoryCard';
import Pagination from '../components/Pagination';
import { CardSkeletons, EmptyState, ErrorState, PageLoader } from '../components/States';
import { useApi } from '../hooks/useApi';
import { formatDate } from '../utils/format';
import { absoluteUrl } from '../utils/seo';
import styles from './Destinations.module.css';

export default function Author() {
  const { authorId } = useParams();
  const [page, setPage] = useState(1);
  const profile = useApi(`/users/${authorId}`);
  const posts = useApi('/posts', { params: { author: authorId, page, limit: 12 } });
  const author = profile.data?.author;

  if (profile.loading) return <PageLoader />;
  if (profile.error) return <ErrorState error={profile.error} onRetry={profile.reload} />;

  return (
    <div className="container-wide">
      <Seo
        title={author.name}
        description={author.bio || `Travel stories by ${author.name}.`}
        type="profile"
        structuredData={{ '@context': 'https://schema.org', '@type': 'Person', name: author.name, description: author.bio || undefined, url: absoluteUrl(`/author/${authorId}`) }}
      />
      <header className={styles.header} style={{ gridTemplateColumns: 'auto 1fr', alignItems: 'center', maxWidth: '52rem' }}>
        <Avatar name={author.name} src={author.avatar} size={96} />
        <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
          <p className="kicker">Contributor</p>
          <h1 className="page-title">{author.name}</h1>
          <p className="meta">
            <span>{author.postCount} published {author.postCount === 1 ? 'story' : 'stories'}</span>
            <span>Writing since {formatDate(author.createdAt)}</span>
          </p>
        </div>
        {author.bio ? <p className="lede" style={{ gridColumn: '1 / -1' }}>{author.bio}</p> : null}
      </header>

      <section aria-labelledby="author-stories" style={{ borderTop: '1px solid var(--color-text)', paddingTop: 'var(--space-6)' }}>
        <h2 id="author-stories" className="visually-hidden">Stories</h2>
        {posts.loading ? <CardSkeletons count={3} /> : posts.error ? <ErrorState error={posts.error} onRetry={posts.reload} /> : posts.data.posts.length === 0 ? (
          <EmptyState title="No published stories yet" />
        ) : (
          <>
            <div style={{ display: 'grid', gap: 'var(--space-7) var(--space-6)', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 17rem), 1fr))' }}>
              {posts.data.posts.map((post) => <StoryCard key={post._id} post={post} />)}
            </div>
            <Pagination page={page} pages={posts.data.pagination.pages} onChange={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
