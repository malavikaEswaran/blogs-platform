const state = {
  user: null,
  posts: [],
  currentPost: null,
  currentComments: [],
};

// DOM references
const navActions = document.getElementById('nav-actions');
const alertBox = document.getElementById('alert-box');
const authSection = document.getElementById('auth-section');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

const postFormSection = document.getElementById('post-form-section');
const postFormTitle = document.getElementById('post-form-title');
const postForm = document.getElementById('post-form');
const editPostIdInput = document.getElementById('edit-post-id');
const postTitleInput = document.getElementById('post-title');
const postContentInput = document.getElementById('post-content');
const postSubmitBtn = document.getElementById('post-submit-btn');

const postsSection = document.getElementById('posts-section');
const postsList = document.getElementById('posts-list');
const newPostBtn = document.getElementById('new-post-btn');

const postDetailSection = document.getElementById('post-detail-section');
const postDetailCard = document.getElementById('post-detail-card');
const commentCountEl = document.getElementById('comment-count');
const commentForm = document.getElementById('comment-form');
const commentContentInput = document.getElementById('comment-content');
const commentLoginPrompt = document.getElementById('comment-login-prompt');
const commentsList = document.getElementById('comments-list');

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `alert ${type}`;
}

function clearAlert() {
  alertBox.textContent = '';
  alertBox.className = 'alert hidden';
}

function formatDate(dateString) {
  const date = new Date(dateString.replace(' ', 'T') + (dateString.includes('T') ? '' : 'Z'));
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleString();
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong.');
  }
  return data;
}

function renderNav() {
  navActions.innerHTML = '';

  if (state.user) {
    const badge = document.createElement('span');
    badge.className = 'user-badge';
    badge.textContent = `Signed in as ${state.user.username}`;

    const writeBtn = document.createElement('button');
    writeBtn.type = 'button';
    writeBtn.className = 'btn btn-primary btn-sm';
    writeBtn.textContent = 'New Post';
    writeBtn.addEventListener('click', () => openPostForm());

    const logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';
    logoutBtn.className = 'btn btn-ghost btn-sm';
    logoutBtn.textContent = 'Log Out';
    logoutBtn.addEventListener('click', handleLogout);

    navActions.append(badge, writeBtn, logoutBtn);
    newPostBtn.classList.remove('hidden');
  } else {
    const loginBtn = document.createElement('button');
    loginBtn.type = 'button';
    loginBtn.className = 'btn btn-ghost btn-sm';
    loginBtn.textContent = 'Log In';
    loginBtn.addEventListener('click', () => openAuth('login'));

    const regBtn = document.createElement('button');
    regBtn.type = 'button';
    regBtn.className = 'btn btn-primary btn-sm';
    regBtn.textContent = 'Register';
    regBtn.addEventListener('click', () => openAuth('register'));

    navActions.append(loginBtn, regBtn);
    newPostBtn.classList.add('hidden');
  }
}

function showView(view) {
  authSection.classList.add('hidden');
  postFormSection.classList.add('hidden');
  postDetailSection.classList.add('hidden');
  postsSection.classList.add('hidden');

  if (view === 'auth') authSection.classList.remove('hidden');
  if (view === 'post-form') postFormSection.classList.remove('hidden');
  if (view === 'detail') postDetailSection.classList.remove('hidden');
  if (view === 'feed') postsSection.classList.remove('hidden');
}

function openAuth(mode = 'login') {
  clearAlert();
  showView('auth');
  if (mode === 'register') {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
  } else {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
  }
}

function openPostForm(post = null) {
  clearAlert();
  if (!state.user) {
    openAuth('login');
    return;
  }

  if (post) {
    postFormTitle.textContent = 'Edit Post';
    postSubmitBtn.textContent = 'Save Changes';
    editPostIdInput.value = String(post.id);
    postTitleInput.value = post.title;
    postContentInput.value = post.content;
  } else {
    postFormTitle.textContent = 'Write a New Post';
    postSubmitBtn.textContent = 'Publish Post';
    editPostIdInput.value = '';
    postForm.reset();
  }

  showView('post-form');
}

