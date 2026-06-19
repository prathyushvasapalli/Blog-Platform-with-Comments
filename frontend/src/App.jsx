import React from 'react';
import { BrowserRouter, Routes, Route, Link, NavLink } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Home } from './pages/Home';
import { PostDetail } from './pages/PostDetail';
import { PostForm } from './pages/PostForm';
import { AuthPages } from './pages/AuthPages';
import { FiLogOut, FiPlus, FiBookOpen } from 'react-icons/fi';
import './App.css';

function Navigation() {
  const { user, logout } = useAuth();
  
  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        <FiBookOpen /> InsightOut
      </Link>
      
      <ul className="nav-links">
        <li>
          <NavLink to="/" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            Feed
          </NavLink>
        </li>
        {user ? (
          <>
            <li>
              <NavLink to="/new" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                <FiPlus /> New Post
              </NavLink>
            </li>
            <li className="user-badge">
              <div className="user-avatar">
                {user.username[0].toUpperCase()}
              </div>
              <span style={{ fontSize: '0.9rem', color: '#FFFFFF', fontWeight: 500 }}>{user.username}</span>
            </li>
            <li>
              <button onClick={logout} className="btn btn-secondary nav-link" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                <FiLogOut /> Log Out
              </button>
            </li>
          </>
        ) : (
          <>
            <li>
              <NavLink to="/login" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                Sign In
              </NavLink>
            </li>
            <li>
              <Link to="/register" className="btn btn-primary" style={{ padding: '0.5rem 1.2rem', fontSize: '0.9rem' }}>
                Sign Up
              </Link>
            </li>
          </>
        )}
      </ul>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <p>&copy; {new Date().getFullYear()} InsightOut. Crafted with absolute elegance.</p>
    </footer>
  );
}

function MainRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/posts/:id" element={<PostDetail />} />
      <Route path="/new" element={<PostForm />} />
      <Route path="/edit/:id" element={<PostForm />} />
      <Route path="/login" element={<AuthPages mode="login" />} />
      <Route path="/register" element={<AuthPages mode="register" />} />
      <Route path="*" element={<div style={{ textAlign: 'center', padding: '4rem 0' }}><h2>Page Not Found</h2><p style={{ marginTop: '1rem' }}><Link to="/">Return to Feed</Link></p></div>} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-container">
          <Navigation />
          <main className="main-content">
            <MainRoutes />
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
