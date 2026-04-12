import { useEffect, useState } from 'react';
import { useCollection } from '../../hooks/useCollection';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';

export default function SaveToCollectionModal({ postId, isOpen, onClose, postTitle }) {
  const { user } = useAuth();
  const { collections, fetchCollections, createCollection, addPostToCollection } = useCollection();
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      fetchCollections();
    }
  }, [isOpen, user, fetchCollections]);

  const handleAddToExisting = async (collectionId) => {
    setIsLoading(true);
    try {
      await addPostToCollection(collectionId, postId);
      toast.success('Post added to collection!');
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAndAdd = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) {
      toast.error('Collection name is required');
      return;
    }

    setIsLoading(true);
    try {
      const collection = await createCollection(newCollectionName.trim());
      if (collection) {
        await addPostToCollection(collection._id, postId);
        toast.success('Collection created and post added!');
        setNewCollectionName('');
        setShowNewForm(false);
        onClose();
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'var(--bg)',
        borderRadius: '0.75rem',
        padding: '2rem',
        maxWidth: '400px',
        width: '90%',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
        border: '1px solid var(--border)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem'
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text)', margin: 0 }}>
            Save to Collection
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: 'var(--text)',
              opacity: 0.6
            }}
          >
            ✕
          </button>
        </div>

        {showNewForm ? (
          <form onSubmit={handleCreateAndAdd} style={{ marginBottom: '1.5rem' }}>
            <input
              type="text"
              placeholder="Collection name..."
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid var(--border)',
                borderRadius: '0.5rem',
                marginBottom: '1rem',
                fontSize: '0.95rem',
                color: 'var(--text)',
                background: 'var(--bg)',
                boxSizing: 'border-box'
              }}
              disabled={isLoading}
            />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="submit"
                disabled={isLoading || !newCollectionName.trim()}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: 'var(--primary)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.5rem',
                  cursor: 'pointer',
                  fontWeight: '600',
                  opacity: isLoading || !newCollectionName.trim() ? 0.5 : 1
                }}
              >
                {isLoading ? 'Creating...' : 'Create & Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewForm(false);
                  setNewCollectionName('');
                }}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: 'var(--border)',
                  color: 'var(--text)',
                  border: 'none',
                  borderRadius: '0.5rem',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '1.5rem' }}>
              {collections.length === 0 ? (
                <p style={{ color: 'var(--text)', opacity: 0.6, textAlign: 'center', margin: 0 }}>
                  No collections yet. Create your first one!
                </p>
              ) : (
                collections.map(collection => (
                  <button
                    key={collection._id}
                    onClick={() => handleAddToExisting(collection._id)}
                    disabled={isLoading}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '1rem',
                      marginBottom: '0.5rem',
                      background: 'var(--border)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.3s',
                      fontWeight: '500',
                      opacity: isLoading ? 0.5 : 1
                    }}
                    onMouseEnter={(e) => !isLoading && (e.currentTarget.style.background = 'var(--primary)', e.currentTarget.style.color = 'white')}
                    onMouseLeave={(e) => !isLoading && (e.currentTarget.style.background = 'var(--border)', e.currentTarget.style.color = 'var(--text)')}
                  >
                    <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
                      {collection.name}
                    </div>
                    <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                      {collection.posts?.length || 0} posts
                    </div>
                  </button>
                ))
              )}
            </div>

            <button
              onClick={() => setShowNewForm(true)}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'var(--primary)',
                color: 'white',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                fontWeight: '600',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              + New Collection
            </button>
          </>
        )}
      </div>
    </div>
  );
}
