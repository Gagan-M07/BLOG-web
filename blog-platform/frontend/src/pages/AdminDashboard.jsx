/**
 * AdminDashboard Page
 * Manage user's blog posts
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { usePost } from '../hooks/usePost';
import { formatDate } from '../utils/formatters';
import Loader from '../components/Loader/Loader';
import Modal from '../components/Modal/Modal';
import styles from './Pages.module.css';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { getPosts, deletePost, isLoading } = usePost();
  const [posts, setPosts] = useState([]);
  const [deletePostId, setDeletePostId] = useState(null);

  useEffect(() => {
    const fetchPosts = async () => {
      const data = await getPosts(1, 100, { author: user?.id });
      if (data) setPosts(data.posts);
    };

    if (user) fetchPosts();
  }, [user, getPosts]);

  const handleDelete = async () => {
    const postToDelete = posts.find(p => p._id === deletePostId);
    await deletePost(postToDelete.slug);
    setPosts(posts.filter(p => p._id !== deletePostId));
    setDeletePostId(null);
  };

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.empty}>
            <p>Please login to access the dashboard</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>📊 Admin Dashboard</h1>
          <p className={styles.heroSubtitle} style={{ color: 'rgba(255, 255, 255, 0.92)' }}>Manage your articles</p>
        </div>
      </section>

      <div className={styles.container}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.25rem',
          gap: '0.8rem',
          flexWrap: 'wrap'
        }}>
          <h2 style={{ margin: 0, color: 'var(--text)' }}>Your Posts ({posts.length})</h2>
          <Link to="/create" className={`${styles.btn} ${styles.primary}`}>
            + New Post
          </Link>
        </div>

        {isLoading ? (
          <Loader />
        ) : posts.length === 0 ? (
          <div className={styles.empty}>
            <p>You haven't published any posts yet.</p>
            <Link to="/create" className={`${styles.btn} ${styles.primary}`} style={{ marginTop: '1rem' }}>
              Write Your First Post
            </Link>
          </div>
        ) : (
          <div style={{
            overflowX: 'auto',
            borderRadius: '14px',
            border: '1px solid rgba(148, 163, 184, 0.28)',
            background: 'rgba(255, 255, 255, 0.92)',
            boxShadow: '0 10px 26px rgba(15, 23, 42, 0.12)'
          }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              backgroundColor: 'transparent'
            }}>
              <thead style={{
                background: 'linear-gradient(135deg, rgba(71, 85, 105, 0.94) 0%, rgba(51, 65, 85, 0.96) 100%)'
              }}>
                <tr>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#f8fafc', fontWeight: 700 }}>Title</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#f8fafc', fontWeight: 700 }}>Published</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#f8fafc', fontWeight: 700 }}>Views</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#f8fafc', fontWeight: 700 }}>Likes</th>
                  <th style={{ padding: '1rem', textAlign: 'center', color: '#f8fafc', fontWeight: 700 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post, index) => (
                  <tr key={post._id} style={{
                    borderBottom: '1px solid rgba(148, 163, 184, 0.28)',
                    background: index % 2 === 0 ? 'rgba(255, 255, 255, 0.94)' : 'rgba(248, 250, 252, 0.82)'
                  }}>
                    <td style={{ padding: '1rem', color: '#1e293b' }}>
                      <strong style={{ color: '#1e293b' }}>{post.title}</strong>
                      {post.isDraft && <span style={{
                        display: 'inline-block',
                        backgroundColor: '#fef3c7',
                        color: '#92400e',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '2rem',
                        fontSize: '0.8rem',
                        marginLeft: '0.5rem'
                      }}>DRAFT</span>}
                    </td>
                    <td style={{ padding: '1rem', color: '#475569' }}>{formatDate(post.createdAt)}</td>
                    <td style={{ padding: '1rem', color: '#475569' }}>👁 {post.views}</td>
                    <td style={{ padding: '1rem', color: '#475569' }}>❤️ {post.likes?.length || 0}</td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <Link to={`/post/${post.slug}`} style={{
                        color: 'var(--primary)',
                        textDecoration: 'none',
                        marginRight: '0.85rem',
                        fontWeight: 600
                      }}>
                        View
                      </Link>
                      <Link to={`/edit/${post.slug}`} style={{
                        color: 'var(--primary)',
                        textDecoration: 'none',
                        marginRight: '0.85rem',
                        fontWeight: 600
                      }}>
                        Edit
                      </Link>
                      <button
                        onClick={() => setDeletePostId(post._id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#ef4444',
                          cursor: 'pointer',
                          textDecoration: 'underline',
                          fontWeight: 600
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={!!deletePostId}
        title="Delete Post"
        onClose={() => setDeletePostId(null)}
        onConfirm={handleDelete}
        confirmText="Delete"
        isDanger={true}
      >
        <p>Are you sure you want to delete this post? This action cannot be undone.</p>
      </Modal>
    </div>
  );
}
