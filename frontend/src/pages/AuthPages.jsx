import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiMail, FiLock, FiUser, FiArrowRight } from 'react-icons/fi';

export const AuthPages = ({ mode }) => {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validations
    if (isLogin) {
      if (!email || !password) {
        return setError('All fields are required');
      }
    } else {
      if (!username || !email || !password || !confirmPassword) {
        return setError('All fields are required');
      }
      if (username.length < 3) {
        return setError('Username must be at least 3 characters');
      }
      if (password.length < 6) {
        return setError('Password must be at least 6 characters');
      }
      if (password !== confirmPassword) {
        return setError('Passwords do not match');
      }
    }

    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(username, email, password);
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'An error occurred during authentication');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-card glass-panel">
      <h2 className="form-title">
        {isLogin ? 'Welcome Back' : 'Create Account'}
      </h2>
      <p className="form-subtitle">
        {isLogin 
          ? 'Enter your credentials to access your blog profile' 
          : 'Join our premium community of writers and readers'}
      </p>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        {!isLogin && (
          <div className="form-group">
            <label className="form-label" htmlFor="username">Username</label>
            <div style={{ position: 'relative' }}>
              <input
                id="username"
                type="text"
                className="form-input"
                placeholder="john_doe"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="email">
            {isLogin ? 'Username or Email' : 'Email Address'}
          </label>
          <input
            id="email"
            type="text"
            className="form-input"
            placeholder={isLogin ? 'john_doe or john@example.com' : 'john@example.com'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="form-input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />
        </div>

        {!isLogin && (
          <div className="form-group">
            <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
            />
          </div>
        )}

        <button 
          type="submit" 
          className="btn btn-primary" 
          style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
          disabled={loading}
        >
          {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Sign Up'}
          {!loading && <FiArrowRight />}
        </button>
      </form>

      <Link 
        to={isLogin ? '/register' : '/login'} 
        className="form-toggle-link nav-link"
        style={{ color: '#6366F1', display: 'block', textDecoration: 'none' }}
      >
        {isLogin 
          ? "Don't have an account? Sign Up" 
          : 'Already have an account? Sign In'}
      </Link>
    </div>
  );
};