function renderPostsFeed() {
  postsList.innerHTML = '';

  if (state.posts.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'card muted';
    empty.textContent = 'No posts yet. Be the first to publish one!';
    postsList.appendChild(empty);
    return;
  }

  for (const post of state.posts) {
    const card = document.createElement('article');
    card.className = 'card post-card';

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'post-title-link';
    titleBtn.textContent = post.title;
    titleBtn.addEventListener('click', () => loadPostDetail(post.id));

    const meta = document.createElement('div');
    meta.className = 'post-meta';
    meta.textContent = `By ${post.author_username} • ${formatDate(post.created_at)} • ${post.comment_count} comment${post.comment_count === 1 ? '' : 's'}`;

    const excerpt = document.createElement('p');
    excerpt.className = 'post-excerpt';
    excerpt.textContent =
      post.content.length > 220 ? `${post.content.slice(0, 220)}...` : post.content;

    const readBtn = document.createElement('button');
    readBtn.type = 'button';
    readBtn.className = 'btn btn-ghost btn-sm';
    readBtn.textContent = 'Read & Comment';
    readBtn.addEventListener('click', () => loadPostDetail(post.id));

    card.append(titleBtn, meta, excerpt, readBtn);
    postsList.appendChild(card);
  }
}

function renderPostDetail() {
  const post = state.currentPost;
  if (!post) return;

  postDetailCard.innerHTML = '';

  const title = document.createElement('h1');
  title.textContent = post.title;

  const meta = document.createElement('div');
  meta.className = 'post-meta';
  meta.textContent = `By ${post.author_username} • ${formatDate(post.created_at)}`;

  const body = document.createElement('div');
  body.className = 'post-body';
  body.textContent = post.content;

  postDetailCard.append(title, meta, body);

  if (state.user && state.user.id === post.user_id) {
    const actions = document.createElement('div');
    actions.className = 'post-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-ghost btn-sm';
    editBtn.textContent = 'Edit Post';
    editBtn.addEventListener('click', () => openPostForm(post));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger btn-sm';
    deleteBtn.textContent = 'Delete Post';
    deleteBtn.addEventListener('click', () => handleDeletePost(post.id));

    actions.append(editBtn, deleteBtn);
    postDetailCard.appendChild(actions);
  }

  // Comment form visibility
  if (state.user) {
    commentForm.classList.remove('hidden');
    commentLoginPrompt.classList.add('hidden');
  } else {
    commentForm.classList.add('hidden');
    commentLoginPrompt.classList.remove('hidden');
  }

  // Render comments
  commentCountEl.textContent = String(state.currentComments.length);
  commentsList.innerHTML = '';

  if (state.currentComments.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'No comments yet.';
    commentsList.appendChild(empty);
    return;
  }

  for (const comment of state.currentComments) {
    const item = document.createElement('div');
    item.className = 'comment-item';

    const header = document.createElement('div');
    header.className = 'comment-header';

    const left = document.createElement('div');
    const author = document.createElement('span');
    author.className = 'comment-author';
    author.textContent = comment.author_username;

    const date = document.createElement('span');
    date.className = 'comment-date';
    date.textContent = ` • ${formatDate(comment.created_at)}`;

    left.append(author, date);
    header.appendChild(left);

    if (state.user && state.user.id === comment.user_id) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger btn-sm';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => handleDeleteComment(comment.id));
      header.appendChild(delBtn);
    }

    const text = document.createElement('p');
    text.className = 'comment-text';
    text.textContent = comment.content;

    item.append(header, text);
    commentsList.appendChild(item);
  }
}

async function loadCurrentUser() {
  try {
    const data = await apiRequest('/api/auth/me');
    state.user = data.user;
  } catch {
    state.user = null;
  }
  renderNav();
}

