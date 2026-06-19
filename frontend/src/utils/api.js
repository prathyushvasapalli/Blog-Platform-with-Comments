const API_URL = 'http://localhost:5000/api';

const apiRequest = async (endpoint, method = 'GET', body = null) => {
  const token = localStorage.getItem('blog_token');
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    method,
    headers,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
};

export const api = {
  // Auth
  register: (username, email, password) => apiRequest('/auth/register', 'POST', { username, email, password }),
  login: (email, password) => apiRequest('/auth/login', 'POST', { email, password }),
  me: () => apiRequest('/auth/me', 'GET'),

  // Posts
  getPosts: () => apiRequest('/posts', 'GET'),
  getPost: (id) => apiRequest(`/posts/${id}`, 'GET'),
  createPost: (title, content) => apiRequest('/posts', 'POST', { title, content }),
  updatePost: (id, title, content) => apiRequest(`/posts/${id}`, 'PUT', { title, content }),
  deletePost: (id) => apiRequest(`/posts/${id}`, 'DELETE'),

  // Comments
  addComment: (postId, content) => apiRequest(`/posts/${postId}/comments`, 'POST', { content }),
  deleteComment: (commentId) => apiRequest(`/comments/${commentId}`, 'DELETE'),

  // Stats
  getStats: () => apiRequest('/stats', 'GET'),
};
