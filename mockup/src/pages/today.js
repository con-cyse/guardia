/* Guardia: pages/today */
function today() {
    let p = current(), used = p.used, remaining = Math.max(0, p.budget - used), pct = p.budget ? Math.min(100, used / p.budget * 100) : 100;
    let banner = '';
    if (!p.consent)
        banner = `<div class="note warning">${icon('info')}<div><strong>Make this space your own</strong><p>Choose whether to enable local monitoring, then select your apps.</p>${btn('Set up monitoring', 'consent', 'link')}</div></div>`;
    else if (scenario === 'permission' || scenario === 'partial')
        banner = `<div class="note warning">${icon('info')}<div><strong>${scenario === 'partial' ? 'Some usage could not be measured' : 'Monitoring needs your attention'}</strong><p>Last reliable reading: 10:35 AM. Unobserved time is not counted as zero.</p><button class="link" data-route="access">Review access →</button></div></div>`;
    else if (p.used >= p.budget && !p.override)
        banner = `<div class="note warning">${icon('leaf')}<div><strong>Time for a screen break</strong><p>Your selected-app budget is used up. Essential apps stay available.</p><button class="link" data-route="break">View break screen →</button></div></div>`;
    else if (pct >= 80 && !p.override)
        banner = `<div class="note warning">${icon('clock')}<div><strong>Almost time for a break</strong><p>You’ve used 80% of today’s budget. ${mins(remaining)} left for selected apps.</p></div></div>`;
    return heading('WEDNESDAY, OCTOBER 28', childMode ? `Your time, ${esc(p.alias)}.` : 'A little less screen.<br>A little more life.', childMode ? 'Here’s your selected-app time for today.' : 'Small boundaries. More room for what matters.', `<span class="badge ${status() !== 'Monitoring active' ? 'warning' : ''}">${icon(p.paused ? 'pause' : 'shield')}${status()}</span>`) + banner + `<div class="grid"><div class="stack">${UsageSummary(p)}${UsageBreakdown(p)}</div><div class="stack right-stack">${BreakIdea(p)}${DailyRhythm(p)}</div></div>` + preview();
}
