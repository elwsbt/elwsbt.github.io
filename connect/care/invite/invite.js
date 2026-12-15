const token = new URLSearchParams(location.hash.slice(1)).get('token');
const isHungarian = navigator.language.toLowerCase().startsWith('hu');
const status = document.querySelector('#status');
const open = document.querySelector('#open');
if (!isHungarian) {
  document.documentElement.lang = 'en';
  document.title = 'Connect Care invitation';
  status.textContent = 'Open Connect to review this Care invitation.';
  open.textContent = 'Open invitation';
}
if (token && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)) {
  open.href = 'learningsupport-connect://care/invite?token=' + encodeURIComponent(token);
  open.hidden = false;
} else {
  status.textContent = isHungarian ? 'A felkérés hivatkozása hiányos.' : 'The invitation link is incomplete.';
}
