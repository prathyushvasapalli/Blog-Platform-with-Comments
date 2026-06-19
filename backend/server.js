import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from './db.js';
import { JWT_SECRET, authenticateToken } from './middleware.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON body parsing
app.use(cors());
app.use(express.json());

// --- Authentication Endpoints ---

// Register User
app.post('/api/auth/register', (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required' });
  }
  if (username.length < 3 || password.length < 6) {
    return res.status(400).json({ error: 'Username must be >= 3 chars, password >= 6 chars' });
  }

  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync(password, salt);

  try {
    const stmt = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)');
    const result = stmt.run(username, email, hashedPassword);
    const userId = result.lastInsertRowid;

    const token = jwt.sign({ id: userId, username, email }, JWT_SECRET, { expiresIn: '24h' });
    res.status(201).json({ token, user: { id: userId, username, email } });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed: users.username')) {
      return res.status(400).json({ error: 'Username is already taken' });
    }
    if (err.message.includes('UNIQUE constraint failed: users.email')) {
      return res.status(400).json({ error: 'Email is already registered' });
    }
    res.status(500).json({ error: 'Database error registering user' });
  }
});

// Login User
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email/username and password are required' });
  }

  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ? OR username = ?').get(email, email);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(400).json({ error: 'Invalid username/email or password' });
    }

    const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: 'Database error logging in' });
  }
});

// Get Current User Profile
app.get('/api/auth/me', authenticateToken, (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, email, created_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Database error fetching profile' });
  }
});

// --- Blog Posts Endpoints ---

// Get All Posts (with comments count and author names)
app.get('/api/posts', (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT p.*, u.username as author_name, 
             (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comments_count 
      FROM posts p 
      JOIN users u ON p.author_id = u.id 
      ORDER BY p.created_at DESC
    `).all();
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: 'Database error fetching posts' });
  }
});

// Get Single Post (with full details and comments list)
app.get('/api/posts/:id', (req, res) => {
  try {
    const post = db.prepare(`
      SELECT p.*, u.username as author_name 
      FROM posts p 
      JOIN users u ON p.author_id = u.id 
      WHERE p.id = ?
    `).get(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const comments = db.prepare(`
      SELECT c.*, u.username as author_name 
      FROM comments c 
      JOIN users u ON c.author_id = u.id 
      WHERE c.post_id = ? 
      ORDER BY c.created_at DESC
    `).all(req.params.id);

    res.json({ ...post, comments });
  } catch (err) {
    res.status(500).json({ error: 'Database error fetching post details' });
  }
});

// Create Post
app.post('/api/posts', authenticateToken, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  try {
    const stmt = db.prepare('INSERT INTO posts (title, content, author_id) VALUES (?, ?, ?)');
    const result = stmt.run(title, content, req.user.id);
    const newPost = db.prepare(`
      SELECT p.*, u.username as author_name 
      FROM posts p 
      JOIN users u ON p.author_id = u.id 
      WHERE p.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(newPost);
  } catch (err) {
    res.status(500).json({ error: 'Database error creating post' });
  }
});

// Update Post
app.put('/api/posts/:id', authenticateToken, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  try {
    const post = db.prepare('SELECT author_id FROM posts WHERE id = ?').get(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.author_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to edit this post' });
    }

    db.prepare('UPDATE posts SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(title, content, req.params.id);

    const updatedPost = db.prepare(`
      SELECT p.*, u.username as author_name 
      FROM posts p 
      JOIN users u ON p.author_id = u.id 
      WHERE p.id = ?
    `).get(req.params.id);

    res.json(updatedPost);
  } catch (err) {
    res.status(500).json({ error: 'Database error updating post' });
  }
});

// Delete Post
app.delete('/api/posts/:id', authenticateToken, (req, res) => {
  try {
    const post = db.prepare('SELECT author_id FROM posts WHERE id = ?').get(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.author_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this post' });
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
    res.json({ message: 'Post deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Database error deleting post' });
  }
});

// --- Comments Endpoints ---

// Create Comment for Post
app.post('/api/posts/:id/comments', authenticateToken, (req, res) => {
  const { content } = req.body;
  if (!content) {
    return res.status(400).json({ error: 'Comment content is required' });
  }

  try {
    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const stmt = db.prepare('INSERT INTO comments (post_id, author_id, content) VALUES (?, ?, ?)');
    const result = stmt.run(req.params.id, req.user.id, content);
    
    const newComment = db.prepare(`
      SELECT c.*, u.username as author_name 
      FROM comments c 
      JOIN users u ON c.author_id = u.id 
      WHERE c.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(newComment);
  } catch (err) {
    res.status(500).json({ error: 'Database error adding comment' });
  }
});

// Delete Comment
app.delete('/api/comments/:id', authenticateToken, (req, res) => {
  try {
    const comment = db.prepare('SELECT author_id, post_id FROM comments WHERE id = ?').get(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const post = db.prepare('SELECT author_id FROM posts WHERE id = ?').get(comment.post_id);

    // Allowed if user is comment author OR post author
    const isCommentAuthor = comment.author_id === req.user.id;
    const isPostAuthor = post && post.author_id === req.user.id;

    if (!isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ error: 'Not authorized to delete this comment' });
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
    res.json({ message: 'Comment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Database error deleting comment' });
  }
});

// --- System Statistics Endpoint ---
app.get('/api/stats', (req, res) => {
  try {
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const totalPosts = db.prepare('SELECT COUNT(*) as count FROM posts').get().count;
    const totalComments = db.prepare('SELECT COUNT(*) as count FROM comments').get().count;

    res.json({ totalUsers, totalPosts, totalComments });
  } catch (err) {
    res.status(500).json({ error: 'Database error retrieving statistics' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
