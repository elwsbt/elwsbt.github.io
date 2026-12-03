const status = document.getElementById('status');
const open = document.getElementById('open');
const alternate = document.getElementById('alternate');
const token = location.hash.slice(1);

const shortInvite = /^s1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}$/;
const legacyInvite = /^[A-Za-z0-9_-]{8,1600}$/;

if (shortInvite.test(token) || legacyInvite.test(token)) {
  open.href = `learningsupport-connect://invite/open?data=${token}`;
  alternate.href = `intent://invite/open?data=${token}#Intent;scheme=learningsupport-connect;package=hu.learningsupport.connect;end`;
  open.hidden = false;
  alternate.hidden = false;
  status.textContent = 'Ha a chat böngészője nem indítja el az appot, válaszd a chat menüjében a Megnyitás böngészőben lehetőséget.';
} else {
  status.textContent = 'A meghívólink hiányos vagy érvénytelen.';
}
