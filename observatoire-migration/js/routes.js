window.OBS_rstat = window.OBS_rstat || '';
window.OBS_trace = (t) => { if (Array.isArray(t)) return t; if (typeof t === 'string') { try { return JSON.parse(t); } catch (e) { return []; } } return []; };
window.OBS_rcol = (s) => (s === 'Active' ? 'var(--cds-chart-status-critical)' : 'var(--color-fg-muted)');
window.OBS_hlRoute = (id) => { document.querySelectorAll('.obs .routes-svg').forEach((s) => { s.classList.toggle('has-hl', !!id); s.querySelectorAll('.route-g').forEach((g) => g.classList.toggle('hl', g.dataset.id === id)); }); };
document.querySelectorAll('#f-route-statut').forEach((sel) => { sel.value = window.OBS_rstat; sel.addEventListener('change', () => { window.OBS_rstat = sel.value; dash.draw('carte-routes'); dash.draw('tbody-routes'); }); });
dash.draw('carte-routes', (el) => {
  const fd = dash.data('fond_routes'), rt = dash.data('routes');
  if (fd.status === 'error' || rt.status === 'error') { el.replaceChildren(); const p = document.createElement('p'); p.className = 'err'; p.textContent = 'La carte des routes n’a pas pu être chargée.'; el.appendChild(p); return; }
  if (fd.status !== 'ok' || rt.status !== 'ok' || !fd.data || !fd.data.features) { el.textContent = '—'; return; }
  el.replaceChildren();
  const w = el.clientWidth || 700, h = Math.max(340, Math.min(620, w * 0.8));
  const feats = fd.data.features; const pays = feats.filter((f) => f.properties.kind === 'pays'); const lieux = feats.filter((f) => f.properties.kind === 'lieu');
  const proj = d3.geoMercator().fitExtent([[6, 6], [w - 6, h - 6]], { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: [[-26, 8], [20, 41]] } });
  const path = d3.geoPath(proj);
  const svg = d3.select(el).append('svg').attr('class', 'routes-svg').attr('width', w).attr('height', h).attr('role', 'img').attr('aria-label', 'Carte des routes de la migration irrégulière au départ du Sénégal');
  svg.append('rect').attr('width', w).attr('height', h).attr('rx', 6).style('fill', 'var(--color-bg)');
  svg.append('rect').attr('width', w).attr('height', h).attr('rx', 6).style('fill', dash.colors[0]).style('fill-opacity', 0.08);
  const defs = svg.append('defs');
  [['active', 'var(--cds-chart-status-critical)'], ['autre', 'var(--color-fg-muted)']].forEach(([k, c]) => { defs.append('marker').attr('id', 'obs-fl-' + k).attr('viewBox', '0 0 10 10').attr('refX', 8).attr('refY', 5).attr('markerWidth', 6).attr('markerHeight', 6).attr('orient', 'auto-start-reverse').append('path').attr('d', 'M0,0 L10,5 L0,10 z').style('fill', c); });
  svg.append('g').selectAll('path').data(pays).join('path').attr('d', path).style('fill', 'var(--color-panel)').style('stroke', 'none');
  svg.append('g').selectAll('path').data(pays).join('path').attr('d', path).style('fill', (f) => (f.properties.senegal ? dash.colors[0] : 'var(--cds-chart-muted)')).style('fill-opacity', (f) => (f.properties.senegal ? 0.75 : 0.55)).style('stroke', 'var(--color-bg)').style('stroke-width', 1.2);
  const zone = (txt, lon, lat, size) => { const [x, y] = proj([lon, lat]); svg.append('text').attr('x', x).attr('y', y).attr('text-anchor', 'middle').style('font-size', size + 'px').style('letter-spacing', '.12em').style('fill', 'var(--color-fg-muted)').style('opacity', 0.7).style('pointer-events', 'none').text(txt); };
  if (w >= 420) { zone('OCÉAN ATLANTIQUE', -18.5, 33, 10); zone('SAHARA', 3, 22, 11); zone('MÉDITERRANÉE', 6, 38.2, 10); }
  const line = d3.line().curve(d3.curveCatmullRom.alpha(0.5)).x((p) => proj(p)[0]).y((p) => proj(p)[1]);
  const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; el.appendChild(tip);
  const rows = rt.data.map((r) => ({ ...r, pts: window.OBS_trace(r.trace) })).filter((r) => r.pts.length > 1);
  const gR = svg.append('g');
  rows.forEach((r) => {
    const on = !window.OBS_rstat || r.statut === window.OBS_rstat; const col = window.OBS_rcol(r.statut); const act = r.statut === 'Active';
    const g = gR.append('g').attr('class', 'route-g').attr('data-id', r.id).style('opacity', on ? 1 : 0.12);
    const d = line(r.pts);
    g.append('path').attr('d', d).style('fill', 'none').style('stroke', col).style('stroke-width', act ? 3 : 2).style('stroke-linecap', 'round').style('stroke-dasharray', r.mode === 'Air' ? '2 5' : (r.statut === 'Quasi fermée' ? '6 5' : null)).attr('marker-end', 'url(#obs-fl-' + (act ? 'active' : 'autre') + ')');
    if (act && on) { g.append('path').attr('class', 'route-flow').attr('d', d).style('fill', 'none').style('stroke', 'var(--color-bg)').style('stroke-width', 1.4).style('stroke-dasharray', '4 20').style('opacity', 0.85).style('pointer-events', 'none'); }
    const ancres = { R1: [-18.6, 25.5], R2: [-20.2, 19.0], R3: [-17.5, 23.2], R4: [-16.0, 20.5], R5: [4.0, 16.6], R6: [-1.4, 23.5], R7: [-21.5, 16.0] };
    const mid = ancres[r.id] || r.pts[Math.floor((r.pts.length - 1) / 2)]; const [mx, my] = proj(mid);
    g.append('circle').attr('cx', mx).attr('cy', my).attr('r', 8).style('fill', 'var(--color-bg)').style('stroke', col).style('stroke-width', 1.5);
    g.append('text').attr('x', mx).attr('y', my + 3.5).attr('text-anchor', 'middle').style('font-size', '10px').style('font-weight', 600).style('fill', 'var(--color-fg)').style('pointer-events', 'none').text(String(r.id).replace('R', ''));
    g.append('path').attr('d', d).style('fill', 'none').style('stroke', 'transparent').style('stroke-width', 16).style('cursor', 'pointer').on('mousemove', (event) => { tip.replaceChildren(); const b = document.createElement('b'); b.textContent = String(r.id).replace('R', '') + '. ' + r.route; tip.appendChild(b); [['Mode', r.mode], ['Période', r.periode], ['Risque', r.risque], ['Statut', r.statut]].forEach(([k, v]) => { if (!v) return; const dv = document.createElement('div'); dv.textContent = k + ' : ' + v; tip.appendChild(dv); }); if (r.description) { const n = document.createElement('div'); n.className = 'muted'; n.textContent = r.description; tip.appendChild(n); } tip.hidden = false; const [px, py] = d3.pointer(event, el); tip.style.left = Math.min(px + 12, w - 240) + 'px'; tip.style.top = Math.max(0, py - 10) + 'px'; window.OBS_hlRoute(r.id); }).on('mouseleave', () => { tip.hidden = true; window.OBS_hlRoute(null); });
  });
  const r7 = rows.find((r) => r.mode === 'Air');
  if (r7 && w >= 600) { const [ex, ey] = proj(r7.pts[r7.pts.length - 1]); svg.append('text').attr('x', ex + 4).attr('y', ey - 12).style('font-size', '10px').style('fill', 'var(--color-fg-muted)').style('pointer-events', 'none').text('vers le Nicaragua'); }
  const gL = svg.append('g').style('pointer-events', 'none');
  const ordre = { depart: 0, arrivee: 1, transit: 2 }; const gauches = ['Dakar', 'Nouadhibou', 'El Hierro']; const gardes = [];
  svg.selectAll('text').each(function () { const b = this.getBBox(); if (b.width) gardes.push(b); });
  const chevauche = (b) => b.x < 2 || b.x + b.width > w - 2 || b.y < 2 || b.y + b.height > h - 2 || gardes.some((k) => b.x < k.x + k.width + 2 && b.x + b.width + 2 > k.x && b.y < k.y + k.height && b.y + b.height > k.y);
  [...lieux].sort((a, b) => ordre[a.properties.role] - ordre[b.properties.role]).forEach((f) => { const [x, y] = proj(f.geometry.coordinates); const dep = f.properties.role === 'depart'; gL.append('circle').attr('cx', x).attr('cy', y).attr('r', dep ? 4 : 3.5).style('fill', dep ? 'var(--color-fg)' : 'var(--color-panel)').style('stroke', 'var(--color-fg)').style('stroke-width', 1.5); const gauche = gauches.includes(f.properties.nom); const t = gL.append('text').attr('x', gauche ? x - 7 : x + 7).attr('y', y + 3.5).attr('text-anchor', gauche ? 'end' : 'start').style('font-size', w < 520 ? '9.5px' : '10.5px').style('fill', 'var(--color-fg)').style('paint-order', 'stroke').style('stroke', 'var(--color-bg)').style('stroke-width', 3).style('stroke-linejoin', 'round').text(f.properties.nom); const b = t.node().getBBox(); if (chevauche(b)) { t.remove(); } else { gardes.push(b); } });
  const noms = [['SÉNÉGAL', -14.6, 14.3], ['MAURITANIE', -10.5, 20.2], ['MALI', -3.0, 17.0], ['MAROC', -6.5, 32.2], ['ALGÉRIE', 3.0, 28.5], ['LIBYE', 16.5, 27.5], ['NIGER', 10.5, 15.0], ['GUINÉE', -11.0, 10.6], ['ESPAGNE', -3.8, 40.0], ['ITALIE', 15.5, 40.6]];
  noms.forEach(([n, lon, lat]) => { const [x, y] = proj([lon, lat]); const t = gL.append('text').attr('x', x).attr('y', y).attr('text-anchor', 'middle').style('font-size', w < 520 ? '8.5px' : '9.5px').style('font-weight', 600).style('letter-spacing', '.08em').style('fill', 'var(--color-fg)').style('opacity', 0.75).text(n); const b = t.node().getBBox(); if (chevauche(b)) { t.remove(); } else { gardes.push(b); } });
});
