/**
 * CommentSection Component
 * Displays and manages comments on a post
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { formatTimeAgo, getInitials } from '../../utils/formatters';
import apiClient from '../../api/client';
import styles from './CommentSection.module.css';

const CommentSection = ({ postId, commentCount = 0 }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const limit = 5;

  const fetchComments = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await apiClient.get(
        `/comments/${postId}?page=${page}&limit=${limit}`
      );
      setComments(response.comments);
    } catch {
      setError('Failed to load comments');
    } finally {
      setIsLoading(false);
    }
  }, [postId, page]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmitComment = async (e) => {
    e.preventDefault();

    if (!user) {
      setError('Please login to comment');
      return;
    }

    if (!newComment.trim()) {
      setError('Comment cannot be empty');
      return;
    }

    try {
      setIsLoading(true);
      const response = await apiClient.post('/comments', {
        postId,
        comment: newComment
      });

      setComments([response.comment, ...comments]);
      setNewComment('');
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to post comment');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;

    try {
      await apiClient.delete(`/comments/${commentId}`);
      setComments(comments.filter(c => c._id !== commentId));
    } catch {
      setError('Failed to delete comment');
    }
  };

  const handleLikeComment = async (commentId) => {
    if (!user) {
      setError('Please login to like comments');
      return;
    }

    try {
      await apiClient.post(`/comments/${commentId}/like`);
      setComments(
        comments.map(c =>
          c._id === commentId
            ? { ...c, likes: c.likes.includes(user.id) ? c.likes.filter(id => id !== user.id) : [...c.likes, user.id] }
            : c
        )
      );
    } catch {
      setError('Failed to like comment');
    }
  };

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Comments ({commentCount})</h3>

      {user ? (
        <form onSubmit={handleSubmitComment} className={styles.form}>
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your thoughts..."
            className={styles.textarea}
            rows="3"
          />
          <div className={styles.formFooter}>
            {error && <p className={styles.error}>{error}</p>}
            <button
              type="submit"
              disabled={isLoading || !newComment.trim()}
              className={styles.submitBtn}
            >
              {isLoading ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      ) : (
        <div className={styles.loginPrompt}>
          <p>Please login to comment on this post</p>
        </div>
      )}

      <div className={styles.commentsList}>
        {isLoading && comments.length === 0 ? (
          <p className={styles.loading}>Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className={styles.empty}>No comments yet. Be the first to comment!</p>
        ) : (
          comments.map(comment => (
            <div key={comment._id} className={styles.comment}>
              <div className={styles.commentHeader}>
                <div className={styles.userInfo}>
                  <div className={styles.avatar} title={comment.userId.name}>
                    {getInitials(comment.userId.name)}
                  </div>
                  <div className={styles.nameAndTime}>
                    <strong>{comment.userId.name}</strong>
                    <small>{formatTimeAgo(comment.createdAt)}</small>
                  </div>
                </div>
                {user?.id === comment.userId._id && (
                  <button
                    onClick={() => handleDeleteComment(comment._id)}
                    className={styles.deleteBtn}
                    title="Delete comment"
                  >
                    🗑️
                  </button>
                )}
              </div>

              <p className={styles.text}>{comment.comment}</p>

              <div className={styles.actions}>
                <button
                  onClick={() => handleLikeComment(comment._id)}
                  className={`${styles.likeBtn} ${
                    comment.likes?.includes(user?.id) ? styles.liked : ''
                  }`}
                >
                  ❤️ {comment.likes?.length || 0}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {comments.length > 0 && (
        <div className={styles.pagination}>
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className={styles.pageBtn}
          >
            ← Previous
          </button>
          <span className={styles.pageInfo}>Page {page}</span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={comments.length < limit}
            className={styles.pageBtn}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};

export default CommentSection;
