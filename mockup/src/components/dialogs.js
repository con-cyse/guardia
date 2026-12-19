/* Guardia: components/dialogs */
function toast(message) { $('#toast').textContent = message; clearTimeout(toast.timer); toast.timer = setTimeout(() => $('#toast').textContent = '', 4500); }
function modal(title, body, setup) { const d = $('#dialog'); d.innerHTML = `<button class="close" aria-label="Close dialog" data-action="close">✕</button><h2>${title}</h2>${body}`; d.showModal(); if (setup)
    setup(d); }
function close() { $('#dialog').close(); }
function confirmAction(title, body, action, label = 'Confirm', danger = false) { modal(title, `<p>${body}</p><div class="actions">${btn('Cancel', 'close')}${btn(label, 'confirm', danger ? 'danger' : 'primary')}</div>`, d => d.querySelector('[data-action=confirm]').onclick = () => { close(); action(); }); }
function gate(callback) { modal('Guardian check', `<p>This is a simulated guardian gate. Use demo PIN <strong>1234</strong>. Do not enter a real PIN.</p><form id="pin-form"><div class="field"><label for="pin">Demo PIN</label><input id="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required autofocus></div><p id="pin-error" class="error" role="alert"></p><button class="primary full">Unlock demo controls</button></form>${btn('Forgot your PIN?', 'recover', 'link')}`, d => d.querySelector('form').onsubmit = e => { e.preventDefault(); if (Date.now() < lockedUntil) {
    $('#pin-error').textContent = 'Demo locked. Try again in five minutes, or restart the demo.';
    return;
} if ($('#pin').value !== '1234') {
    attempts++;
    if (attempts >= 5) {
        lockedUntil = Date.now() + 300000;
        attempts = 0;
    }
    $('#pin-error').textContent = lockedUntil > Date.now() ? 'Five attempts used. Demo locked for five minutes.' : `Incorrect demo PIN. ${5 - attempts} attempts remaining.`;
    return;
} attempts = 0; close(); callback(); }); }
