(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const page = document.body.dataset.page;

  if (location.protocol === 'file:') {
    if (page === 'stock') {
      document.querySelector('.layout').hidden = true;
      byId('local-start').hidden = false;
    }
    return;
  }

  function message(element, text, error = false) {
    element.textContent = text;
    element.classList.toggle('is-error', error);
  }

  async function api(path, options = {}) {
    let response;
    try {
      const { method = 'GET', body } = options;
      response = await fetch(path, {
        method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch {
      throw new Error('Não foi possível conectar ao StockLab. Tente novamente.');
    }
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 401 && path !== '/api/entrar') location.replace('/entrar');
      throw new Error(result.error || 'Não foi possível concluir a operação.');
    }
    return result;
  }

  function withForm(id, feedback, submit) {
    const form = byId(id);
    const button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      message(feedback, '');
      try {
        await submit();
      } catch (error) {
        message(feedback, error.message, true);
      } finally {
        button.disabled = false;
      }
    });
  }

  if (page === 'login') {
    const feedback = byId('login-message');
    if (new URLSearchParams(location.search).has('senha-alterada')) {
      message(feedback, 'Senha alterada. Entre com a nova senha.');
    }
    withForm('login-form', feedback, async () => {
      const account = await api('/api/entrar', {
        method: 'POST',
        body: { email: byId('login-email').value, password: byId('login-password').value }
      });
      location.replace(account.role === 'cliente' ? '/conta' : '/');
    });
    return;
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  }

  const photoUrl = () => '/api/conta/foto?v=' + Date.now();
  function renderHeader(account) {
    for (const label of document.querySelectorAll('[data-session-role]')) {
      label.textContent = account.roleLabel;
    }
    const badge = document.querySelector('[data-account-avatar]');
    if (!badge) return;
    if (account.hasPhoto) {
      const img = new Image();
      img.src = photoUrl();
      img.alt = '';
      badge.replaceChildren(img);
    } else {
      badge.textContent = initials(account.name);
    }
  }

  for (const button of document.querySelectorAll('[data-logout]')) {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await api('/api/sair', { method: 'POST' });
        location.replace('/entrar');
      } catch (error) {
        const feedback = byId(page === 'stock' ? 'toast' : 'account-message');
        message(feedback, error.message, true);
        if (page === 'stock') {
          feedback.classList.add('visible');
          setTimeout(() => feedback.classList.remove('visible'), 3500);
        }
        button.disabled = false;
      }
    });
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) api('/api/conta').then(renderHeader).catch(() => {});
  });

  if (page === 'stock') {
    api('/api/conta').then(renderHeader).catch(error => {
      const feedback = byId('toast');
      message(feedback, error.message, true);
      feedback.classList.add('visible');
    });
    return;
  }

  const photoInput = byId('profile-photo');
  const nameInput = byId('profile-name');
  const remove = byId('remove-photo');
  const preview = byId('profile-photo-preview');
  const avatarText = byId('profile-initials');
  const profileFeedback = byId('profile-message');
  let account;
  let avatarSource = '';
  let previewObjectUrl;
  let pendingPhoto;

  function showPhoto(source) {
    avatarSource = source;
    if (source) preview.src = source;
    else preview.removeAttribute('src');
    preview.hidden = !source;
    avatarText.hidden = Boolean(source);
    avatarText.textContent = initials(nameInput.value || account.name);
    remove.hidden = !source;
  }

  function releasePreview() {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = undefined;
  }

  function renderProfile(data) {
    account = data;
    renderHeader(data);
    nameInput.value = data.name;
    byId('profile-email').value = data.email;
    byId('stock-link').hidden = data.role === 'cliente';
    byId('account-sections').hidden = false;
    pendingPhoto = undefined;
    photoInput.value = '';
    releasePreview();
    showPhoto(data.hasPhoto ? photoUrl() : '');
  }

  async function renderAdminAccounts() {
    if (account.role !== 'administrador') return;
    const accounts = await api('/api/admin/contas');
    const rows = accounts.map(entry => {
      const row = document.createElement('tr');
      for (const value of [entry.name, entry.email, entry.roleLabel]) {
        row.insertCell().textContent = value;
      }
      return row;
    });
    byId('admin-accounts').replaceChildren(...rows);
    byId('admin-section').hidden = false;
  }

  nameInput.addEventListener('input', () => showPhoto(avatarSource));
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if (!file) return;
    message(profileFeedback, '');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 512 * 1024) {
      photoInput.value = '';
      message(profileFeedback, 'Escolha uma imagem JPG, PNG ou WebP de até 512 KB.', true);
      return;
    }
    releasePreview();
    previewObjectUrl = URL.createObjectURL(file);
    pendingPhoto = file;
    showPhoto(previewObjectUrl);
  });
  remove.addEventListener('click', () => {
    pendingPhoto = null;
    photoInput.value = '';
    releasePreview();
    showPhoto('');
  });

  function encodePhoto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result), { once: true });
      reader.addEventListener('error', () => reject(new Error('Não foi possível ler a foto.')), { once: true });
      reader.readAsDataURL(file);
    });
  }

  withForm('profile-form', profileFeedback, async () => {
    const body = { name: nameInput.value };
    if (pendingPhoto !== undefined) body.photo = pendingPhoto === null ? null : await encodePhoto(pendingPhoto);
    const data = await api('/api/conta', { method: 'PUT', body });
    renderProfile(data);
    message(profileFeedback, 'Perfil salvo.');
    await renderAdminAccounts();
  });

  withForm('password-form', byId('password-message'), async () => {
    await api('/api/conta/senha', {
      method: 'PUT',
      body: {
        current: byId('current-password').value,
        next: byId('new-password').value,
        confirmation: byId('confirm-password').value
      }
    });
    location.replace('/entrar?senha-alterada');
  });

  api('/api/conta').then(data => {
    renderProfile(data);
    return renderAdminAccounts();
  }).catch(error => message(byId('account-message'), error.message, true));
})();
