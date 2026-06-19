import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { FiSearch, FiPlus, FiMessageSquare, FiBookOpen, FiCalendar, FiUser } from 'react-icons/fi';

export const Home = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalPosts: 0, totalComments: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [postsData, statsData] = await Promise.all([
          api.getPosts(),
          api.getStats()
        ]);
        setPosts(postsData);
        setStats(statsData);
      } catch (err) {
        setError('Failed to fetch platform data. Please try again.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredPosts = posts.filter(post => 
    post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    post.author_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div>
      {/* Hero Banner with Stats */}
      <div className="hero-banner glass-panel">
        <h1>Welcome to InsightOut</h1>
        <p>A premium platform for exchanging deep ideas, tech findings, and stories with developers and creators worldwide.</p>
        
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.totalPosts}</div>
            <div className="stat-label">Published Articles</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.totalComments}</div>
            <div className="stat-label">Total Discussions</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.totalUsers}</div>
            <div className="stat-label">Active Authors</div>
          </div>
        </div>
      </div>

      {/* Search and Action Panel */}
      <div className="controls-row">
        <div className="search-wrapper">
          <FiSearch className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search by title, content, or author..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <Link to={user ? '/new' : '/login'}>
          <button className="btn btn-primary">
            <FiPlus /> Create Article
          </button>
        </Link>
      </div>

      {/* Main Content Areas */}
      {loading ? (
        <div className="loading-wrapper">
          <div className="loading-spinner"></div>
          <p>Loading discussions & articles...</p>
        </div>
      ) : error ? (
        <div className="form-error" style={{ textAlign: 'center', margin: '2rem 0' }}>
          {error}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="empty-wrapper glass-panel" style={{ padding: '3rem' }}>
          <FiBookOpen style={{ fontSize: '3rem', marginBottom: '1rem', color: '#6366F1' }} />
          <h3>No articles found</h3>
          <p style={{ marginTop: '0.5rem', color: '#94A3B8' }}>
            {searchQuery ? "We couldn't find any match for your search query." : "Be the first to publish a story on our platform!"}
          </p>
          {searchQuery && (
            <button 
              className="btn btn-secondary" 
              style={{ marginTop: '1.5rem' }} 
              onClick={() => setSearchQuery('')}
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="posts-grid">
          {filteredPosts.map(post => (
            <div key={post.id} className="post-card glass-panel">
              <div className="post-meta">
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <FiUser /> {post.author_name}
                </span>
                <span>•</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <FiCalendar /> {formatDate(post.created_at)}
                </span>
              </div>
              
              <h3>{post.title}</h3>
              <p className="post-snippet">{post.content}</p>
              
              <div className="post-footer">
                <span className="post-comments-indicator">
                  <FiMessageSquare /> {post.comments_count} {post.comments_count === 1 ? 'comment' : 'comments'}
                </span>
                
                <Link to={`/posts/${post.id}`} className="btn btn-secondary btn-sm" style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}>
                  Read Article
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
