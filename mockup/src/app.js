/* Guardia: app */
function nav(to) { if (childMode && !['today', 'break', 'help'].includes(to)) {
    gate(() => { childMode = false; route = to; render(); });
    return;
} route = to; render(); window.scrollTo(0, 0); }
function render() { shell(); $('#main').innerHTML = TopBar() + (offline ? `<div class="note warning">${icon('wifi')}<div><strong>You’re offline</strong><p>Local views remain available. Account and email actions need a connection.</p></div></div>` : '') + ({ today, apps: appsPage, profiles: profilesPage, settings: settingsPage, access: accessPage, privacy: privacyPage, help: helpPage, break: breakPage, onboarding }[route] || today)(); bindForms(); }
function applyTheme() { document.documentElement.dataset.theme = theme === 'system' ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light') : theme; }
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b)
    return; if (b.dataset.route) {
    nav(b.dataset.route);
    return;
} if (b.dataset.action) {
    actions[b.dataset.action]?.();
    return;
} if (b.dataset.profile) {
    profileSwitch(Number(b.dataset.profile));
    return;
} if (b.dataset.editProfile) {
    const p = profiles.find(p => p.id === Number(b.dataset.editProfile));
    gate(() => modal('Edit profile alias', `<form id="alias-form"><div class="field"><label for="new-alias">Alias · 1–40 characters</label><input id="new-alias" value="${esc(p.alias)}" maxlength="40" required></div><button class="primary full">Save alias</button></form>`, d => d.querySelector('form').onsubmit = e => { e.preventDefault(); const alias = $('#new-alias').value.trim(); if (!alias || /[\u0000-\u001f\u007f]/.test(alias)) {
        toast('Enter a valid alias.');
        return;
    } p.alias = alias; close(); render(); }));
    return;
} if (b.dataset.deleteProfile) {
    const id = Number(b.dataset.deleteProfile);
    gate(() => confirmAction('Delete child profile?', 'Its alias, settings, selected apps, consent and usage will be removed from this demo.', () => { profiles = profiles.filter(p => p.id !== id); if (active === id)
        active = 1; render(); }, 'Delete profile', true));
} });
document.addEventListener('change', e => { if (e.target.id === 'scenario') {
    scenario = e.target.value;
    const p = current();
    p.override = false;
    p.used = ({ normal: 42, warning: Math.ceil(p.budget * .8), exhausted: p.budget, partial: 42, permission: 42, empty: 0 })[scenario];
    render();
} if (e.target.id === 'appearance') {
    theme = e.target.value;
    applyTheme();
} });
document.addEventListener('input', e => { if (e.target.id === 'app-search') {
    let visible = 0;
    document.querySelectorAll('.app-row').forEach(row => { row.hidden = !row.dataset.name.includes(e.target.value.toLowerCase().trim()); if (!row.hidden)
        visible++; });
    $('#no-results').classList.toggle('hidden', !!visible);
} });
function bindForms() { if ($('#signup'))
    $('#signup').onsubmit = e => { e.preventDefault(); if (offline) {
        toast('Offline: setup cannot continue.');
        return;
    } step = 2; render(); }; if ($('#monitor-consent'))
    $('#monitor-consent').onsubmit = e => { e.preventDefault(); current().consent = $('#monitor-optin').checked; current().paused = true; step = 5; render(); }; }
$('#restart').onclick = () => confirmAction('Restart the mockup?', 'This restores the fictional profiles and defaults. No real data is affected.', () => location.reload(), 'Restart demo');
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (theme === 'system')
    applyTheme(); });
applyTheme();
render();
