import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { FiChevronLeft, FiEdit, FiTrash2, FiCalendar, FiUser, FiMessageSquare, FiSend } from 'react-icons/fi';

export const PostDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [commentLoading, setCommentLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPostDetails = async () => {
      try {
        setLoading(true);
        const data = await api.getPost(id);
        setPost(data);
        setComments(data.comments || []);
      } catch (err) {
        setError('Article not found or failed to load.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPostDetails();
  }, [id]);

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this article? This action cannot be undone.')) {
      return;
    }

    try {
      await api.deletePost(id);
      navigate('/');
    } catch (err) {
      alert(err.message || 'Failed to delete the article');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setCommentLoading(true);
    try {
      const comment = await api.addComment(id, newComment);
      setComments([comment, ...comments]); // Prepend new comment
      setNewComment('');
    } catch (err) {
      alert(err.message || 'Failed to add comment');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) {
      return;
    }

    try {
      await api.deleteComment(commentId);
      setComments(comments.filter(c => c.id !== commentId));
    } catch (err) {
      alert(err.message || 'Failed to delete the comment');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="loading-wrapper">
        <div className="loading-spinner"></div>
        <p>Loading article details...</p>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="post-detail-container" style={{ textAlign: 'center', marginTop: '3rem' }}>
        <div className="form-error">{error || 'Article not found'}</div>
        <Link to="/" className="btn btn-secondary">
          <FiChevronLeft /> Back to Dashboard
        </Link>
      </div>
    );
  }

  const isAuthor = user && post.author_id === user.id;

  return (
    <div className="post-detail-container">
      <Link to="/" className="nav-link" style={{ marginBottom: '1.5rem', display: 'inline-flex' }}>
        <FiChevronLeft /> Back to Feed
      </Link>

      <article className="glass-panel" style={{ padding: '2.5rem', marginBottom: '2.5rem' }}>
        <header className="post-detail-header">
          <h1 className="post-detail-title">{post.title}</h1>
          
          <div className="post-detail-meta">
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', color: '#94A3B8' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <FiUser /> By <strong>{post.author_name}</strong>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <FiCalendar /> {formatDate(post.created_at)}
              </span>
            </div>

            {isAuthor && (
              <div className="post-detail-actions">
                <Link to={`/edit/${post.id}`} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
                  <FiEdit /> Edit
                </Link>
                <button 
                  onClick={handleDeletePost} 
                  className="btn btn-danger" 
                  style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  <FiTrash2 /> Delete
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="post-detail-content">
          {post.content}
        </div>
      </article>

      {/* Discussion Comments Flow */}
      <section className="comments-section">
        <h2 className="comments-header">
          <FiMessageSquare /> Discussion ({comments.length})
        </h2>

        {/* Comment submission form */}
        {user ? (
          <form onSubmit={handleAddComment} className="comment-form glass-panel" style={{ padding: '1.5rem' }}>
            <div className="comment-input-wrapper">
              <textarea
                className="form-input"
                placeholder="Share your thoughts or feedback on this article..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                disabled={commentLoading}
                style={{ minHeight: '100px', resize: 'vertical' }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={commentLoading || !newComment.trim()}>
                  {commentLoading ? 'Posting...' : 'Post Comment'} <FiSend />
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', marginBottom: '2.5rem', color: '#94A3B8' }}>
            <p>Please <Link to="/login" style={{ fontWeight: 600 }}>Sign In</Link> or <Link to="/register" style={{ fontWeight: 600 }}>Sign Up</Link> to write a comment and join the discussion.</p>
          </div>
        )}

        {/* Comment Listings */}
        <div className="comment-list">
          {comments.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#94A3B8', padding: '2rem 0' }}>No comments yet. Start the conversation!</p>
          ) : (
            comments.map(comment => {
              const isCommentOwner = user && comment.author_id === user.id;
              const isPostOwner = user && post.author_id === user.id;
              const canDeleteComment = isCommentOwner || isPostOwner;

              return (
                <div key={comment.id} className="comment-item glass-panel">
                  <div className="comment-meta">
                    <div className="commenter-info">
                      <div className="user-avatar" style={{ width: '20px', height: '20px', fontSize: '0.7rem' }}>
                        {comment.author_name[0].toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#FFFFFF' }}>{comment.author_name}</span>
                      {comment.author_id === post.author_id && (
                        <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', background: 'rgba(99, 102, 241, 0.2)', border: '1px solid rgba(99, 102, 241, 0.4)', borderRadius: '4px', color: '#6366F1' }}>Author</span>
                      )}
                      <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>• {formatDate(comment.created_at)}</span>
                    </div>

                    {canDeleteComment && (
                      <button 
                        onClick={() => handleDeleteComment(comment.id)}
                        className="btn btn-danger" 
                        style={{ padding: '0.3rem', borderRadius: '6px', fontSize: '0.8rem' }}
                        title="Delete comment"
                      >
                        <FiTrash2 />
                      </button>
                    )}
                  </div>
                  <div className="comment-content">
                    {comment.content}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
