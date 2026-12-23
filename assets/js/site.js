/* MK — moteur de la page : vidéo d'accueil et chiffres, mode jour / nuit, vérification d'âge, catalogue lu dans
   data/catalogue.json (cartes, filtres Modèle / nicotine / taffs / stock, prix barrés), panier et commande par WhatsApp,
   questions. Repères « SECTION nom : début / fin » identiques dans index.html et site.css. */
(() => {
  // ===== SECTION commun : début =====
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const sstep = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const outCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const fcfa = (n) => n.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, '\u00a0') + '\u00a0F';
  const WHATSAPP = '2250565115537';   // numéro du propriétaire (format international, sans +)
  const stock = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } } };
  let resoudreCatalogue; const catalogueCharge = new Promise((r) => { resoudreCatalogue = r; });   // les chiffres de l'accueil attendent le catalogue
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  }
  const allerA = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }));
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); if (id.length < 2 || a.closest('#chap')) return;
    const el = $(id); if (!el) return; e.preventDefault(); allerA(el.getBoundingClientRect().top + scrollY - 10);
  }));
  // ===== SECTION commun : fin =====

  // ===== SECTION age : début =====
  // vente interdite aux mineurs : on confirme l'âge avant tout ; le choix est gardé sur l'appareil
  const age = $('#age');
  let ageOk = stock.get('mk_age') === '1';
  if (ageOk) age.hidden = true; else document.documentElement.style.overflow = 'hidden';
  $('#ageOui').addEventListener('click', () => { ageOk = true; stock.set('mk_age', '1'); age.hidden = true; document.documentElement.style.overflow = ''; lancerAccueil(); });
  $('#ageNon').addEventListener('click', () => { $('#ageTxt').textContent = 'Ce site est réservé aux personnes majeures. Merci de ta visite.'; $('#ageChoix').hidden = true; });
  // ===== SECTION age : fin =====

  // ===== SECTION accueil : début =====
  // Accueil vidéo : la vidéo tourne en boucle, muette, derrière les textes. Au chargement (après la vérification d'âge),
  // la vidéo se dézoome légèrement, les textes et les chiffres arrivent l'un après l'autre. Mouvement réduit : image fixe,
  // aucune vidéo. La vidéo se met en pause hors de l'écran (batterie, données mobiles) et a un bouton pause.
  const gnav = $('#gnav'), accueil = $('#accueil'), vid = $('#heroVid'), pauseBt = $('#heroPause');
  const entrees = $$('#accueil [data-in]');
  let pauseVoulue = false, visible = true;
  function jouer() { if (reduce || pauseVoulue || !visible) return; const p = vid.play(); if (p && p.catch) p.catch(() => {}); }
  if (reduce) { vid.removeAttribute('preload'); vid.querySelector('source')?.remove(); vid.load(); vid.classList.add('pret'); pauseBt.hidden = true; }
  else {
    vid.addEventListener('playing', () => vid.classList.add('pret'), { once: true });
    vid.addEventListener('loadeddata', () => vid.classList.add('pret'), { once: true });
    jouer();
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) jouer(); else vid.pause(); }).observe(accueil);
    document.addEventListener('visibilitychange', () => { if (document.hidden) vid.pause(); else jouer(); });
  }
  pauseBt.addEventListener('click', () => {
    pauseVoulue = !pauseVoulue; pauseBt.setAttribute('aria-pressed', pauseVoulue);
    pauseBt.setAttribute('aria-label', pauseVoulue ? 'Relancer la vidéo' : 'Mettre la vidéo en pause');
    if (pauseVoulue) vid.pause(); else jouer();
  });
  function compter() { catalogueCharge.then(compterMaintenant); }
  function compterMaintenant() {
    $$('#chiffres .n').forEach((el, k) => {
      if (el.dataset.txt || reduce || !window.gsap) { el.textContent = el.dataset.txt || (+el.dataset.n).toLocaleString('fr-FR'); return; }
      const o = { v: 0 }; gsap.to(o, { v: +el.dataset.n, duration: 2, delay: 1.1 + k * 0.1, ease: 'power4.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('fr-FR'); } });
    });
  }
  let lance = false;
  function lancerAccueil() {
    if (lance) return; lance = true;
    gnav.classList.add('on'); jouer();
    if (reduce || !window.gsap) { entrees.forEach((e) => { e.style.opacity = 1; }); compter(); return; }
    gsap.fromTo(vid, { '--hs': 1.08 }, { '--hs': 1, duration: 2.4, ease: 'expo.out' });
    entrees.forEach((e, n) => gsap.fromTo(e, { opacity: 0, y: 22, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', delay: 0.25 + n * 0.09 }));
    compter();
  }
  if (ageOk) lancerAccueil();
  // au défilement : la vidéo glisse un peu moins vite que la page (profondeur) ; l'en-tête se cache en descendant
  let yPrec = 0, dirBas = true;
  function profondeur() {
    const y = scrollY, h = accueil.offsetHeight;
    if (!reduce && y < h) vid.style.setProperty('--py', (y * 0.3).toFixed(1) + 'px');
    dirBas = y > yPrec + 1 ? true : y < yPrec - 1 ? false : dirBas; yPrec = y;
    gnav.classList.toggle('cache', y > h * 0.9 && dirBas);
  }
  addEventListener('scroll', () => requestAnimationFrame(profondeur), { passive: true });

  // bouton mode jour / mode nuit : tout le site change d'éclairage (le voile de la vidéo aussi) ; choix gardé sur l'appareil
  const modeBt = $('#modeBt'), meta = $('meta[name="theme-color"]');
  const modeCourant = () => (document.documentElement.dataset.mode === 'jour' ? 'jour' : 'nuit');
  const majMode = () => { const jour = modeCourant() === 'jour'; modeBt.setAttribute('aria-pressed', jour); modeBt.setAttribute('aria-label', jour ? 'Passer en mode nuit' : 'Passer en mode jour'); if (meta) meta.content = jour ? '#f5f5f7' : '#000000'; };
  majMode();
  modeBt.addEventListener('click', () => {
    const root = document.documentElement, jour = modeCourant() !== 'jour';
    root.classList.add('mode-transition');
    if (jour) root.dataset.mode = 'jour'; else delete root.dataset.mode;
    stock.set('mk_mode', jour ? 'jour' : 'nuit'); majMode();
    setTimeout(() => root.classList.remove('mode-transition'), 600);
  });
  // ===== SECTION accueil : fin =====

  // ===== SECTION catalogue : début =====
  // Les produits viennent de data/catalogue.json, modifiable par le client depuis la page admin (Pages CMS).
  // La page fabrique ici les cartes et les filtres « Marque » et « Nicotine », puis lance le reste (filtres, panier, commande).
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tranche = (k) => (k == null ? 'na' : k < 10 ? 'lt10' : k <= 20 ? '10-20' : k <= 40 ? '20-40' : '40p');
  const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const kTxt = (k) => (k >= 10 ? Math.round(k) : String(Math.round(k * 10) / 10).replace('.', ','));
  const pctNic = (n) => parseFloat(String(n).replace(',', '.')) || 0;
  function carte(p, id) {
    const prix = +p.prix || 0, ancien = +p.ancien_prix || 0, dispo = p.en_stock !== false;
    const nic = Array.isArray(p.nicotine) ? p.nicotine.filter(Boolean) : (p.nicotine ? [p.nicotine] : []);
    const k = +p.bouffees > 0 ? +p.bouffees / 1000 : null;
    const saveur = (p.saveur || '').trim(), infos = (p.infos || '').trim();
    const nom = `${p.marque} ${p.modele}` + (saveur && !/préciser/i.test(saveur) ? ` ${saveur}` : '');
    const photo = (p.photo || '').trim(), src = /^https?:/.test(photo) ? photo : photo.replace(/^\/+/, '');
    const vis = src ? `<div class="im"><img src="${esc(src)}" alt="${esc(nom)}" loading="lazy">`
      : `<div class="im ty" role="img" aria-label="${esc(nom)} : photo à venir"><div><b>${k ? kTxt(k) + 'K' : '?'}</b><span>${esc(p.marque)}</span></div>`;
    const promo = dispo && ancien > prix;
    const badge = !dispo ? '<i class="out">Rupture de stock</i>' : promo ? `<i class="rem">−${Math.round((ancien - prix) / ancien * 100)}\u00a0%</i>` : '';
    const nicTxt = nic.length ? 'Nicotine ' + nic.map((x) => esc(x).replace(' ', '\u00a0')).join(' / ') : 'Nicotine à vérifier';
    const info = [k && !/bouff/i.test(infos) ? `${(+p.bouffees).toLocaleString('fr-FR')} bouffées` : '', infos].filter(Boolean).join(' · ');
    const prixHtml = `<strong>${fcfa(prix)}</strong>` + (!dispo ? '<span class="ind">Indisponible</span>' : promo ? `<s aria-label="Ancien prix">${fcfa(ancien)}</s>` : '');
    const bouton = dispo ? `<button class="bouton ajout" type="button" data-id="${id}" aria-pressed="false">Ajouter</button>`
      : `<button class="bouton ajout off" type="button" data-nom="${esc(nom)}">Me prévenir du retour</button>`;
    return `<article class="p${dispo ? '' : ' rupt'}" data-id="${id}" data-nom="${esc(nom)}" data-prix="${prix}" data-marque="${esc(p.marque)}" data-modele="${esc(p.marque + ' ' + p.modele)}" data-nic="${esc(nic.join('|'))}" data-taf="${tranche(k)}">
  ${vis}${badge}</div>
  <div class="tx"><p class="mq">${esc(p.marque)}${p.infos_verifiees ? '' : '<em>infos à vérifier</em>'}</p><h3>${esc(p.modele)}</h3>${saveur ? `<p class="sav">${esc(saveur)}</p>` : ''}${info ? `<p class="info">${esc(info)}</p>` : ''}
  <div class="chips"><em class="nic${nic.length ? '' : ' q'}">${nicTxt}</em><em class="${k ? '' : 'q'}">${k ? kTxt(k) + 'K taffs' : 'Taffs à vérifier'}</em></div>
  <div class="px">${prixHtml}</div>${bouton}</div>
</article>`;
  }
  // Une marque écrite de plusieurs façons (« ATUS », « Atus », « Geek bar », « GeekBar », espaces en trop) ne compte
  // qu'une fois : on compare une version simplifiée du nom, et on affiche l'orthographe la plus utilisée dans le catalogue.
  const cleMarque = (m) => String(m).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  function unifierMarques(P) {
    const comptes = {};
    P.forEach((p) => { const k = cleMarque(p.marque); (comptes[k] = comptes[k] || {})[p.marque] = (comptes[k][p.marque] || 0) + 1; });
    const nom = {};
    Object.entries(comptes).forEach(([k, formes]) => {
      // la forme la plus fréquente ; à égalité, celle qui n'est pas tout en majuscules
      nom[k] = Object.entries(formes).sort((a, b) => b[1] - a[1] || (a[0] === a[0].toUpperCase()) - (b[0] === b[0].toUpperCase()))[0][0];
    });
    P.forEach((p) => { p.marque = nom[cleMarque(p.marque)]; });
  }
  function rendreCatalogue(P) {
    P = P.filter((p) => p && String(p.marque || '').trim() && String(p.modele || '').trim())
      .map((p) => ({ ...p, marque: String(p.marque).trim().replace(/\s+/g, ' '), modele: String(p.modele).trim().replace(/\s+/g, ' ') }));
    unifierMarques(P);
    const vus = {};
    const ids = P.map((p) => { let id = slug(`${p.marque}-${p.modele}-${p.saveur || ''}`) || 'produit'; vus[id] = (vus[id] || 0) + 1; return vus[id] > 1 ? `${id}-${vus[id]}` : id; });
    $('#prods').innerHTML = P.map((p, i) => carte(p, ids[i])).join('');
    const bouton = (v, t) => `<button type="button" data-v="${esc(v)}" aria-pressed="false">${esc(t)}</button>`;
    const marques = [...new Set(P.map((p) => p.marque.trim()))].sort((a, b) => a.localeCompare(b, 'fr'));
    $('.filtres [data-cle="marque"]').insertAdjacentHTML('beforeend', marques.map((m) => bouton(m, m)).join(''));
    const nics = [...new Set(P.flatMap((p) => (Array.isArray(p.nicotine) ? p.nicotine : [])).filter(Boolean))].sort((a, b) => pctNic(a) - pctNic(b));
    $('.filtres [data-cle="nic"]').insertAdjacentHTML('beforeend', nics.map((n) => bouton(n, n)).join(''));
    // filtre « Modèle » (marque + modèle), puis on cache les filtres qui n'ont qu'un seul choix possible
    const modeles = [...new Set(P.map((p) => `${p.marque} ${p.modele}`))].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
    $('.filtres [data-cle="modele"]').insertAdjacentHTML('beforeend', modeles.map((m) => bouton(m, m)).join(''));
    const tranches = new Set(P.map((p) => tranche(+p.bouffees > 0 ? +p.bouffees / 1000 : null)));
    $$('.filtres [data-cle="taf"] button[data-v]').forEach((b) => { if (b.dataset.v !== '*' && !tranches.has(b.dataset.v)) b.style.display = 'none'; });
    $$('.filtres .g[data-cle]').forEach((g) => {
      if (g.dataset.cle === 'stock') return;
      const choix = $$('button[data-v]', g).filter((b) => b.dataset.v !== '*' && b.style.display !== 'none');
      if (choix.length < 2) g.style.display = 'none';
    });
    // chiffres de l'accueil, toujours à jour : marques, modèles, saveurs (une fiche = une saveur)
    $$('#chiffres .chiffre').forEach((c) => {
      const n = $('.n[data-n]', c), t = c.textContent;
      if (!n) return;
      if (/Marques/.test(t)) n.dataset.n = marques.length;
      else if (/Saveurs/.test(t)) n.dataset.n = P.length;
      else if (/Modèles/.test(t)) n.dataset.n = modeles.length;
    });
  }
  fetch('data/catalogue.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((P) => { rendreCatalogue(Array.isArray(P) ? P : []); })
    .catch(() => {
      $('#prods').innerHTML = `<p class="chargement">${location.protocol === 'file:'
        ? 'Pour voir le catalogue sur ton ordinateur, ouvre le site avec ouvrir-windows.bat (ou ouvrir-mac.command).'
        : 'Le catalogue n’a pas pu se charger. Recharge la page.'}</p>`;
    })
    .finally(() => { resoudreCatalogue(); suite(); });

  function suite() {
  const cartes = $$('.p'), res = $('#resultat'), vide = $('#vide');
  const filtre = { marque: '*', modele: '*', nic: '*', taf: '*', stock: false };
  $$('.filtres .g').forEach((g) => {
    const cle = g.dataset.cle, bts = $$('button', g);
    bts.forEach((b) => b.addEventListener('click', () => {
      if (cle === 'stock') { filtre.stock = !filtre.stock; b.setAttribute('aria-pressed', filtre.stock); }
      else { filtre[cle] = b.dataset.v; bts.forEach((x) => x.setAttribute('aria-pressed', x === b)); }
      appliquer();
    }));
  });
  function appliquer() {
    let n = 0;
    cartes.forEach((p) => {
      const ok = (filtre.marque === '*' || p.dataset.marque === filtre.marque) && (filtre.modele === '*' || p.dataset.modele === filtre.modele) && (filtre.nic === '*' || p.dataset.nic.split('|').includes(filtre.nic))
        && (filtre.taf === '*' || p.dataset.taf === filtre.taf) && !(filtre.stock && p.classList.contains('rupt'));
      p.classList.toggle('cache', !ok); if (ok) { n++; p.classList.add('vu'); }
    });
    res.textContent = `${n} article${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}`;
    vide.hidden = n > 0;
  }
  appliquer();
  cartes.forEach((p) => p.classList.remove('vu'));
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e, i) => { if (e.isIntersecting) { setTimeout(() => e.target.classList.add('vu'), (i % 4) * 60); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    cartes.forEach((p) => io.observe(p));
  } else cartes.forEach((p) => p.classList.add('vu'));
  // ===== SECTION catalogue : fin =====

  // ===== SECTION panier : début =====
  const PROD = Object.fromEntries(cartes.map((p) => [p.dataset.id, { nom: p.dataset.nom, prix: +p.dataset.prix }]));
  let panier = {};
  try { panier = JSON.parse(stock.get('mk_panier') || '{}'); } catch (e) { panier = {}; }
  Object.keys(panier).forEach((id) => { if (!PROD[id]) delete panier[id]; });
  const barre = $('#panier'), barreTxt = $('#panierTxt'), recap = $('#recapListe'), total = $('#recapTotal'), recapVide = $('#recapVide');
  function majPanier() {
    stock.set('mk_panier', JSON.stringify(panier));
    const ids = Object.keys(panier), nb = ids.reduce((a, id) => a + panier[id], 0), som = ids.reduce((a, id) => a + panier[id] * PROD[id].prix, 0);
    barreTxt.innerHTML = `Ma commande · ${nb} article${nb > 1 ? 's' : ''} · <b>${fcfa(som)}</b>`;
    const enCommande = $('#commande').getBoundingClientRect().top < innerHeight * 0.6;
    barre.classList.toggle('on', nb > 0 && !enCommande);
    $$('.ajout[data-id]').forEach((b) => { const q = panier[b.dataset.id] || 0; b.setAttribute('aria-pressed', q > 0); b.textContent = q ? `Ajouté · ${q}` : 'Ajouter'; });
    recap.innerHTML = ids.map((id) => `<li><span>${PROD[id].nom}</span><span class="q"><button type="button" data-moins="${id}" aria-label="Retirer un ${PROD[id].nom}">−</button>${panier[id]}<button type="button" data-plus="${id}" aria-label="Ajouter un ${PROD[id].nom}">+</button> · ${fcfa(panier[id] * PROD[id].prix)}</span></li>`).join('');
    recapVide.hidden = nb > 0; total.textContent = fcfa(som);
  }
  $$('.ajout[data-id]').forEach((b) => b.addEventListener('click', () => { panier[b.dataset.id] = (panier[b.dataset.id] || 0) + 1; majPanier(); }));
  recap.addEventListener('click', (e) => {
    const p = e.target.dataset.plus, m = e.target.dataset.moins;
    if (p) panier[p]++; if (m) { panier[m]--; if (panier[m] <= 0) delete panier[m]; }
    if (p || m) majPanier();
  });
  addEventListener('scroll', () => { const nb = Object.keys(panier).length; barre.classList.toggle('on', nb > 0 && $('#commande').getBoundingClientRect().top > innerHeight * 0.6); }, { passive: true });
  majPanier();
  // rupture de stock : message WhatsApp prêt pour être prévenu du retour
  $$('.ajout.off').forEach((b) => b.addEventListener('click', () => {
    const txt = `Bonjour MK, prévenez-moi quand la ${b.dataset.nom} revient en stock. Merci !`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
  }));
  // ===== SECTION panier : fin =====

  // ===== SECTION commande : début =====
  // le site n'encaisse rien : la commande part en message WhatsApp prérempli, que le client envoie lui-même
  const form = $('#formCommande'), etat = $('#etat');
  const erreur = (champ, txt) => { const e = champ.closest('.champ').querySelector('.err'); e.textContent = txt; e.hidden = !txt; };
  $$('input, select, textarea', form).forEach((c) => c.addEventListener('input', () => { if (c.closest('.champ')) erreur(c, ''); }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form), ids = Object.keys(panier);
    let premier = null;
    const exige = (nom, test, txt) => { const c = form.elements[nom]; const ok = test((d.get(nom) || '').trim()); erreur(c, ok ? '' : txt); if (!ok && !premier) premier = c; };
    exige('nom', (x) => x.length > 1, 'Indique ton nom.');
    exige('tel', (x) => x.replace(/\D/g, '').length >= 10, 'Numéro à 10 chiffres, par exemple 07 00 00 00 00.');
    exige('commune', (x) => !!x, 'Choisis ta commune.');
    exige('adresse', (x) => x.length > 2, 'Un quartier ou un repère pour le livreur.');
    if (premier) { premier.focus(); return; }
    if (!ids.length) { etat.textContent = 'Ton panier est vide : ajoute au moins une puff dans le catalogue.'; etat.hidden = false; return; }
    const lignes = ids.map((id) => `• ${panier[id]} × ${PROD[id].nom} — ${fcfa(panier[id] * PROD[id].prix)}`);
    const som = ids.reduce((a, id) => a + panier[id] * PROD[id].prix, 0);
    const msg = [`Bonjour MK, je souhaite commander :`, ...lignes, `Total indicatif : ${fcfa(som)}`, '',
      `Nom : ${d.get('nom')}`, `Téléphone : ${d.get('tel')}`, `Commune : ${d.get('commune')}`, `Adresse / repère : ${d.get('adresse')}`,
      `Paiement : ${d.get('paiement')}`, d.get('message') ? `Note : ${d.get('message')}` : '', `Je confirme avoir 18 ans ou plus.`].filter(Boolean).join('\n');
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    etat.textContent = 'WhatsApp s’ouvre avec ta commande déjà écrite : envoie le message pour la confirmer. MK te répond pour le délai et le prix final.';
    etat.hidden = false;
  });
  // ===== SECTION commande : fin =====

  // ===== SECTION questions : début =====
  $$('.qr button').forEach((b) => b.addEventListener('click', () => {
    const qr = b.closest('.qr'), ouvre = !qr.classList.contains('ouvert');
    $$('.qr').forEach((x) => { x.classList.remove('ouvert'); $('button', x).setAttribute('aria-expanded', 'false'); });
    if (ouvre) { qr.classList.add('ouvert'); b.setAttribute('aria-expanded', 'true'); }
  }));
  // ===== SECTION questions : fin =====

  // ===== SECTION reseaux : début =====
  // Liens TikTok / Instagram / Facebook du pied de page : tant que l'adresse vaut "#", le clic ne fait rien.
  $$('.reseaux a').forEach((a) => {
    if (a.getAttribute('href') === '#') { a.title = 'Compte bientôt disponible'; a.addEventListener('click', (e) => e.preventDefault()); }
  });
  // ===== SECTION reseaux : fin =====
  }   // fin de suite()
})();
