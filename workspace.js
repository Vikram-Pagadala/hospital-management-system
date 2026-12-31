// Public sample-access flow for a static site. This is not authentication.
const root = document.getElementById('workspace-login');
const app = document.querySelectorAll('[data-workspace]');
const form = document.getElementById('workspace-login-form');
const error = document.getElementById('workspace-login-error');
const email = document.getElementById('workspace-email');
const password = document.getElementById('workspace-password');
email.disabled = false;
password.disabled = false;
document.getElementById('workspace-login-submit').disabled = false;
const passwordToggle = document.getElementById('workspace-password-toggle');
passwordToggle.disabled = false;
function setPasswordShown(shown) {
  password.type = shown ? 'text' : 'password';
  passwordToggle.setAttribute('aria-pressed', String(shown));
  passwordToggle.textContent = shown ? 'Hide password' : 'Show password';
}
passwordToggle.addEventListener('click', () => setPasswordShown(password.type !== 'text'));
const fillAccount = document.getElementById('workspace-account-fill');
fillAccount.disabled = false;
fillAccount.addEventListener('click', () => {
  email.value = root.dataset.account;
  password.value = 'Admin#9999';
  error.hidden = true;
  password.focus();
});
const key = root.dataset.account + '-public-workspace-v1';
let signedIn = false;
try { signedIn = sessionStorage.getItem(key) === '1'; } catch {}
function update() {
  root.hidden = signedIn;
  app.forEach(node => { node.hidden = !signedIn; });
  const skip = document.querySelector('.skip');
  if (skip) skip.setAttribute('href', signedIn ? '#main' : '#workspace-login-title');
}
form.addEventListener('submit', event => {
  event.preventDefault();
  if (email.value.trim().toLowerCase() !== root.dataset.account || password.value !== 'Admin#9999') {
    error.textContent = 'Use the public workspace account shown below.';
    error.hidden = false;
    return;
  }
  error.hidden = true;
  password.value = '';
  setPasswordShown(false);
  signedIn = true;
  try { sessionStorage.setItem(key, '1'); } catch {}
  update();
  document.getElementById('main').focus({preventScroll:true});
  window.scrollTo(0,0);
  window.dispatchEvent(new Event('workspace-opened'));
});
document.getElementById('workspace-book').addEventListener('click', () => {
  location.hash = root.dataset.schedule;
  email.focus();
  document.getElementById('workspace-login-form').scrollIntoView({block:'center',behavior:'auto'});
});
document.getElementById('workspace-logout').addEventListener('click', () => {
  // Close any open editor or guide before hiding the app.
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  const tour = document.getElementById('site-tour-panel');
  if (tour && !tour.hidden) document.getElementById('site-tour-close')?.click();
  signedIn = false;
  try { sessionStorage.removeItem(key); } catch {}
  location.hash = root.dataset.overview;
  form.reset();
  setPasswordShown(false);
  error.hidden = true;
  update();
  email.focus();
  window.scrollTo(0,0);
});
update();
