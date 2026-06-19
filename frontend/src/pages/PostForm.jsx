import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { FiChevronLeft, FiSend, FiSave } from 'react-icons/fi';

export const PostForm = () => {
  const { id } = useParams();
  const isEdit = !!id;
  
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const fetchPost = async () => {
      if (!isEdit) return;
      try {
        const post = await api.getPost(id);
        if (post.author_id !== user?.id) {
          setError('You are not authorized to edit this article');
        } else {
          setTitle(post.title);
          setContent(post.content);
        }
      } catch (err) {
        setError('Failed to fetch the article details');
        console.error(err);
      } finally {
        setFetching(false);
      }
    };

    if (user) {
      fetchPost();
    }
  }, [id, isEdit, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !content.trim()) {
      return setError('Title and content are required');
    }

    setLoading(true);
    try {
      if (isEdit) {
        await api.updatePost(id, title, content);
        navigate(`/posts/${id}`);
      } else {
        const newPost = await api.createPost(title, content);
        navigate(`/posts/${newPost.id}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to save the article');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || fetching) {
    return (
      <div className="loading-wrapper">
        <div className="loading-spinner"></div>
        <p>Loading details...</p>
      </div>
    );
  }

  return (
    <div className="post-detail-container">
      <Link to={isEdit ? `/posts/${id}` : '/'} className="nav-link" style={{ marginBottom: '1.5rem', display: 'inline-flex' }}>
        <FiChevronLeft /> Back
      </Link>

      <div className="glass-panel" style={{ padding: '2.5rem' }}>
        <h2 style={{ marginBottom: '1.5rem', fontSize: '1.8rem', fontWeight: 800 }}>
          {isEdit ? 'Edit Article' : 'Write a New Article'}
        </h2>

        {error && <div className="form-error">{error}</div>}

        {(!error || (isEdit && title)) && (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="title">Article Title</label>
              <input
                id="title"
                type="text"
                className="form-input"
                placeholder="Enter a catchy title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={loading}
                style={{ fontSize: '1.1rem', fontWeight: 600 }}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="content">Content Body</label>
              <textarea
                id="content"
                className="form-input form-textarea"
                placeholder="Share your story, insights, or guide details..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={loading}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <Link to={isEdit ? `/posts/${id}` : '/'}>
                <button type="button" className="btn btn-secondary" disabled={loading}>
                  Cancel
                </button>
              </Link>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Article'}
                {isEdit ? <FiSave /> : <FiSend />}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
