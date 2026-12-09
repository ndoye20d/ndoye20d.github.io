// Mesure d'audience anonyme (GoatCounter, sans cookie) : onglets consultés et téléchargements.
(function () {
  const compte = (path, title) => {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path, title: title || path, event: true }); } catch (e) { /* rien */ }
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest ? e.target.closest('a, button') : null;
    if (!t) return;
    if (t.classList.contains('tab-btn') && t.dataset.cible) compte('onglet/' + t.dataset.cible, 'Onglet : ' + t.textContent.trim());
    else if (t.classList.contains('tab-menu-item') && t.dataset.table) compte('tableau/' + t.dataset.table, 'Tableau : ' + t.textContent.trim());
    else if (t.tagName === 'A' && t.hasAttribute('download')) { const f = (t.getAttribute('href') || '').split('/').pop(); compte('telechargement/' + f, 'Téléchargement : ' + f); }
    else if (t.classList.contains('btn-dl') && t.dataset.quoi) compte('note/' + t.dataset.quoi + '/' + (t.dataset.fmt || ''), 'Note téléchargée : ' + t.dataset.quoi);
    else if (t.id === 'don-copier') compte('citation-copiee', 'Citation copiée');
  }, true);
})();