async function loadPosts() {
  try {
    const data = await apiRequest('/api/posts');
    state.posts = data.posts;
    renderPostsFeed();
  } catch (err) {
    showAlert(err.message);
  }
}

async function loadPostDetail(postId) {
  clearAlert();
  try {
    const data = await apiRequest(`/api/posts/${postId}`);
    state.currentPost = data.post;
    state.currentComments = data.comments;
    renderPostDetail();
    showView('detail');
  } catch (err) {
    showAlert(err.message);
  }
}

async function handleLogout() {
  clearAlert();
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    state.user = null;
    renderNav();
    showAlert('You have been logged out.', 'success');
    await loadPosts();
    showView('feed');
  } catch (err) {
    showAlert(err.message);
  }
}

async function handleDeletePost(postId) {
  clearAlert();
  try {
    await apiRequest(`/api/posts/${postId}`, { method: 'DELETE' });
    state.currentPost = null;
    showAlert('Post deleted.', 'success');
    await loadPosts();
    showView('feed');
  } catch (err) {
    showAlert(err.message);
  }
}

async function handleDeleteComment(commentId) {
  clearAlert();
  try {
    await apiRequest(`/api/comments/${commentId}`, { method: 'DELETE' });
    await loadPostDetail(state.currentPost.id);
    showAlert('Comment deleted.', 'success');
  } catch (err) {
    showAlert(err.message);
  }
}

// Event listeners
document.getElementById('brand-link').addEventListener('click', async (e) => {
  e.preventDefault();
  clearAlert();
  await loadPosts();
  showView('feed');
});

tabLogin.addEventListener('click', () => openAuth('login'));
tabRegister.addEventListener('click', () => openAuth('register'));

document.getElementById('cancel-auth-btn').addEventListener('click', () => {
  clearAlert();
  showView('feed');
});
document.getElementById('cancel-reg-btn').addEventListener('click', () => {
  clearAlert();
  showView('feed');
});
document.getElementById('cancel-post-btn').addEventListener('click', () => {
  clearAlert();
  showView(state.currentPost && editPostIdInput.value ? 'detail' : 'feed');
});
document.getElementById('back-to-posts-btn').addEventListener('click', async () => {
  clearAlert();
  state.currentPost = null;
  await loadPosts();
  showView('feed');
});
newPostBtn.addEventListener('click', () => openPostForm());

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();
  try {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value,
      }),
    });
    state.user = data.user;
    loginForm.reset();
    renderNav();
    showAlert(`Welcome back, ${state.user.username}!`, 'success');
    await loadPosts();
    showView('feed');
  } catch (err) {
    showAlert(err.message);
  }
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();
  try {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: document.getElementById('reg-username').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value,
      }),
    });
    state.user = data.user;
    registerForm.reset();
    renderNav();
    showAlert(`Account created! Welcome, ${state.user.username}.`, 'success');
    await loadPosts();
    showView('feed');
  } catch (err) {
    showAlert(err.message);
  }
});

postForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const editId = editPostIdInput.value;
  const payload = {
    title: postTitleInput.value,
    content: postContentInput.value,
  };

  try {
    let data;
    if (editId) {
      data = await apiRequest(`/api/posts/${editId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showAlert('Post updated!', 'success');
    } else {
      data = await apiRequest('/api/posts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showAlert('Post published!', 'success');
    }
    postForm.reset();
    await loadPostDetail(data.post.id);
  } catch (err) {
    showAlert(err.message);
  }
});

commentForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();
  if (!state.currentPost) return;

  try {
    await apiRequest(`/api/posts/${state.currentPost.id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content: commentContentInput.value }),
    });
    commentForm.reset();
    await loadPostDetail(state.currentPost.id);
    showAlert('Comment added!', 'success');
  } catch (err) {
    showAlert(err.message);
  }
});

// Initial load
(async function init() {
  await loadCurrentUser();
  await loadPosts();
  showView('feed');
})();
