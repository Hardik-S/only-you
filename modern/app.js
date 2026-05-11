(function () {
  const GH_API = 'https://api.github.com';
  const ACTION_LIMIT = 30;
  const USERS = {
    hardik: 'iloveananya',
    ananya: 'ilovehardik'
  };

  const el = (id) => document.getElementById(id);
  const loginScreen = el('login-screen');
  const mainScreen = el('main-screen');
  const loginForm = el('login-form');
  const usernameInput = el('username');
  const passwordInput = el('password');
  const currentUser = el('current-user');
  const otherUsername = el('other-username');
  const likeBtn = el('like-btn');
  const superLikeBtn = el('super-like-btn');
  const nextBtn = el('next-btn');
  const card = el('card');
  const cardImg = el('card-img');
  const emptyFeed = el('empty-feed');
  const uploadStatus = el('upload-status');
  const fileInput = el('file-input');
  const uploadBtn = el('upload-btn');
  const openSettings = el('open-settings');
  const settingsDialog = el('settings-dialog');
  const settingsForm = el('settings-form');
  const ghOwner = el('gh-owner');
  const ghRepo = el('gh-repo');
  const ghBranch = el('gh-branch');
  const ghToken = el('gh-token');
  const logoutBtn = el('logout');
  const deckProgress = el('deck-progress');
  const deckState = el('deck-state');
  const cardCounter = el('card-counter');
  const seenCount = el('seen-count');
  const likeCount = el('like-count');
  const superlikeCount = el('superlike-count');
  const uploadCount = el('upload-count');
  const actionLog = el('action-log');
  const exportSession = el('export-session');
  const clearLog = el('clear-log');
  const noteInput = el('note-input');
  const saveNoteBtn = el('save-note-btn');
  const loadNoteBtn = el('load-note-btn');
  const noteStatus = el('note-status');
  const closeSettings = el('close-settings');

  const state = {
    me: null,
    other: null,
    feed: [],
    feedIdx: 0,
    viewedCount: 0,
    actions: [],
    uploads: 0,
    repo: { owner: '', repo: '', branch: 'main', token: '' }
  };

  function inferRepoFromLocation() {
    const { host, pathname } = window.location;
    const ghPagesMatch = host.match(/^([^.]+)\.github\.io$/);
    const parts = pathname.replace(/^\//, '').split('/').filter(Boolean);
    if (ghPagesMatch && parts.length) {
      return { owner: ghPagesMatch[1], repo: parts[0] };
    }
    return null;
  }

  function loadRepoSettings() {
    const saved = localStorage.getItem('ghRepoCfg');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        state.repo = { owner: parsed.owner || '', repo: parsed.repo || '', branch: parsed.branch || 'main', token: parsed.token || '' };
      } catch {
        // keep default branch config
      }
    } else {
      const inferred = inferRepoFromLocation();
      state.repo = {
        owner: inferred?.owner || '',
        repo: inferred?.repo || '',
        branch: 'main',
        token: ''
      };
    }
    ghOwner.value = state.repo.owner || '';
    ghRepo.value = state.repo.repo || '';
    ghBranch.value = state.repo.branch || 'main';
    ghToken.value = state.repo.token || '';
  }

  function saveRepoSettings() {
    state.repo.owner = ghOwner.value.trim();
    state.repo.repo = ghRepo.value.trim();
    state.repo.branch = ghBranch.value.trim() || 'main';
    state.repo.token = ghToken.value.trim();
    localStorage.setItem('ghRepoCfg', JSON.stringify(state.repo));
  }

  function persistSession() {
    if (!state.me) {
      return;
    }
    localStorage.setItem('bumbleLiteSession', JSON.stringify({ me: state.me, ts: Date.now() }));
  }

  function loadSession() {
    try {
      const raw = JSON.parse(localStorage.getItem('bumbleLiteSession') || 'null');
      if (raw?.me && USERS[raw.me]) {
        state.me = raw.me;
        state.other = raw.me === 'hardik' ? 'ananya' : 'hardik';
        return true;
      }
    } catch {}
    return false;
  }

  function clearSession() {
    localStorage.removeItem('bumbleLiteSession');
    state.me = null;
    state.other = null;
  }

  function localKey(kind, user) {
    return `${kind}_${user}`;
  }

  function localGet(kind, user = state.me) {
    const raw = localStorage.getItem(localKey(kind, user));
    try {
      return JSON.parse(raw || '[]');
    } catch {
      return [];
    }
  }

  function localSet(kind, value, user = state.me) {
    localStorage.setItem(localKey(kind, user), JSON.stringify(value));
  }

  function addAction(type, detail) {
    state.actions.unshift({
      type,
      detail,
      at: new Date().toISOString()
    });
    if (state.actions.length > ACTION_LIMIT) {
      state.actions.length = ACTION_LIMIT;
    }
    localStorage.setItem(`activity_${state.me}`, JSON.stringify(state.actions));
    renderActivity();
    renderStats();
  }

  function loadActions() {
    try {
      const items = JSON.parse(localStorage.getItem(`activity_${state.me}`) || '[]');
      if (Array.isArray(items)) {
        state.actions = items;
      }
    } catch {
      state.actions = [];
    }
  }

  function clearActions() {
    state.actions = [];
    localStorage.removeItem(`activity_${state.me}`);
    renderActivity();
    renderStats();
  }

  function renderActivity() {
    actionLog.innerHTML = '';
    if (!state.actions.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No recent actions';
      actionLog.appendChild(empty);
      return;
    }
    state.actions.forEach((entry) => {
      const li = document.createElement('li');
      const time = new Date(entry.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      li.textContent = `[${time}] ${entry.type}: ${entry.detail}`;
      actionLog.appendChild(li);
    });
  }

  async function githubListImages(user) {
    if (!state.repo.owner || !state.repo.repo) {
      return localGet('localImages', user);
    }
    const path = `images/${user}`;
    const response = await fetch(`${GH_API}/repos/${state.repo.owner}/${state.repo.repo}/contents/${encodeURIComponent(path)}?r=${Date.now()}`, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (response.status === 404) {
      return [];
    }
    if (!response.ok) {
      throw new Error('GitHub list failed');
    }
    const data = await response.json();
    return (Array.isArray(data) ? data : [])
      .filter((item) => /(\.png|\.jpg|\.jpeg|\.webp|\.gif)$/i.test(item.name))
      .map((item) => item.download_url);
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = () => reject(new Error('Read error'));
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.readAsDataURL(file);
    });
  }

  async function githubUploadImage(user, file) {
    if (!state.repo.token || !state.repo.owner || !state.repo.repo) {
      const base64 = await fileToBase64(file);
      const arr = localGet('localImages');
      arr.push(`data:${file.type};base64,${base64}`);
      localSet('localImages', arr);
      return;
    }
    const base64 = await fileToBase64(file);
    const safeName = `${Date.now()}-${file.name.replace(/[^a-z0-9_.-]/gi, '_')}`;
    const path = `images/${user}/${safeName}`;
    const response = await fetch(
      `${GH_API}/repos/${state.repo.owner}/${state.repo.repo}/contents/${encodeURIComponent(path)}`,
      {
        method: 'PUT',
        headers: {
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.repo.token}`
        },
        body: JSON.stringify({
          message: `chore: modern upload ${user}/${safeName}`,
          content: base64,
          branch: state.repo.branch
        })
      }
    );
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`GitHub upload failed ${response.status}: ${text}`);
    }
  }

  async function saveNoteRemoteOrLocal() {
    const note = noteInput.value.trim();
    if (!note && !state.me) {
      noteStatus.textContent = 'Sign in first';
      return;
    }
    if (!state.repo.token || !state.repo.owner || !state.repo.repo) {
      localStorage.setItem(`note_${state.me}`, note);
      noteStatus.textContent = 'Note saved locally';
      addAction('note', 'Saved note locally');
      return;
    }
    const path = `notes/${state.me}_to_${state.other}.txt`;
    const response = await fetch(`${GH_API}/repos/${state.repo.owner}/${state.repo.repo}/contents/${encodeURIComponent(path)}`, {
      method: 'PUT',
      headers: {
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.repo.token}`
      },
      body: JSON.stringify({
        message: `chore: update note ${state.me}->${state.other}`,
        content: btoa(unescape(encodeURIComponent(note))),
        branch: state.repo.branch
      })
    });
    if (!response.ok) {
      throw new Error('GitHub note save failed');
    }
    noteStatus.textContent = 'Note saved to GitHub';
    addAction('note', `Saved note for ${state.other}`);
  }

  async function loadNoteRemoteOrLocal() {
    if (!state.me) {
      noteStatus.textContent = 'Sign in first';
      return;
    }
    if (!state.repo.owner || !state.repo.repo) {
      noteInput.value = localStorage.getItem(`note_${state.me}`) || '';
      return;
    }
    try {
      const response = await fetch(`${GH_API}/repos/${state.repo.owner}/${state.repo.repo}/contents/${encodeURIComponent(`notes/${state.other}_to_${state.me}.txt`)}`, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (response.status === 404) {
        noteInput.value = localStorage.getItem(`note_${state.me}`) || '';
        noteStatus.textContent = '';
        return;
      }
      if (!response.ok) throw new Error('GitHub note load failed');
      const payload = await response.json();
      noteInput.value = atob(payload.content.replace(/\s/g, '')) || '';
      noteStatus.textContent = 'Loaded remote note';
    } catch {
      noteInput.value = localStorage.getItem(`note_${state.me}`) || '';
      noteStatus.textContent = 'Fell back to local note';
    }
  }

  function renderCard() {
    const hasImages = state.feed.length > 0 && state.feedIdx < state.feed.length;
    card.classList.remove('has-image');
    if (!hasImages) {
      cardImg.removeAttribute('src');
      emptyFeed.hidden = false;
      deckState.textContent = 'No images loaded';
      deckProgress.textContent = '0 / 0';
      cardCounter.textContent = '';
      return;
    }
    emptyFeed.hidden = true;
    card.classList.add('has-image');
    cardImg.src = state.feed[state.feedIdx];
    cardCounter.textContent = `${state.feedIdx + 1} / ${state.feed.length}`;
    deckState.textContent = `Showing ${state.other}'s photos`;
    deckProgress.textContent = `${state.feedIdx} / ${state.feed.length}`;
  }

  function renderStats() {
    const likes = localGet(`likes_${state.me}`);
    const superLikes = localGet(`superlikes_${state.me}`);
    seenCount.textContent = String(state.viewedCount);
    likeCount.textContent = String(likes.length);
    superlikeCount.textContent = String(superLikes.length);
    uploadCount.textContent = String(state.uploads);
    deckProgress.textContent = `${state.feedIdx} / ${state.feed.length}`;
    renderActivity();
    likeBtn.disabled = !(state.feed.length && state.feedIdx < state.feed.length);
    superLikeBtn.disabled = !(state.feed.length && state.feedIdx < state.feed.length);
    nextBtn.disabled = !(state.feed.length && state.feedIdx < state.feed.length);
  }

  function markLike(isSuper) {
    if (!state.feed.length || state.feedIdx >= state.feed.length) return;
    const currentImage = state.feed[state.feedIdx];
    const kind = isSuper ? 'superlikes' : 'likes';
    const list = localGet(`${kind}`);
    if (!list.includes(currentImage)) {
      list.push(currentImage);
      localSet(`${kind}`, list);
    }
    addAction(isSuper ? 'super-like' : 'like', `Image #${state.feedIdx + 1}`);
    const className = isSuper ? 'super-like' : 'swipe-right';
    card.classList.remove('swipe-right', 'super-like');
    void card.offsetWidth;
    card.classList.add(className);
    setTimeout(() => {
      card.classList.remove(className);
      state.viewedCount += 1;
      nextCard();
    }, 220);
  }

  function nextCard() {
    state.feedIdx = Math.min(state.feedIdx + 1, state.feed.length);
    renderCard();
    renderStats();
  }

  async function loadFeed() {
    otherUsername.textContent = state.other;
    deckState.textContent = 'Loading deck...';
    deckProgress.textContent = '0 / ?';
    cardCounter.textContent = '';
    try {
      state.feed = await githubListImages(state.other);
      state.feedIdx = 0;
      state.viewedCount = 0;
      renderCard();
      renderStats();
    } catch {
      state.feed = localGet('localImages', state.other);
      state.feedIdx = 0;
      state.viewedCount = 0;
      renderCard();
      renderStats();
      deckState.textContent = 'Fell back to local images';
    }
  }

  function clearInput(fileInputId) {
    const input = el(fileInputId);
    if (input) {
      input.value = '';
    }
  }

  function exportSessionSummary() {
    const data = {
      user: state.me,
      other: state.other,
      stats: {
        likes: localGet(`likes_${state.me}`).length,
        superLikes: localGet(`superlikes_${state.me}`).length,
        uploads: state.uploads,
        seen: state.viewedCount
      },
      actions: state.actions,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `only-you-session-${state.me}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    addAction('export', 'Session snapshot exported');
  }

  async function bootstrapSession() {
    loadRepoSettings();
    if (loadSession()) {
      currentUser.textContent = state.me;
      loginScreen.classList.remove('visible');
      mainScreen.classList.add('visible');
      state.viewedCount = 0;
      state.uploads = 0;
      loadActions();
      loadFeed();
      await loadNoteRemoteOrLocal();
      renderStats();
      renderActivity();
    }
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = usernameInput.value.trim().toLowerCase();
    const pass = passwordInput.value;
    if (!USERS[user] || USERS[user] !== pass) {
      alert('Invalid credentials');
      return;
    }
    state.me = user;
    state.other = user === 'hardik' ? 'ananya' : 'hardik';
    state.viewedCount = 0;
    state.uploads = 0;
    persistSession();
    currentUser.textContent = state.me;
    loadActions();
    loadRepoSettings();
    loginScreen.classList.remove('visible');
    mainScreen.classList.add('visible');
    await loadFeed();
    await loadNoteRemoteOrLocal();
  });

  likeBtn.addEventListener('click', () => markLike(false));
  superLikeBtn.addEventListener('click', () => markLike(true));
  nextBtn.addEventListener('click', () => {
    state.feedIdx = Math.min(state.feedIdx + 1, state.feed.length);
    state.viewedCount += 1;
    renderCard();
    renderStats();
  });

  uploadBtn.addEventListener('click', async () => {
    if (!state.me) {
      alert('Please sign in first');
      return;
    }
    const files = fileInput.files;
    if (!files?.length) {
      alert('Pick at least one image');
      return;
    }
    const oversized = Array.from(files).filter((f) => f.size > 5 * 1024 * 1024);
    if (oversized.length) {
      alert(`Too large (>5MB): ${oversized.map((f) => f.name).join(', ')}`);
      return;
    }
    uploadStatus.textContent = 'Uploading...';
    let ok = 0;
    let fail = 0;
    for (const file of files) {
      try {
        await githubUploadImage(state.me, file);
        ok += 1;
        state.uploads += 1;
        uploadStatus.textContent = `Uploaded ${ok}/${files.length}`;
      } catch (err) {
        console.error(err);
        fail += 1;
      }
    }
    uploadStatus.textContent = (state.repo.owner && state.repo.repo && state.repo.token)
      ? `Uploaded ${ok} file(s) to GitHub${fail ? `, ${fail} failed` : ''}`
      : `Saved ${ok} locally${fail ? `, ${fail} failed` : ''}`;
    clearInput('file-input');
    addAction('upload', `${ok} image(s) uploaded`);
    renderStats();
  });

  saveNoteBtn.addEventListener('click', async () => {
    try {
      await saveNoteRemoteOrLocal();
    } catch (err) {
      noteStatus.textContent = 'Failed to save note';
      console.error(err);
    }
  });
  loadNoteBtn.addEventListener('click', loadNoteRemoteOrLocal);
  exportSession.addEventListener('click', exportSessionSummary);
  clearLog.addEventListener('click', () => {
    clearActions();
    addAction('system', 'Activity log cleared');
  });

  openSettings.addEventListener('click', () => {
    loadRepoSettings();
    settingsDialog.showModal();
  });
  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveRepoSettings();
    settingsDialog.close();
    loadFeed();
  });
  closeSettings.addEventListener('click', () => settingsDialog.close());

  logoutBtn.addEventListener('click', () => {
    clearSession();
    loginScreen.classList.add('visible');
    mainScreen.classList.remove('visible');
    usernameInput.value = '';
    passwordInput.value = '';
    noteInput.value = '';
    uploadStatus.textContent = '';
    noteStatus.textContent = '';
  });

  let touchStartX = null;
  let touchStartY = null;
  card.addEventListener('touchstart', (event) => {
    const t = event.changedTouches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }, { passive: true });
  card.addEventListener('touchend', (event) => {
    if (!touchStartX || !touchStartY) {
      return;
    }
    const t = event.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = touchStartY - t.clientY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    if (dy > 60 && absDy > absDx) {
      markLike(true);
    } else if (dx > 40 && absDx > absDy) {
      markLike(false);
    }
    touchStartX = null;
    touchStartY = null;
  }, { passive: true });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      if (!likeBtn.disabled) markLike(false);
    } else if (event.key === 'ArrowUp') {
      if (!superLikeBtn.disabled) markLike(true);
    } else if (event.key === 'ArrowDown') {
      if (!nextBtn.disabled) {
        state.feedIdx = Math.min(state.feedIdx + 1, state.feed.length);
        state.viewedCount += 1;
        renderCard();
        renderStats();
      }
    }
  });

  bootstrapSession();
})();
