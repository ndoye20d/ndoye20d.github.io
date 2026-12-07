// Petit moteur autonome qui remplace l'environnement du tableau de bord Claude :
// charge les fichiers JSON du dossier data/, calcule les valeurs dérivées et dessine les éléments marqués data-draw.
(function () {
  const SETS = ['evenements', 'indicateurs', 'mesures', 'regions', 'routes', 'sources', 'fond_carte', 'fond_routes', 'actualites', 'syntheses_jour', 'synthese_globale', 'temoignages', 'syntheses_semaine'];
  const store = {};
  const calcs = {};
  const draws = {};
  let pret = false;
  SETS.forEach((id) => { store[id] = { status: 'loading' }; });

  const run = (name) => {
    const fn = draws[name];
    if (!fn) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => {
      try { fn(el); } catch (e) { console.error('Dessin ' + name, e); }
    });
  };
  const runAll = () => Object.keys(draws).forEach(run);

  window.dash = {
    colors: ['#1f6f9f', '#d9822b', '#3a9d6e', '#8e5ea2', '#b59a00'],
    data: (id) => {
      if (calcs[id]) {
        const c = calcs[id];
        const ins = c.inputs.map((i) => store[i]);
        if (ins.some((d) => d.status === 'error')) return { status: 'error' };
        if (ins.some((d) => d.status !== 'ok')) return { status: 'loading' };
        try { return { status: 'ok', data: c.fn(...ins.map((d) => d.data)) }; } catch (e) { console.error(e); return { status: 'error' }; }
      }
      return store[id] || { status: 'error' };
    },
    calc: (id, def) => { calcs[id] = def; },
    draw: (name, fn) => {
      if (fn) { draws[name] = fn; if (pret) run(name); } else run(name);
    },
    setLink: (id) => { try { history.replaceState(null, '', '#' + id); } catch (e) { /* rien */ } },
  };

  // Téléchargements : enregistre le fichier dans le navigateur
  window.claude = {
    use: async (what) => {
      if (what !== 'downloads') return null;
      return {
        save: async ({ filename, data }) => {
          const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        },
      };
    },
  };

  const charger = Promise.all(SETS.map((id) =>
    fetch('data/' + id + '.json', { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => { store[id] = { status: 'ok', data: d }; })
      .catch(() => { store[id] = { status: 'error' }; })));

  window.addEventListener('load', () => {
    runAll();
    charger.then(() => { pret = true; runAll(); });
  });

  // Redessine quand la largeur change ou qu'un onglet devient visible
  let t = null;
  const plusTard = () => { clearTimeout(t); t = setTimeout(() => { if (pret) runAll(); }, 120); };
  window.addEventListener('resize', plusTard);
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('.tab-btn, .tab-menu-item, .btn-lien')) setTimeout(() => { if (pret) runAll(); }, 30);
  });
})();
