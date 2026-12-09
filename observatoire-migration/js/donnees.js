// Onglet « Données » : base ouverte, téléchargements, aperçu, dictionnaire, citation et journal des versions.
(function () {
  const B = 'data/base/';
  const URL_BASE = 'https://ndoye20d.github.io/observatoire-migration/data/base/';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const nf = (n) => Number(n).toLocaleString('fr-FR');
  const dateFr = (d) => { try { return new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
  const get = (f) => fetch(B + f, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
  const cache = {};
  const table = (id) => (cache[id] ? Promise.resolve(cache[id]) : get(id + '.json').then((d) => (cache[id] = d)));

  const kpi = (val, lab) => { const k = el('div', 'don-kpi'); k.appendChild(el('span', 'kpi-val', val)); k.appendChild(el('span', 'kpi-lab', lab)); return k; };

  const apercu = () => {
    const id = $('don-sel').value; const q = $('don-q').value.trim().toLowerCase();
    table(id).then((rows) => {
      const cols = rows.length ? Object.keys(rows[0]) : [];
      const f = q ? rows.filter((r) => cols.some((c) => String(r[c] == null ? '' : r[c]).toLowerCase().includes(q))) : rows;
      const t = $('don-table'); t.replaceChildren();
      const th = el('thead'); const tr = el('tr'); cols.forEach((c) => tr.appendChild(el('th', null, c))); th.appendChild(tr); t.appendChild(th);
      const tb = el('tbody');
      f.slice(0, 100).forEach((r) => {
        const ligne = el('tr');
        cols.forEach((c) => {
          const v = r[c] == null ? '' : String(r[c]); const td = el('td');
          if (c === 'url' && /^https?:/.test(v)) { const a = el('a', null, 'lien'); a.href = v; a.target = '_blank'; a.rel = 'noopener'; td.appendChild(a); } else { td.textContent = v; td.title = v; }
          if (typeof r[c] === 'number') td.className = 'num';
          ligne.appendChild(td);
        });
        tb.appendChild(ligne);
      });
      t.appendChild(tb);
      $('don-n').textContent = nf(f.length) + ' ligne' + (f.length > 1 ? 's' : '') + (q ? ' trouvée' + (f.length > 1 ? 's' : '') : '');
      $('don-plus').textContent = f.length > 100 ? 'Seules les 100 premières lignes sont affichées : téléchargez la table pour l’ensemble.' : '';
    }).catch(() => { $('don-n').textContent = 'Table indisponible.'; });
  };

  Promise.all([get('metadonnees.json'), get('dictionnaire.json'), get('journal.json')]).then(([meta, dico, journal]) => {
    const tot = meta.tables.reduce((s, t) => s + t.lignes, 0);
    const vars = meta.tables.reduce((s, t) => s + t.variables, 0);
    const bd = $('don-meta'); bd.replaceChildren();
    bd.appendChild(kpi(dateFr(meta.version), 'Version en ligne'));
    bd.appendChild(kpi(String(meta.tables.length), 'Tables'));
    bd.appendChild(kpi(nf(tot), 'Lignes au total'));
    bd.appendChild(kpi(String(vars), 'Variables documentées'));
    bd.appendChild(kpi(meta.licence, 'Licence ouverte'));

    const g = $('don-tables'); g.replaceChildren();
    const sel = $('don-sel'); const dsel = $('don-dsel'); sel.replaceChildren(); dsel.replaceChildren();
    meta.tables.forEach((t) => {
      const c = el('div', 'don-table');
      c.appendChild(el('h4', null, t.nom));
      c.appendChild(el('p', 'don-chiffres', nf(t.lignes) + ' lignes · ' + t.variables + ' variables' + (t.couverture ? ' · ' + t.couverture : '')));
      c.appendChild(el('p', null, t.description));
      const l = el('div', 'don-liens');
      [['CSV', 'csv/' + t.id + '.csv'], ['JSON', t.id + '.json']].forEach(([lab, f]) => { const a = el('a', null, '⬇ ' + lab); a.href = B + f; a.setAttribute('download', ''); l.appendChild(a); });
      const v = el('a', null, 'Aperçu'); v.href = '#donnees'; v.addEventListener('click', (e) => { e.preventDefault(); sel.value = t.id; $('don-q').value = ''; apercu(); sel.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); l.appendChild(v);
      c.appendChild(l); g.appendChild(c);
      const o = el('option', null, t.nom); o.value = t.id; sel.appendChild(o);
      const o2 = el('option', null, t.nom); o2.value = t.id; dsel.appendChild(o2);
    });
    sel.addEventListener('change', apercu);
    let tm; $('don-q').addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(apercu, 200); });
    apercu();

    const dicoAff = () => {
      const t = $('don-dico'); t.replaceChildren();
      const th = el('thead'); const tr = el('tr'); ['Variable', 'Type', 'Description'].forEach((x) => tr.appendChild(el('th', null, x))); th.appendChild(tr); t.appendChild(th);
      const tb = el('tbody');
      dico.filter((d) => d.table === dsel.value).forEach((d) => { const r = el('tr'); r.appendChild(el('td', null, d.variable)); r.appendChild(el('td', null, d.type)); r.appendChild(el('td', null, d.description)); tb.appendChild(r); });
      t.appendChild(tb);
    };
    dsel.addEventListener('change', dicoAff); dicoAff();

    $('don-cit').textContent = meta.citation;
    $('don-copier').addEventListener('click', () => {
      const ok = () => { $('don-copier').textContent = 'Citation copiée ✓'; setTimeout(() => { $('don-copier').textContent = 'Copier la citation'; }, 2000); };
      try { navigator.clipboard.writeText(meta.citation).then(ok, () => {}); } catch (e) { /* rien */ }
    });
    $('don-code').textContent = [
      '# Python (pandas)',
      'import pandas as pd',
      "ev = pd.read_csv('" + URL_BASE + "csv/evenements.csv', sep=';')",
      '',
      '# R',
      'ev <- read.csv2("' + URL_BASE + 'csv/evenements.csv", encoding = "UTF-8")',
      '',
      '# Stata',
      'import delimited "' + URL_BASE + 'csv/evenements.csv", delimiter(";") encoding(utf8) clear',
    ].join('\n');

    const j = $('don-journal'); j.replaceChildren();
    journal.slice(0, 12).forEach((v) => { const li = el('li'); li.appendChild(el('b', null, dateFr(v.version) + ' : ')); li.appendChild(document.createTextNode(v.note)); j.appendChild(li); });
  }).catch(() => { $('don-meta').textContent = 'La base n’a pas pu être chargée. Réessayez plus tard.'; });
})();
