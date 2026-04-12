/**
 * Profile Page
 * User profile and bookmarks
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import PostCard from '../components/PostCard/PostCard';
import styles from './Profile.module.css';

const resizeImageToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    const source = typeof reader.result === 'string' ? reader.result : '';
    if (!source) {
      reject(new Error('Could not read selected image.'));
      return;
    }

    const img = new Image();
    img.onload = () => {
      const maxSize = 512;
      const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
      const targetWidth = Math.round(img.width * ratio);
      const targetHeight = Math.round(img.height * ratio);

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Image processing is not supported on this device.'));
        return;
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      const compressed = canvas.toDataURL('image/jpeg', 0.82);
      resolve(compressed);
    };
    img.onerror = () => reject(new Error('Could not process the selected image.'));
    img.src = source;
  };
  reader.onerror = () => reject(new Error('Could not read the selected image.'));
  reader.readAsDataURL(file);
});

export default function Profile() {
  const { user, getProfile, updateProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    bio: '',
    avatar: ''
  });
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarData, setAvatarData] = useState('');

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
        setEditForm({
          name: profileData.name || '',
          bio: profileData.bio || '',
          avatar: profileData.avatar || ''
        });
        setAvatarPreview(profileData.avatar || '');
        setAvatarData('');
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

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileError('Please select an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Image size must be 5MB or less.');
      return;
    }

    try {
      const compressedDataUrl = await resizeImageToDataUrl(file);
      setAvatarPreview(compressedDataUrl);
      setAvatarData(compressedDataUrl);
      setProfileError('');
    } catch (error) {
      setProfileError(error.message || 'Could not process the selected image.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');

    if (!editForm.name.trim()) {
      setProfileError('Name is required.');
      return;
    }

    setSaving(true);
    try {
      const result = await updateProfile({
        name: editForm.name.trim(),
        bio: editForm.bio.trim(),
        ...(avatarData
          ? { avatarData }
          : { avatar: editForm.avatar.trim() })
      });
      if (result?.success) {
        setProfile(result.user);
        setAvatarPreview(result.user?.avatar || '');
        setAvatarData('');
        setIsEditing(false);
      }
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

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
          <div className={styles.avatarWrap}>
            {(avatarPreview || displayProfile?.avatar) ? (
              <img src={avatarPreview || displayProfile.avatar} alt={displayProfile.name} className={styles.avatarImage} />
            ) : (
              <div className={styles.avatar}>{initials}</div>
            )}
          </div>
          <div className={styles.profileDetails}>
            <h2>{displayProfile.name}</h2>
            <p className={styles.email}>{displayProfile.email}</p>
            <p className={styles.bio}>{displayProfile.bio || 'Add a short travel bio to personalize your profile.'}</p>
            <div className={styles.metaRow}>
              <span className={styles.metaChip}>Member since {joinedDate}</span>
              <span className={styles.metaChip}>Role: {displayProfile.role || 'user'}</span>
              <span className={styles.metaChip}>Bookmarks: {displayProfile.bookmarks?.length || 0}</span>
            </div>
            <button
              type="button"
              className={styles.editBtn}
              onClick={() => setIsEditing((prev) => !prev)}
            >
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>
        </section>

        {isEditing && (
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Edit Profile</h3>
            <form onSubmit={handleSaveProfile} className={styles.profileForm}>
              <label>
                Name
                <input
                  type="text"
                  name="name"
                  value={editForm.name}
                  onChange={handleEditChange}
                  required
                />
              </label>
              <label>
                Bio
                <textarea
                  name="bio"
                  value={editForm.bio}
                  onChange={handleEditChange}
                  rows={3}
                />
              </label>
              <label>
                Profile Photo
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handleAvatarFileChange}
                />
              </label>
              <div className={styles.formActions}>
                <button type="submit" className={styles.ctaButton} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        )}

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
