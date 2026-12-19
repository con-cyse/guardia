/* Guardia: state */
let profiles = [newProfile(1, 'Cyril'), newProfile(2, 'Little Sprout', true)], active = 1, route = 'today', childMode = false, scenario = 'normal', offline = false, theme = 'light', step = 0, privacyStatus = '', attempts = 0, lockedUntil = 0;
const current = () => profiles.find(p => p.id === active) || profiles[0];
function status() { const p = current(); return !p.consent ? 'Not configured' : p.paused ? 'Tracking paused' : scenario === 'partial' ? 'Usage incomplete' : scenario === 'permission' ? 'Access needed' : p.override ? 'Override active' : p.used >= p.budget ? 'Daily limit reached' : 'Monitoring active'; }
