/* Guardia: controllers */
function budget() { gate(() => modal('Make time for what matters.', `<p>One daily budget for ${esc(current().alias)}’s selected apps. Changing it preserves recorded usage.</p><form id="budget-form"><div class="field"><label for="minutes">Daily budget in minutes</label><input id="minutes" type="number" min="0" max="1440" step="1" value="${current().budget}" required></div><p>0 means no selected-app time. Resets at midnight.</p><button class="primary full">Save daily budget</button></form>`, d => d.querySelector('form').onsubmit = e => { e.preventDefault(); current().budget = Number($('#minutes').value); close(); render(); toast('Daily budget updated in this demo.'); })); }
function profileSwitch(id) { const p = profiles.find(p => p.id === id); if (!p)
    return; const go = () => { active = id; childMode = p.child; route = 'today'; scenario = 'normal'; render(); toast(`Now using ${p.alias}’s profile.`); }; if (childMode || id !== active)
    gate(go);
else
    nav('today'); }
function addProfile() { if (profiles.filter(p => p.child).length >= 5) {
    toast('This phone can have up to five child profiles.');
    return;
} gate(() => modal('A space of their own.', `<p>Use a nickname, not a full name. The alias, selected apps and usage stay on this phone.</p><form id="profile-form"><div class="field"><label for="alias">Child’s alias</label><input id="alias" maxlength="40" required placeholder="e.g. Little Sprout"></div><label class="check"><input type="checkbox" required>I am authorized to supervise this child and authorize local child-profile and usage processing.</label><div class="note">For the child: “Your guardian chooses your apps and daily time. You can see your time and ask them for help.”</div><button class="primary full">Create local profile</button></form>`, d => d.querySelector('form').onsubmit = e => { e.preventDefault(); const alias = $('#alias').value.trim(); if (!alias || /[\u0000-\u001f\u007f]/.test(alias)) {
    toast('Enter an alias without control characters.');
    return;
} const p = newProfile(Date.now(), alias, true); p.used = 0; p.selected = []; p.paused = true; profiles.push(p); close(); route = 'profiles'; render(); toast('Child profile created. Select it to configure its apps and budget.'); })); }
function localExport() { gate(() => confirmAction('Export local profile data?', 'This downloads fictional profile and usage data as JSON. Files you save or share outside Guardia remain under your control.', () => { const data = { mockup: true, exportedAt: new Date().toISOString(), scope: 'local profile', profile: current() }; const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'guardia-demo-local-export.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Synthetic local export downloaded.'); }, 'Download demo JSON')); }
function cloudAction(deletion = false) { if (offline) {
    toast('Offline: no cloud request has been submitted.');
    return;
} gate(() => confirmAction(deletion ? 'Delete adult account?' : 'Request account export?', deletion ? 'The real flow requires one-time email confirmation, deletes cloud account records and clears this phone. Disconnected devices cannot be erased immediately. This demo only changes its status.' : 'The real flow verifies a one-time email confirmation and exports adult account records only. No child profiles or usage are included.', () => { privacyStatus = 'Demo: waiting for one-time email confirmation. No email was sent.'; render(); modal('Confirm by email', `<p>${privacyStatus}</p>${btn('Simulate email confirmation', 'simulate-email', 'primary full')}`, d => d.querySelector('[data-action=simulate-email]').onclick = () => { if (offline) {
    toast('Reconnect to continue.');
    return;
} close(); privacyStatus = deletion ? 'Demo deletion job acknowledged · pending completion. No real account was deleted.' : 'Demo export request confirmed · preparing adult records. No real cloud export was created.'; render(); toast('Request status updated in the mockup.'); }); }, 'Continue preview', deletion)); }
function requestForm(support = false) { modal(support ? 'How can we help?' : 'Make a privacy request', `<p>${support ? 'Describe the issue without child aliases, usage history or secrets.' : 'You can ask about access, correction, deletion or other rights, including when signed out. Do not include child histories.'} No request is actually sent.</p><form id="request-form"><div class="field"><label for="reply">Demo reply email</label><input id="reply" type="email" value="adult@example.com" required></div><div class="field"><label for="message">Your message</label><textarea id="message" required></textarea></div><button class="primary full">Preview submission</button></form>`, d => d.querySelector('form').onsubmit = e => { e.preventDefault(); if (offline) {
    toast('Offline: request not submitted. Your draft remains here.');
    return;
} close(); privacyStatus = 'Demo request GUA-1042 · submitted in preview only.'; render(); toast('Demo request GUA-1042 created. Nothing was sent.'); }); }
function resetLocal() { profiles = [newProfile(1, 'Adult')]; profiles[0].used = 0; profiles[0].selected = []; profiles[0].consent = false; profiles[0].paused = true; active = 1; childMode = false; scenario = 'empty'; route = 'onboarding'; step = 0; render(); }
const actions = { close, theme: () => { theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; applyTheme(); render(); }, switch: () => { if (childMode) {
        gate(() => { childMode = false; route = 'profiles'; render(); });
        return;
    } nav('profiles'); }, budget, 'add-profile': addProfile, 'export-local': localExport, 'export-cloud': () => cloudAction(false), 'delete-account': () => cloudAction(true), 'privacy-request': () => requestForm(false), support: () => requestForm(true), offline: () => { offline = !offline; render(); }, onboarding: () => { step = 0; nav('onboarding'); }, 'setup-next': () => { if (offline) {
        toast('Account setup needs an internet connection in this preview.');
        return;
    } step++; render(); }, 'setup-back': () => { step = Math.max(0, step - 1); render(); }, resend: () => toast(offline ? 'Offline: no email sent.' : 'Demo email resent. No actual email was sent.'), 'finish-setup': () => nav('apps'), pause: () => gate(() => { if (!current().paused) {
        confirmAction('Pause tracking?', 'No new usage will count while paused. Previously recorded usage remains.', () => { current().paused = true; render(); }, 'Pause tracking');
    }
    else if (!current().consent || !current().selected.length || scenario === 'permission') {
        toast('Enable monitoring consent, select apps and restore required access first.');
    }
    else {
        current().paused = false;
        render();
        toast('Tracking resumed in this preview.');
    } }), override: () => gate(() => confirmAction('Allow selected apps for today?', `The override for ${esc(current().alias)} expires at midnight. Recorded usage and the daily budget stay unchanged.`, () => { current().override = true; route = 'today'; render(); }, 'Allow until midnight')), 'break-controls': () => gate(() => { childMode = false; nav('settings'); }), acknowledge: () => { nav('today'); toast('Reminder acknowledged. The daily limit is still reached.'); }, 'child-mode': () => { const p = profiles.find(p => p.child); if (!p) {
        toast('Create a child profile first.');
        return;
    } active = p.id; childMode = true; route = 'today'; render(); }, 'save-apps': () => { const selection = [...document.querySelectorAll('[data-app]:checked')].map(el => el.dataset.app); gate(() => { current().selected = selection; if (!selection.length)
        current().paused = true; render(); toast(selection.length ? 'App selection saved. Earlier usage is preserved.' : 'No apps selected. Monitoring is paused.'); }); }, repair: () => gate(() => confirmAction('Review Android access', 'The real app opens the relevant Android settings. This button simulates restoring access; it cannot change your device permissions.', () => { scenario = 'normal'; render(); toast('Demo access restored. Missing usage has not been invented.'); }, 'Simulate restored access')), check: () => toast(scenario === 'permission' ? 'Usage access is missing in this scenario.' : scenario === 'partial' ? 'Access available. Earlier usage gap remains.' : 'Demo check complete: required access available.'), consent: () => gate(() => modal('Enable local monitoring?', `<p>Selected-app names and foreground usage are processed on this phone for the active profile. You can withdraw this choice any time.</p><form id="consent-form"><label class="check"><input type="checkbox" required>I authorize local monitoring for this profile.</label><button class="primary full">Save my choice</button></form>`, d => d.querySelector('form').onsubmit = e => { e.preventDefault(); current().consent = true; close(); render(); toast('Consent recorded in demo. Choose apps and review access to resume.'); })), withdraw: () => gate(() => confirmAction('Withdraw monitoring authorization?', current().child ? 'This deletes the entire child profile, alias, settings and usage from this demo.' : 'This stops tracking and erases this profile’s usage, app selections and monitoring authorization. A fresh opt-in is needed to start again.', () => { if (current().child) {
        profiles = profiles.filter(p => p.id !== active);
        active = 1;
        childMode = false;
    }
    else {
        current().consent = false;
        current().selected = [];
        current().used = 0;
        current().paused = true;
    } render(); }, 'Withdraw and erase', true)), 'clear-local': () => gate(() => confirmAction('Clear all local data?', 'All local profiles, settings and usage will be removed from this demo. Cloud records are separate. Export before clearing if needed.', resetLocal, 'Clear local demo', true)), signout: () => gate(() => confirmAction('Sign out and clear this phone?', 'Profiles and usage cannot be restored from your cloud account. This demo returns to onboarding and removes its local sample state.', resetLocal, 'Sign out', true)), recover: () => { close(); modal('Recover your access', `<p><strong>Account password:</strong> an email recovery link resets your cloud password.</p><p><strong>Lost guardian PIN:</strong> verified online ownership plus an explicit local reset is required. Password reset alone does not unlock local history.</p><div class="actions">${btn('Demo password reset', 'password-reset', 'secondary')}${btn('Preview local reset', 'recovery-reset', 'danger')}</div>`); }, 'password-reset': () => toast(offline ? 'Offline: recovery email cannot be requested.' : 'Demo recovery requested. If the account exists, an email would be sent.'), 'recovery-reset': () => { close(); if (offline) {
        toast('Online ownership verification is required.');
        return;
    } confirmAction('Simulate ownership verification and reset?', 'No real identity is verified. This clears all demo profiles and history, then returns to setup.', resetLocal, 'Reset demo', true); }, legal: () => modal('Draft Terms & Privacy', `<p>The project’s full draft documents open separately. Publication details and legal review remain pending.</p><p><a href="../ScreenTimeApp_Terms_and_Privacy.md" target="_blank" rel="noopener">Open Terms of Service & Privacy Policy ↗</a></p><p>Adult accounts use cloud services. Local child profiles, app selections and usage stay on this device. Monitoring and child authorization are separate choices.</p>`), signin: () => modal('Welcome back.', `<p>Demo sign-in only. Use fictional details.</p><form id="signin-form"><div class="field"><label for="login-email">Email</label><input id="login-email" type="email" value="adult@example.com" required></div><div class="field"><label for="login-password">Demo password</label><input id="login-password" type="password" minlength="8" required></div><button class="primary full">Sign in to demo</button></form>${btn('Forgot password?', 'password-reset', 'link')}`, d => d.querySelector('form').onsubmit = e => { e.preventDefault(); if (offline) {
        toast('Sign-in needs an internet connection.');
        return;
    } close(); step = 3; route = 'onboarding'; render(); }) };
