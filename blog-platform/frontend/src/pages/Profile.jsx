/**
 * Profile Page
 * User profile and bookmarks
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import PostCard from '../components/PostCard/PostCard';
import styles from './Profile.module.css';

export default function Profile() {
  const { user, getProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let isActive = true;

    const fetchProfile = async () => {
      setProfileLoading(true);
      setProfileError('');

      const profileData = await getProfile();
      if (!isActive) return;

      if (profileData) {
        setProfile(profileData);
      } else if (user) {
        // Fallback ensures the profile page remains usable even if profile fetch fails.
        setProfileError('Unable to refresh latest profile details right now. Showing saved account info.');
      }

      setProfileLoading(false);
    };

    fetchProfile();

    return () => {
      isActive = false;
    };
  }, [user, getProfile]);

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.empty}>
            <p>Please log in to view your profile.</p>
            <Link to="/auth/login" className={styles.ctaButton}>Go to Login</Link>
          </div>
        </div>
      </div>
    );
  }

  const displayProfile = profile || user;
  const joinedDate = displayProfile?.createdAt ? new Date(displayProfile.createdAt).toLocaleDateString() : 'Recently';
  const initials = displayProfile?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <p className={styles.kicker}>Account</p>
          <h1 className={styles.heroTitle}>Your Travel Profile</h1>
          <p className={styles.heroSubtitle}>
            Manage your details, track saved stories, and keep your traveler identity ready across every session.
          </p>
        </div>
      </section>

      <div className={styles.container}>
        {profileError ? <div className={styles.notice}>{profileError}</div> : null}

        {profileLoading ? <div className={styles.notice}>Refreshing your profile...</div> : null}

        <section className={styles.profileCard}>
          <div className={styles.avatar}>{initials}</div>
          <div className={styles.profileDetails}>
            <h2>{displayProfile.name}</h2>
            <p className={styles.email}>{displayProfile.email}</p>
            <p className={styles.bio}>{displayProfile.bio || 'Add a short travel bio to personalize your profile.'}</p>
            <div className={styles.metaRow}>
              <span className={styles.metaChip}>Member since {joinedDate}</span>
              <span className={styles.metaChip}>Role: {displayProfile.role || 'user'}</span>
              <span className={styles.metaChip}>Bookmarks: {displayProfile.bookmarks?.length || 0}</span>
            </div>
          </div>
        </section>

        {/* Bookmarks */}
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Saved Stories ({displayProfile.bookmarks?.length || 0})</h3>

          {displayProfile.bookmarks && displayProfile.bookmarks.length > 0 ? (
            <div className={styles.postsGrid}>
              {displayProfile.bookmarks.map(post => (
                <PostCard
                  key={post._id || post.id || post.slug}
                  slug={post.slug}
                  title={post.title}
                  description={post.excerpt}
                  author={post.author?.name || 'Travel Editorial Team'}
                  date={post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Recently'}
                  coverImage={post.coverImage}
                  category={post.category}
                  readingTime={post.readingTime}
                  views={post.views}
                />
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <p>You have not bookmarked any stories yet.</p>
              <Link to="/search" className={styles.ctaButton}>
                Explore Stories
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
