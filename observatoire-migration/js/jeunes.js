window.OBS_tg = window.OBS_tg || 'jeunes';
window.OBS_tgSeuilImp = 20; window.OBS_tgSeuilUrg = 50; window.OBS_tgMinN = 5;
window.OBS_tgPer = window.OBS_tgPer || 'tout';
window.OBS_tgPeriodes = { tout: ['0000', '9999'], p1: ['2006', '2008'], p2: ['2020', '2024'], p3: ['2025', '2026'] };
window.OBS_tgSel = (rows) => { const [a, b] = window.OBS_tgPeriodes[window.OBS_tgPer] || window.OBS_tgPeriodes.tout; return rows.filter((r) => (window.OBS_tg === 'tous' || r.groupe === 'Jeune') && String(r.date).slice(0, 4) >= a && String(r.date).slice(0, 4) <= b); };
window.OBS_tgAnon = (r) => { const t = String(r.temoin || ''); const i = t.indexOf(','); let role = i > 0 ? t.slice(i + 1).trim() : ''; if (!role || /ans$/.test(role)) role = String(r.profil || '').toLowerCase(); const qui = (r.sexe === 'F' ? 'Femme' : 'Homme') + (r.age ? ', ' + r.age + ' ans' : ''); return qui + ', ' + role + (r.lieu && r.lieu !== 'Non précisé' ? ' · ' + r.lieu : ''); };
window.OBS_tgCit = (c) => { const t = String(c || ''); return /[(]traduction[)]$/.test(t) ? '« ' + t.replace(/ [(]traduction[)]$/, '') + ' » (traduction)' : '« ' + t + ' »'; };
window.OBS_tgTheme = window.OBS_tgTheme || ''; window.OBS_tgI = window.OBS_tgI || 0; window.OBS_tgPlay = !!window.OBS_tgPlay;
window.OBS_tgArr = (v) => (Array.isArray(v) ? v : (typeof v === 'string' && v.trim().startsWith('[') ? JSON.parse(v) : (v ? [v] : [])));
window.OBS_tgStats = (rows) => {
  const m = new Map();
  rows.forEach((r) => window.OBS_tgArr(r.themes).forEach((t) => { if (!m.has(t)) m.set(t, []); m.get(t).push(r); }));
  return [...m].map(([theme, list]) => {
    const connus = list.filter((r) => r.intention_partir !== 'Sans objet');
    const oui = list.filter((r) => r.intention_partir === 'Oui').length;
    return { theme, n: list.length, imp: 100 * list.length / rows.length, oui, base: connus.length, urg: connus.length ? 100 * oui / connus.length : null, list };
  }).sort((a, b) => b.n - a.n || a.theme.localeCompare(b.theme, 'fr'));
};
window.OBS_tgQuad = (s) => { if (s.urg === null) return 'Non classé'; const hi = s.imp >= window.OBS_tgSeuilImp, hu = s.urg >= window.OBS_tgSeuilUrg; return hi && hu ? 'Priorités immédiates' : hi ? 'Enjeux de fond' : hu ? 'Signaux d’alerte' : 'À surveiller'; };
window.OBS_tgRedraw = () => ['tg-kpi', 'tg-nuage', 'tg-themes', 'tg-cadran', 'note-tg', 'an-tg', 'tbody-tg', 'tg-n', 'f-tgt', 'tg-lecteur'].forEach((n) => dash.draw(n));
document.querySelectorAll('#f-tg').forEach((sel) => { sel.value = window.OBS_tg; sel.addEventListener('change', () => { window.OBS_tg = sel.value; window.OBS_tgI = 0; window.OBS_tgRedraw(); }); });
document.querySelectorAll('#f-tgp').forEach((sel) => { sel.value = window.OBS_tgPer; sel.addEventListener('change', () => { window.OBS_tgPer = sel.value; window.OBS_tgI = 0; window.OBS_tgRedraw(); }); });
window.OBS_tgVoir = (theme) => { window.OBS_tgTheme = theme; window.OBS_tgI = 0; dash.draw('f-tgt'); dash.draw('tg-lecteur'); const b = document.getElementById('lecteur-temoignages'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
document.querySelectorAll('#tg-prec').forEach((b) => b.addEventListener('click', () => { window.OBS_tgI -= 1; dash.draw('tg-lecteur'); }));
document.querySelectorAll('#tg-suiv').forEach((b) => b.addEventListener('click', () => { window.OBS_tgI += 1; dash.draw('tg-lecteur'); }));
const tgJeu = (on) => { window.OBS_tgPlay = on; document.querySelectorAll('#tg-lire').forEach((b) => { b.hidden = on; }); document.querySelectorAll('#tg-pause').forEach((b) => { b.hidden = !on; }); };
document.querySelectorAll('#tg-lire').forEach((b) => b.addEventListener('click', () => tgJeu(true)));
document.querySelectorAll('#tg-pause').forEach((b) => b.addEventListener('click', () => tgJeu(false)));
setInterval(() => { if (window.OBS_tgPlay && !document.hidden) { window.OBS_tgI += 1; dash.draw('tg-lecteur'); } }, 7000);
const tgErr = (el, txt) => { el.replaceChildren(); const p = document.createElement('p'); p.className = 'err'; p.textContent = txt; el.appendChild(p); };
const tgData = (el) => { const d = dash.data('temoignages'); if (d.status === 'error') { tgErr(el, 'Les témoignages n’ont pas pu être chargés.'); return null; } if (d.status !== 'ok') { el.textContent = '—'; return null; } return d.data; };
const tgTip = (el) => { const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; el.appendChild(tip); return tip; };
const tgShow = (el, tip, event, w, lignes) => { tip.replaceChildren(); lignes.forEach((l, i) => { const d = document.createElement(i ? 'div' : 'b'); if (i > 1) d.className = 'muted'; d.textContent = l; tip.appendChild(d); }); tip.hidden = false; const [px, py] = d3.pointer(event, el); tip.style.left = Math.min(px + 12, w - 250) + 'px'; tip.style.top = Math.max(0, py - 10) + 'px'; };

dash.draw('tg-n', (el) => { const d = dash.data('temoignages'); el.textContent = d.status === 'ok' ? String(d.data.length) : '—'; });
dash.draw('tg-kpi', (el) => {
  const all = tgData(el); if (!all) return; el.replaceChildren();
  const rows = window.OBS_tgSel(all);
  const srcs = new Set(rows.map((r) => r.source + r.url)).size;
  const ans = rows.map((r) => String(r.date).slice(0, 4)).sort();
  const fem = rows.filter((r) => r.sexe === 'F').length;
  const connus = rows.filter((r) => r.intention_partir !== 'Sans objet');
  const oui = rows.filter((r) => r.intention_partir === 'Oui').length;
  const tiles = [
    [String(rows.length), 'témoignages analysés' + (window.OBS_tg === 'tous' ? ' (jeunes, proches et acteurs locaux)' : ' de jeunes'), ''],
    [String(srcs), 'articles de presse sources, ' + (ans.length ? ans[0] + '–' + ans[ans.length - 1] : ''), ''],
    [String(fem), 'femmes (' + (rows.length ? Math.round(100 * fem / rows.length) : 0) + ' %)', ''],
    [oui + ' sur ' + connus.length, 'témoins concernés disent vouloir (re)partir', 'bad'],
  ];
  tiles.forEach(([v, l, cls]) => { const c = document.createElement('div'); c.className = 'card tg-kpi'; const s1 = document.createElement('span'); s1.className = 'kpi-val' + (cls ? ' ' + cls : ''); s1.textContent = v; const s2 = document.createElement('span'); s2.className = 'kpi-lab'; s2.textContent = l; c.append(s1, s2); el.appendChild(c); });
});
dash.draw('tg-nuage', (el) => {
  const all = tgData(el); if (!all) return; el.replaceChildren();
  const rows = window.OBS_tgSel(all);
  const cnt = new Map(); const forme = new Map(); rows.forEach((r) => window.OBS_tgArr(r.mots).forEach((m) => { const k = String(m).toLowerCase(); if (!forme.has(k)) forme.set(k, String(m)); cnt.set(k, (cnt.get(k) || 0) + 1); }));
  const mots = [...cnt].map(([k, v]) => [forme.get(k), v]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).slice(0, 50);
  if (!mots.length) { el.textContent = 'Aucun mot pour cette sélection.'; return; }
  const w = el.clientWidth || 600, h = Math.max(300, Math.min(420, w * 0.55));
  const max = mots[0][1];
  const fs = d3.scaleSqrt().domain([1, Math.max(2, max)]).range([12, w < 520 ? 34 : 50]);
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', h).attr('role', 'img').attr('aria-label', 'Nuage des mots les plus fréquents dans les témoignages');
  const tip = tgTip(el);
  const placed = [];
  const libre = (b) => b.x > 4 && b.y > 4 && b.x + b.width < w - 4 && b.y + b.height < h - 4 && !placed.some((q) => b.x < q.x + q.width + 4 && b.x + b.width + 4 > q.x && b.y < q.y + q.height + 2 && b.y + b.height + 2 > q.y);
  const g = svg.append('g');
  mots.forEach(([mot, n], i) => {
    const t = g.append('text').attr('text-anchor', 'middle').attr('dominant-baseline', 'middle').style('font-size', fs(n) + 'px').style('font-weight', n >= 3 ? 700 : 500).style('fill', i < 5 ? dash.colors[0] : i < 15 ? dash.colors[1] : 'var(--color-fg-muted)').style('cursor', 'default').text(mot);
    let ok = false;
    for (let k = 0; k < 900 && !ok; k++) {
      const a = 0.35 * k, r = 2.2 * a;
      const x = w / 2 + r * Math.cos(a) * 1.6, y = h / 2 + r * Math.sin(a);
      t.attr('x', x).attr('y', y);
      const b = t.node().getBBox();
      if (libre(b)) { placed.push(b); ok = true; }
    }
    if (!ok) { t.remove(); return; }
    t.on('mousemove', (event) => tgShow(el, tip, event, w, [mot, n + (n > 1 ? ' témoignages' : ' témoignage') + ' sur ' + rows.length])).on('mouseleave', () => { tip.hidden = true; });
  });
});
dash.draw('tg-themes', (el) => {
  const all = tgData(el); if (!all) return; el.replaceChildren();
  const rows = window.OBS_tgSel(all); const st = window.OBS_tgStats(rows);
  if (!st.length) { el.textContent = '—'; return; }
  const w = el.clientWidth || 500, lh = 34, top = 4, h = top + st.length * lh + 6;
  const right = 92, left = 4;
  const x = d3.scaleLinear().domain([0, 100]).range([left, w - right]);
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', h).attr('role', 'img').attr('aria-label', 'Part des témoignages qui citent chaque thème');
  const tip = tgTip(el);
  st.forEach((s, i) => {
    const y = top + i * lh;
    const fragile = s.n < window.OBS_tgMinN;
    svg.append('text').attr('x', left).attr('y', y + 11).style('font-size', '11.5px').style('fill', 'var(--color-fg)').text(s.theme);
    svg.append('rect').attr('x', x(0)).attr('y', y + 16).attr('width', x(100) - x(0)).attr('height', 11).attr('rx', 3).style('fill', 'var(--color-panel)');
    svg.append('rect').attr('x', x(0)).attr('y', y + 16).attr('width', Math.max(2, x(s.imp) - x(0))).attr('height', 11).attr('rx', 3).style('fill', dash.colors[0]).style('fill-opacity', fragile ? 0.45 : 1);
    svg.append('text').attr('x', w - right + 6).attr('y', y + 26).style('font-size', '11px').style('font-weight', 600).style('fill', 'var(--color-fg)').text(Math.round(s.imp) + ' % (' + s.n + ')' + (fragile ? ' *' : ''));
    svg.append('rect').attr('x', 0).attr('y', y).attr('width', w).attr('height', lh).style('fill', 'transparent').style('cursor', 'pointer').on('click', () => window.OBS_tgVoir(s.theme)).on('mousemove', (event) => tgShow(el, tip, event, w, [s.theme, s.n + ' témoignages sur ' + rows.length + ' (' + Math.round(s.imp) + ' %)', fragile ? 'Moins de ' + window.OBS_tgMinN + ' témoignages : résultat indicatif' : 'Effectif suffisant pour une tendance', 'Cliquez pour lire ces témoignages'])).on('mouseleave', () => { tip.hidden = true; });
  });
});
dash.draw('tg-cadran', (el) => {
  const all = tgData(el); if (!all) return; el.replaceChildren();
  const rows = window.OBS_tgSel(all); const st = window.OBS_tgStats(rows).filter((s) => s.urg !== null);
  if (!st.length) { el.textContent = '—'; return; }
  const w = el.clientWidth || 640, etroit = w < 560, h = etroit ? 380 : 460;
  const m = { t: 34, r: 16, b: 44, l: 52 };
  const xMax = Math.max(50, Math.ceil((d3.max(st, (s) => s.imp) + 5) / 10) * 10);
  const x = d3.scaleLinear().domain([0, xMax]).range([m.l, w - m.r]);
  const y = d3.scaleLinear().domain([0, 100]).range([h - m.b, m.t]);
  const rS = d3.scaleSqrt().domain([1, d3.max(st, (s) => s.n)]).range([6, etroit ? 18 : 24]);
  const svg = d3.select(el).append('svg').attr('width', w).attr('height', h).attr('role', 'img').attr('aria-label', 'Cadran des thèmes selon leur importance et leur urgence');
  const xs = x(window.OBS_tgSeuilImp), ys = y(window.OBS_tgSeuilUrg);
  const zones = [[xs, m.t, w - m.r - xs, ys - m.t, etroit ? 'Priorités' : 'Priorités immédiates', 'var(--cds-chart-status-critical)', 'end'], [m.l, m.t, xs - m.l, ys - m.t, etroit ? 'Alerte' : 'Signaux d’alerte', dash.colors[1], 'start'], [xs, ys, w - m.r - xs, h - m.b - ys, etroit ? 'De fond' : 'Enjeux de fond', dash.colors[0], 'end'], [m.l, ys, xs - m.l, h - m.b - ys, etroit ? 'Veille' : 'À surveiller', 'var(--cds-chart-muted)', 'start']];
  const gardes = [];
  zones.forEach(([zx, zy, zw, zh, lab, col, anc]) => { svg.append('rect').attr('x', zx).attr('y', zy).attr('width', zw).attr('height', zh).style('fill', col).style('fill-opacity', 0.07); const t = svg.append('text').attr('x', anc === 'end' ? zx + zw - 8 : zx + 8).attr('y', zy + 16).attr('text-anchor', anc).style('font-size', etroit ? '9.5px' : '11px').style('font-weight', 700).style('letter-spacing', '.04em').style('fill', col).text(lab.toUpperCase()); gardes.push(t.node().getBBox()); });
  svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${h - m.b})`).call(d3.axisBottom(x).ticks(5).tickFormat((v) => v + ' %'));
  svg.append('g').attr('class', 'axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat((v) => v + ' %'));
  svg.append('text').attr('x', (m.l + w - m.r) / 2).attr('y', h - 8).attr('text-anchor', 'middle').style('font-size', '11.5px').style('fill', 'var(--color-fg-muted)').text(etroit ? 'Importance (part des témoignages) →' : 'Importance : part des témoignages qui citent le thème →');
  svg.append('text').attr('transform', `translate(13,${(m.t + h - m.b) / 2}) rotate(-90)`).attr('text-anchor', 'middle').style('font-size', '11.5px').style('fill', 'var(--color-fg-muted)').text(etroit ? 'Urgence (veulent repartir) →' : 'Urgence : part des témoins qui veulent (re)partir →');
  const tip = tgTip(el);
  const pts = st.map((s) => ({ ...s, cx: x(s.imp), cy: y(s.urg), r: rS(s.n), quad: window.OBS_tgQuad(s) })); const vus = {}; pts.forEach((p) => { const k = Math.round(p.cx) + ',' + Math.round(p.cy); const d = vus[k] = (vus[k] || 0) + 1; if (d > 1) { p.cx += (d % 2 ? -1 : 1) * Math.ceil((d - 1) / 2) * (p.r + 4); } });
  const col = (q) => (q === 'Priorités immédiates' ? 'var(--cds-chart-status-critical)' : q === 'Signaux d’alerte' ? dash.colors[1] : q === 'Enjeux de fond' ? dash.colors[0] : 'var(--cds-chart-muted)');
  [...pts].sort((a, b) => b.r - a.r).forEach((p) => {
    const fragile = p.n < window.OBS_tgMinN;
    svg.append('circle').attr('cx', p.cx).attr('cy', p.cy).attr('r', p.r).style('fill', fragile ? 'var(--color-bg)' : col(p.quad)).style('fill-opacity', fragile ? 1 : 0.85).style('stroke', col(p.quad)).style('stroke-width', 2).style('stroke-dasharray', fragile ? '3 2' : null).style('cursor', 'pointer')
      .on('click', () => window.OBS_tgVoir(p.theme))
      .on('mousemove', (event) => { const ex = p.list.find((r) => r.citation); tgShow(el, tip, event, w, [p.theme, p.n + ' témoignages (' + Math.round(p.imp) + ' %) · ' + p.oui + ' sur ' + p.base + ' veulent (re)partir (' + Math.round(p.urg) + ' %)', p.quad + (fragile ? ' · résultat indicatif (moins de ' + window.OBS_tgMinN + ' témoignages)' : ''), ex ? window.OBS_tgCit(ex.citation) + ' ' + window.OBS_tgAnon(ex) : '', 'Cliquez pour lire ces témoignages']); })
      .on('mouseleave', () => { tip.hidden = true; });
    gardes.push({ x: p.cx - p.r, y: p.cy - p.r, width: 2 * p.r, height: 2 * p.r });
  });
  const lab = svg.append('g').style('pointer-events', 'none');
  const chev = (b) => b.x < 2 || b.x + b.width > w - 2 || b.y < 2 || b.y + b.height > h - m.b || gardes.some((k) => b.x < k.x + k.width + 1 && b.x + b.width + 1 > k.x && b.y < k.y + k.height && b.y + b.height > k.y);
  [...pts].sort((a, b) => b.n - a.n).forEach((p) => {
    const essais = [[p.r + 5, 4, 'start'], [-p.r - 5, 4, 'end'], [0, -p.r - 6, 'middle'], [0, p.r + 14, 'middle']];
    for (const [dx, dy, anc] of essais) {
      const t = lab.append('text').attr('x', p.cx + dx).attr('y', p.cy + dy).attr('text-anchor', anc).style('font-size', '11px').style('font-weight', 600).style('fill', 'var(--color-fg)').style('paint-order', 'stroke').style('stroke', 'var(--color-bg)').style('stroke-width', 3).text(p.theme + ' (' + p.n + ')');
      const b = t.node().getBBox();
      if (!chev(b)) { gardes.push(b); return; }
      t.remove();
    }
  });
});
window.OBS_noteTg = (rows) => {
  const lc = (t) => String(t).charAt(0).toLowerCase() + String(t).slice(1);
  const st = window.OBS_tgStats(rows); const n = rows.length; const P = (v) => Math.round(v) + ' %';
  const srcs = new Set(rows.map((r) => r.url)).size;
  const ans = rows.map((r) => String(r.date).slice(0, 4)).sort();
  const fem = rows.filter((r) => r.sexe === 'F').length;
  const prof = d3.rollups(rows, (v) => v.length, (r) => r.profil).sort((a, b) => b[1] - a[1]);
  const connus = rows.filter((r) => r.intention_partir !== 'Sans objet');
  const oui = rows.filter((r) => r.intention_partir === 'Oui').length;
  const quad = (q) => st.filter((s) => window.OBS_tgQuad(s) === q);
  const nomL = (l) => l.map((s) => lc(s.theme) + ' (' + s.n + ')').join(', ');
  const qui = window.OBS_tg === 'tous' ? 'témoignages de jeunes, de proches et d’acteurs locaux' : 'témoignages de jeunes (35 ans au plus, ou candidats et rescapés dont l’âge n’est pas indiqué)';
  const p = [];
  p.push('L’analyse porte sur ' + n + ' ' + qui + ', publiés par ' + srcs + ' articles de presse sénégalaise et internationale entre ' + ans[0] + ' et ' + ans[ans.length - 1] + '. On compte ' + fem + ' femmes ; par profil : ' + prof.map(([k, v]) => lc(k) + ' (' + v + ')').join(', ') + '.');
  const t3 = st.slice(0, 3);
  p.push('Trois thèmes dominent le discours : ' + t3.map((s) => lc(s.theme) + ' (' + s.n + ' témoignages, ' + P(s.imp) + ')').join(', ') + '. Le départ est présenté comme une réponse économique et familiale plus que comme une aventure : il s’agit de nourrir ses parents ou ses enfants, faute de revenus réguliers, notamment dans la pêche.');
  if (connus.length) p.push(oui + ' des ' + connus.length + ' témoins concernés (' + P(100 * oui / connus.length) + ') disent vouloir partir ou repartir, y compris après un naufrage ou un rapatriement. Les dangers de la traversée sont bien connus et racontés en détail, mais ils ne dissuadent pas : la mort en mer est mise en balance avec une vie jugée sans issue.');
  const pi = quad('Priorités immédiates'), ef = quad('Enjeux de fond'), sa = quad('Signaux d’alerte');
  p.push('Le cadran classe les thèmes selon leur importance (part des témoignages qui les citent, seuil ' + window.OBS_tgSeuilImp + ' %) et leur urgence (part des témoins concernés qui veulent repartir, seuil ' + window.OBS_tgSeuilUrg + ' %). ' + (pi.length ? 'Priorités immédiates : ' + nomL(pi) + '. ' : 'Aucun thème ne cumule importance et urgence. ') + (ef.length ? 'Enjeux de fond, très cités mais moins liés à un départ imminent : ' + nomL(ef) + '. ' : '') + (sa.length ? 'Signaux d’alerte, moins cités mais associés à une forte intention de départ : ' + nomL(sa) + '.' : ''));
  if (window.OBS_tgPer === 'tout') { const per = [['p1', '2006-2008, première vague'], ['p2', '2020-2024, reprise des départs'], ['p3', '2025-2026, période récente']].map(([k, lib]) => { const [a, b] = window.OBS_tgPeriodes[k]; const r = rows.filter((x) => String(x.date).slice(0, 4) >= a && String(x.date).slice(0, 4) <= b); const s2 = window.OBS_tgStats(r); const c2 = r.filter((x) => x.intention_partir !== 'Sans objet'); const o2 = r.filter((x) => x.intention_partir === 'Oui').length; return { lib, n: r.length, top: s2.slice(0, 2), int: c2.length ? P(100 * o2 / c2.length) : null }; }).filter((x) => x.n); if (per.length > 1) p.push('D’une période à l’autre, le discours change peu sur le fond. ' + per.map((x, i) => (i ? 'en ' : 'En ') + x.lib + ' (' + x.n + ' témoignages), les thèmes les plus cités sont ' + x.top.map((s) => lc(s.theme)).join(' et ') + (x.int ? ', et ' + x.int + ' des témoins concernés veulent partir ou repartir' : '')).join(' ; ') + '. Aucun témoignage n’a été retrouvé pour 2009-2019, années où les départs par pirogue étaient faibles : la comparaison porte donc sur deux vagues de départs séparées par dix ans.'); }
  const PISTES = [['emploi', 'des emplois rapides et locaux dans les zones de départ (travaux à haute intensité de main-d’œuvre, formation suivie d’une insertion)'], ['pêche', 'la protection de la pêche artisanale (contrôle des licences et des accords de pêche, compensation des repos biologiques)'], ['familiale', 'un soutien aux revenus des ménages qui comptent sur un jeune pour vivre (transferts monétaires ciblés)'], ['Désespoir', 'un accompagnement psychosocial et des perspectives visibles à court terme'], ['Défiance', 'une présence de l’État plus proche et plus redevable (guichets jeunesse, suivi public des promesses)'], ['Dangers', 'une information sur les risques portée par des rescapés et des proches de disparus'], ['Pression sociale', 'des modèles de réussite locaux mis en avant, pour contrer l’image de l’émigré qui a réussi'], ['Papiers', 'des voies légales élargies (migration circulaire, visas de travail saisonnier)'], ['passeurs', 'la lutte contre les réseaux de passeurs et la protection des victimes'], ['Retour', 'la réinsertion des rapatriés, sans stigmatisation']];
  const cles = [...pi, ...sa].map((s) => (PISTES.find(([k]) => s.theme.includes(k)) || [])[1]).filter(Boolean);
  if (cles.length) p.push('Pour l’action publique, les témoignages désignent d’abord ' + cles.slice(0, 5).join(' ; ') + '. Ces pistes découlent des thèmes classés en priorités immédiates et en signaux d’alerte ; elles sont à confronter aux mesures déjà annoncées, suivies dans l’onglet Réponses des pouvoirs publics.');
  const fr = st.filter((s) => s.n < window.OBS_tgMinN);
  p.push('Robustesse : ce corpus de ' + n + ' témoignages, tirés de la presse, n’est pas représentatif de la jeunesse sénégalaise ; il éclaire les motivations sans les mesurer. ' + (fr.length ? fr.length + ' thèmes sur ' + st.length + ' reposent sur moins de ' + window.OBS_tgMinN + ' témoignages et sont indicatifs. ' : '') + 'Pour fonder des propositions solides, il faudrait compléter par une enquête par questionnaire et des entretiens structurés dans les zones de départ.');
  const pts = [n + ' témoignages analysés, ' + srcs + ' sources', 'Thème le plus cité : ' + (st[0] ? lc(st[0].theme) + ' (' + P(st[0].imp) + ')' : '—'), oui + ' témoins sur ' + connus.length + ' veulent (re)partir'];
  if (pi.length) pts.push('Priorités immédiates : ' + pi.map((s) => lc(s.theme)).join(', '));
  return { id: 'NOTE-TG', date: rows.map((r) => r.date).sort().pop(), titre: 'Ce que disent les jeunes : partir pour faire vivre les siens, malgré la mort en mer', paragraphes: p, points_cles: pts, a_suivre: ['Compléter le corpus par une enquête dans les zones de départ (Bargny, Kayar, Mbour, Saint-Louis)', 'Recueillir davantage de témoignages de jeunes femmes et de mineurs', 'Suivre l’évolution des thèmes après les annonces du programme jeunesse'] };
};
dash.draw('note-tg', (el) => { const all = tgData(el); if (!all) return; const rows = window.OBS_tgSel(all); if (!rows.length) { el.textContent = 'Aucun témoignage pour cette sélection.'; return; } window.OBS_synth(el, window.OBS_noteTg(rows)); });
dash.draw('an-tg', (el) => {
  const all = tgData(el); if (!all) return; const rows = window.OBS_tgSel(all); const st = window.OBS_tgStats(rows);
  const reg = d3.rollups(rows.filter((r) => r.region && r.region !== 'Plusieurs'), (v) => v.length, (r) => r.region).sort((a, b) => b[1] - a[1]);
  const fort = st.filter((s) => s.n >= window.OBS_tgMinN).length;
  const it = [rows.length + ' témoignages, ' + st.length + ' thèmes codés ; chaque témoignage peut en citer plusieurs (' + (d3.mean(rows, (r) => window.OBS_tgArr(r.themes).length) || 0).toFixed(1).replace('.', ',') + ' en moyenne).', 'Origine géographique : ' + reg.map(([k, v]) => k + ' (' + v + ')').join(', ') + '.', fort + ' thèmes reposent sur au moins ' + window.OBS_tgMinN + ' témoignages ; les autres sont signalés par un astérisque ou un cercle en pointillé et restent indicatifs.', 'Les citations entre guillemets sont courtes et renvoient à l’article d’origine ; les propos en anglais sont traduits.'];
  window.OBS_an(el, it);
});
dash.draw('tbody-tg', (tb) => {
  const d = dash.data('temoignages'); tb.replaceChildren(); if (d.status !== 'ok') return;
  const rows = window.OBS_tgSel(d.data).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const cell = (tr, txt) => { const td = document.createElement('td'); td.textContent = txt ?? ''; tr.appendChild(td); return td; };
  rows.forEach((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = r.id;
    cell(tr, r.date_approx ? String(r.date).slice(0, 4) : window.OBS_date(r.date));
    cell(tr, window.OBS_tgAnon(r));
    cell(tr, r.profil); cell(tr, r.lieu);
    const tt = cell(tr, ''); window.OBS_tgArr(r.themes).forEach((t) => { const s = document.createElement('span'); s.className = 'tag'; s.style.margin = '0 4px 4px 0'; s.textContent = t; tt.appendChild(s); });
    cell(tr, r.intention_partir);
    const tdr = cell(tr, r.resume); if (r.citation) { const q = document.createElement('div'); q.className = 'tg-cit'; q.textContent = window.OBS_tgCit(r.citation); tdr.appendChild(q); }
    const tds = document.createElement('td'); window.OBS_link(tds, r.url, r.source); tr.appendChild(tds);
    tb.appendChild(tr);
  });
});
dash.draw('f-tgt', (sel) => {
  const d = dash.data('temoignages'); const st = d.status === 'ok' ? window.OBS_tgStats(window.OBS_tgSel(d.data)) : [];
  sel.replaceChildren(new Option('Tous les thèmes', ''), ...st.map((x) => new Option(x.theme + ' (' + x.n + ')', x.theme)));
  if (window.OBS_tgTheme && !st.some((x) => x.theme === window.OBS_tgTheme)) window.OBS_tgTheme = '';
  sel.value = window.OBS_tgTheme;
  sel.onchange = () => { window.OBS_tgTheme = sel.value; window.OBS_tgI = 0; dash.draw('tg-lecteur'); };
});
dash.draw('tg-lecteur', (el) => {
  const all = tgData(el); if (!all) return; el.replaceChildren();
  const rows = window.OBS_tgSel(all).filter((r) => !window.OBS_tgTheme || window.OBS_tgArr(r.themes).includes(window.OBS_tgTheme)).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!rows.length) { const p = document.createElement('p'); p.className = 'sub'; p.textContent = 'Aucun témoignage pour cette sélection.'; el.appendChild(p); return; }
  const n = rows.length; const i = ((window.OBS_tgI % n) + n) % n; const r = rows[i];
  const box = document.createElement('div'); box.className = 'tg-anim';
  const meta = document.createElement('div'); meta.className = 'tg-meta';
  const qui = document.createElement('b'); qui.textContent = window.OBS_tgAnon(r); meta.appendChild(qui);
  const dt = document.createElement('span'); dt.textContent = r.date_approx ? String(r.date).slice(0, 4) : window.OBS_dateLong(r.date); meta.appendChild(dt);
  const it = document.createElement('span'); it.className = 'tag' + (r.intention_partir === 'Oui' ? ' tg-oui' : ''); it.textContent = r.intention_partir === 'Oui' ? 'Veut (re)partir' : r.intention_partir === 'Non' ? 'Ne veut pas repartir' : r.intention_partir === 'Sans objet' ? r.profil : 'Intention non précisée'; meta.appendChild(it);
  const cpt = document.createElement('span'); cpt.className = 'tg-cpt'; cpt.textContent = (i + 1) + ' / ' + n; meta.appendChild(cpt);
  box.appendChild(meta);
  if (r.citation) { const q = document.createElement('p'); q.className = 'tg-grande'; q.textContent = window.OBS_tgCit(r.citation); box.appendChild(q); }
  const res = document.createElement('p'); res.className = 'tg-texte'; res.textContent = r.resume; box.appendChild(res);
  const th = document.createElement('div'); window.OBS_tgArr(r.themes).forEach((t) => { const s = document.createElement('span'); s.className = 'tag'; s.style.margin = '0 4px 4px 0'; s.textContent = t; th.appendChild(s); }); box.appendChild(th);
  const src = document.createElement('div'); src.className = 'sub'; src.style.marginTop = '6px'; src.append('Source : '); const sp = document.createElement('span'); window.OBS_link(sp, r.url, r.source); src.appendChild(sp); box.appendChild(src);
  el.appendChild(box);
});
