/* ==========================================================================
   RIC · Aplicación (SPA sin dependencias, enrutada por hash)
   Persistencia local (localStorage) para que el flujo completo funcione en
   el prototipo: postulación → comité → activación → portal → directorio.
   ========================================================================== */
(function () {
  'use strict';

  const D = window.RIC;

  /* ------------------------------------------------------------------ utils */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n, cls = '') => `<svg class="ico ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const emblem = (cls = '') => `<img class="emblem ${cls}" src="assets/img/goberna-logo.png" alt="" aria-hidden="true">`;
  const usd = (n) => 'US$' + Number(n).toLocaleString('en-US');
  const toDate = (v) => (v instanceof Date ? v : new Date(String(v).length === 10 ? v + 'T12:00:00' : v));
  const fmtDate = (v, o = { day: 'numeric', month: 'long', year: 'numeric' }) => toDate(v).toLocaleDateString('es-ES', o);
  const iso = (d) => { const x = toDate(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const todayISO = () => iso(new Date());
  const daysUntil = (v) => Math.ceil((toDate(v) - new Date()) / 86400000);
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const setPath = (o, p, v) => { const ks = p.split('.'); let t = o; ks.slice(0, -1).forEach((k) => { t = t[k]; }); t[ks[ks.length - 1]] = v; };
  const fileSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  const addMonths = (d, n) => { const x = new Date(toDate(d)); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x; };
  const baseUrl = () => location.href.split('#')[0];
  const verifyUrl = (code) => `${baseUrl()}#/verificar/${encodeURIComponent(code)}`;
  const yearsNum = (v) => parseInt(String(v), 10) || 0;

  const store = {
    get(k, d) { try { const v = localStorage.getItem('ric:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ric:' + k, JSON.stringify(v)); } catch (e) { /* almacenamiento no disponible */ } },
    del(k) { try { localStorage.removeItem('ric:' + k); } catch (e) { /* noop */ } }
  };

  /* ------------------------------------------- vista dentro de un artefacto de Claude */
  // En el visor de artefactos no hay impresión ni descargas directas: se usa la capacidad «downloads».
  const IN_FRAME = !!(window.claude && typeof window.claude.use === 'function');
  let downloads = null;
  if (IN_FRAME) { try { window.claude.use('downloads').then((d) => { downloads = d; }).catch(() => {}); } catch (e) { /* noop */ } }
  const SAMPLE_PDF = { 'RIC-27-0421': 'muestras/Expediente_RIC-27-0421.pdf', 'RIC-27-0412': 'muestras/Expediente_RIC-27-0412.pdf' };
  async function saveFile(url, filename) {
    if (!downloads) { toast('La descarga no está disponible en esta vista. Abra la plataforma en el navegador.'); return; }
    try {
      const blob = await (await fetch(url)).blob();
      await downloads.save({ filename, data: blob });
    } catch (e) {
      if (e && e.code === 'declined') return;
      toast('No se pudo descargar el archivo en esta vista.');
    }
  }

  /* ------------------------------------------------------------------ datos */
  const AREA = Object.fromEntries(D.areas.map((a) => [a.id, a]));
  const AREA_SHORT = { electoral: 'Electoral', parlamentaria: 'Parlamentaria', tecnopolitica: 'Tecnopolítica', gubernamental: 'Gubernamental', inteligencia: 'Inteligencia', oratoria: 'Oratoria', psicosociales: 'Psicosocial' };
  const TIER = Object.fromEntries(D.tiers.map((t) => [t.id, t]));
  /* Planes oficiales: RIC Profesional, RIC Internacional, RIC Premium y Círculo Goberna.
     Los niveles anteriores se traducen para no romper datos que un navegador ya tenga guardados. */
  const LEGACY_LEVEL = { miembro: 'profesional', vitrina: 'profesional', senior: 'internacional', fellow: 'premium', elite: 'premium' };
  const normLevel = (l) => LEGACY_LEVEL[l] || l;
  const LEVEL_ORDER = { circulo: 0, premium: 1, internacional: 2, profesional: 3 };
  const planIdx = (id) => D.tiers.findIndex((t) => t.id === id) + 1;
  const AREA_ICON = Object.fromEntries(D.areas.map((a) => [a.id, a.icon]));
  const COUNTRY_LIST = Object.keys(D.countries).sort((a, b) => a.localeCompare(b, 'es')).concat('Otro');
  const RESULT = { win: ['Ganada', 'res--win'], lose: ['No ganada', 'res--lose'], wip: ['En curso', 'res--wip'] };
  const RESULT_FROM_FORM = { 'Ganada': 'win', 'Perdida': 'lose', 'En curso': 'wip', 'No aplica': 'wip' };

  const members = () => D.consultants.concat(store.get('admitted', []).map((m) => Object.assign({}, m, { level: normLevel(m.level) })));
  const findMember = (key) => {
    if (!key) return null;
    const k = String(key).trim().toUpperCase();
    return members().find((m) => m.id === key || m.code.toUpperCase() === k) || null;
  };
  /* Orden neutro: primero quienes tienen foto y después por nombre. El plan no se usa para ordenar. */
  const sortMembers = (list) => list.slice().sort((a, b) => (b.photo ? 1 : 0) - (a.photo ? 1 : 0) || a.name.localeCompare(b.name, 'es'));

  function applications() {
    const seeded = store.get('seeded', false);
    if (seeded !== 2) {
      let list = store.get('applications', []);
      if (!seeded) list = list.concat(D.sampleApplications);
      else list = list.map((a) => { const s = D.sampleApplications.find((x) => x.id === a.id); return s ? Object.assign({}, s, { status: a.status, scores: a.scores, notes: a.notes, code: a.code, activated: a.activated }) : a; });
      store.set('applications', list);
      store.set('seeded', 2);
    }
    return store.get('applications', []);
  }
  function saveApplication(app) {
    const list = applications();
    const i = list.findIndex((a) => a.id === app.id);
    if (i >= 0) list[i] = app; else list.unshift(app);
    store.set('applications', list);
  }
  const findApplication = (id) => applications().find((a) => a.id.toUpperCase() === String(id).trim().toUpperCase()) || null;
  const scoreTotal = (s) => (s ? D.index.reduce((a, c) => a + (Number(s[c.id]) || 0), 0) : null);

  /* ------------------------------------------------------------- componentes */
  function initials(name) {
    const w = String(name).split(/\s+/).filter(Boolean);
    const second = w.length >= 4 ? w[2] : w[1];
    return ((w[0] || '?')[0] + (second ? second[0] : '')).toUpperCase();
  }
  function tone(id) { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 4; }
  const mono = (m, size = '') => `<span class="mono ${size ? 'mono--' + size : ''}" data-tone="${tone(m.id || m.name)}" aria-hidden="true">${m.photo ? `<img src="${esc(m.photo)}" alt="">` : esc(initials(m.name))}</span>`;
  
  /* Etiqueta del plan: solo se usa en el panel privado del miembro, nunca en tarjetas ni perfiles públicos */
  const lvl = (level) => `<span class="lvl lvl--${level}">${esc(TIER[level].short)}</span>`;

  function cred(m, { small = false, cls = '' } = {}) {
    return `<div class="cred ${small ? 'cred--sm' : ''} ${cls}">
      <div class="cred__top">${emblem()}<div><div class="cred__org">GOBERNA</div><div class="cred__net">Red Internacional de Consultores</div></div></div>
      <div class="cred__name">${esc(m.name)}</div>
      <div class="cred__role">${esc(m.title)}</div>
      <div class="cred__bottom">
        <div><span class="cred__k">Código de verificación</span><span class="cred__v">${esc(m.code)}</span></div>
        <div><span class="cred__k">Desde</span><span class="cred__v">${esc(m.since)}</span></div>
        <span class="cred__ok">${icon('seal')}Verificado</span>
      </div>
    </div>`;
  }

  const ISO = { 'México': 'mx', 'Guatemala': 'gt', 'El Salvador': 'sv', 'Honduras': 'hn', 'Nicaragua': 'ni', 'Costa Rica': 'cr', 'Panamá': 'pa', 'República Dominicana': 'do', 'Puerto Rico': 'pr', 'Colombia': 'co', 'Venezuela': 've', 'Ecuador': 'ec', 'Perú': 'pe', 'Bolivia': 'bo', 'Brasil': 'br', 'Paraguay': 'py', 'Chile': 'cl', 'Argentina': 'ar', 'Uruguay': 'uy', 'España': 'es', 'Estados Unidos': 'us' };
  const flag = (country, cls = '') => ISO[country] ? `<img class="flag ${cls}" src="https://flagcdn.com/w80/${ISO[country]}.png" alt="" loading="lazy" onerror="this.remove()">` : '';
  function splitName(name) {
    const w = String(name).trim().split(/\s+/);
    const k = w.length >= 4 ? 2 : 1;
    return [w.slice(0, k).join(' '), w.slice(k).join(' ')];
  }
  const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, s.lastIndexOf(' ', n)) + '…' : s; };

  /* Medalla de especialidad: cada área de especialización es una medalla en el perfil del consultor. */
  function medal(areaId, { size = '', label = false } = {}) {
    const a = AREA[areaId]; if (!a) return '';
    return `<span class="medal ${size ? 'medal--' + size : ''}" title="${esc(a.name)}" role="img" aria-label="Medalla de ${esc(a.name)}"><span class="medal__disc">${icon(a.icon)}</span>${label ? `<span class="medal__txt">${esc(a.name)}</span>` : ''}</span>`;
  }
  const medals = (m, opts) => (m.areas || []).map((a) => medal(a, opts)).join('');

  function ccard(m) {
    const [first, last] = splitName(m.name);
    return `<article class="ccard pcard pcard--${m.level}">
      <a class="pc" href="#/consultor/${esc(m.id)}" aria-label="${esc(m.name)}, ${esc(m.title)}">
        <div class="pc__photo" data-tone="${tone(m.id)}">
          ${m.photo ? `<img src="${esc(m.photo)}" alt="" loading="lazy">` : `<span class="pc__ini">${esc(initials(m.name))}</span>`}
          <div class="pc__over">
            <h3 class="pc__name"><span>${esc(first)}</span><b>${esc(last)}</b></h3>
            <p class="pc__where">${flag(m.country)}<span>${esc(m.city)}, ${esc(m.country)}</span></p>
          </div>
        </div>
        <div class="pc__body">
          <p class="pc__title">${esc(m.title)}</p>
          <div class="pc__foot"><div class="pc__medals">${medals(m, { size: 'cap', label: true })}</div><span class="pc__go" aria-label="Ver perfil">${icon('arrow')}</span></div>
        </div>
      </a>
    </article>`;
  }

  /* Planes: cada tarjeta muestra los beneficios principales; la lista completa va en un pop-up */
  const featHTML = (f, i) => { const head = i === 0 && /^Todo/.test(f); return `<li class="${head ? 'is-head' : ''}">${head ? '' : icon('check')}${esc(f)}</li>`; };

  function tierCards() {
    return D.tiers.map((t, k) => `<article class="tier ${t.featured ? 'tier--featured on-dark' : ''}">
        ${t.featured ? '<span class="tier__flag">Recomendado</span>' : ''}
        <h3 class="tier__name">${esc(t.name)}</h3>
        <div class="tier__price"><small>US$</small><b>${t.price.toLocaleString('en-US')}</b><span class="tier__per">al año</span></div>
        <ul class="tier__feats">${t.top.map((i) => featHTML(t.features[i], i)).join('')}</ul>
        <button type="button" class="tier__all" data-plans-pop="${Math.floor(k / 2)}">Ver todos los beneficios</button>
        <a class="btn ${t.featured ? 'btn--gold' : 'btn--outline'} btn--block" href="#/postular?plan=${t.id}">Elegir plan</a>
      </article>`).join('');
  }

  /* Lo que incluyen todos los planes */
  const allPlansLine = () => `<ul class="allplans" aria-label="En todos los planes"><li class="allplans__k">En todos los planes</li>${D.allPlans.map((t) => `<li>${icon('check')}${esc(t)}</li>`).join('')}</ul>`;

  /* Ventana emergente genérica (planes y código de ética) */
  function openSheet(html, label, cls = '') {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => bg.classList.add('is-open'));
    const close = () => { bg.classList.remove('is-open'); document.body.style.overflow = ''; setTimeout(() => bg.remove(), 250); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  }
  const sheetHead = (title, sub) => `<div class="modal__head"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button type="button" class="modal__close" data-close aria-label="Cerrar">${icon('close')}</button></div>`;

  function openPlansPop(pair) {
    const ts = D.tiers.slice(pair * 2, pair * 2 + 2);
    openSheet(`${sheetHead(ts.map((t) => t.name).join(' y '), 'Todos los beneficios de cada plan')}
      <div class="modal__body">
        <div class="plans-pop">${ts.map((t) => `<section class="plans-pop__col">
          <h3>${esc(t.name)}</h3>
          <div class="plans-pop__price"><b>${usd(t.price)}</b> al año</div>
          <ul class="tier__feats">${t.features.map(featHTML).join('')}</ul>
          <a class="btn ${t.featured ? 'btn--gold' : 'btn--outline'} btn--block" href="#/postular?plan=${t.id}" data-close>Elegir plan</a>
        </section>`).join('')}</div>
        <p class="plans-note">${esc(D.plansNote)}</p>
      </div>`, 'Todos los beneficios', 'modal--plans');
  }

  /* Código de ética: versión completa para leer. La firma se hace al pagar el plan. */
  function openCode() {
    openSheet(`${sheetHead('Código de ética del Consultor', 'Lo que se compromete a cumplir todo miembro de la Red Internacional de Consultores')}
      <div class="modal__body"><div class="ethics-sign">
        ${D.ethics.map((e) => `<div class="ethics-sign__item"><span class="ethics-sign__ico">${icon(e.icon)}</span><div><h4>${esc(e.name)}</h4><p>${esc(e.text)}</p></div></div>`).join('')}
        <p class="small muted" style="margin:6px 0 0">El código se firma una sola vez, al pagar tu plan.</p>
      </div></div>
      <div class="modal__foot"><button type="button" class="btn btn--navy btn--sm" data-close>Cerrar</button></div>`, 'Código de ética del Consultor');
  }

  const FAQ = [
    ['¿Cuánto pago en total?', 'Pagas solo el plan anual que elijas: US$99, US$299, US$599 o US$999 al año según el plan. No hay otros pagos para entrar a la Red.'],
    ['¿Cómo entro a la Red?', 'Eliges tu plan, completas el formulario con tu trayectoria, firmas el código de ética y pagas. Recibirás por correo el acceso a tu panel de miembro.'],
    ['¿Cómo funciona ser Columnista GOBERNA?', 'Envías tus artículos desde tu panel de miembro. El equipo editorial de GOBERNA los revisa y los publica con tu firma y tu código de verificación. Puedes enviar hasta dos columnas al mes.'],
    ['¿Puedo cambiar de plan?', 'Sí. Puedes subir de plan en cualquier momento; el cambio se aplica en la próxima renovación.'],
    ['¿Cómo comprueba un cliente que soy miembro?', 'Tu carné tiene un código de verificación único. Cualquier persona puede comprobarlo en la página Verificar credencial. Si la membresía no está activa, la verificación lo indica.'],
    ['¿GOBERNA cobra comisión por los encargos que me deriva?', 'Estamos definiendo esta condición. La publicaremos aquí antes de abrir las suscripciones.'],
    ['¿Puedo cancelar mi membresía?', 'Estamos definiendo esta condición. La publicaremos aquí antes de abrir las suscripciones.'],
    ['¿Hay reembolso?', 'Estamos definiendo esta condición. La publicaremos aquí antes de abrir las suscripciones.']
  ];
  const HOME_FAQ = [0, 1, 3, 4];
  const faqHTML = (idx) => `<div class="faq">${(idx || FAQ.map((_, i) => i)).map((i) => FAQ[i]).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;

  /* Encargo bloqueado: se sabe que hay oportunidades, pero el contenido es solo para miembros */
  const lockedJob = () => `<article class="job job--locked">
        <span class="job__lock">${icon('lock')}</span>
        <div class="job__txt"><i class="sk sk--l"></i><i class="sk sk--m"></i><i class="sk sk--s"></i></div>
        <div class="job__side"><span class="job__only">Solo miembros</span></div>
      </article>`;

  /* Encargo de la bolsa de trabajo (solo dentro del portal del miembro) */
  const jobCard = (j) => `<article class="job">
        ${medal(j.area, { size: 'md' })}
        <div class="job__txt">
          <h3>${esc(j.title)}</h3>
          <p>${esc(j.who)} · ${flag(j.country)}${esc(j.country)}</p>
          <span class="job__meta">${esc(AREA[j.area] ? AREA[j.area].name : '')} · ${esc(j.term)}</span>
        </div>
        <div class="job__side">
          <small>Publicada hace ${j.days} días</small>
          <button type="button" class="btn btn--outline btn--sm" data-job="${esc(j.id)}">Me interesa este encargo</button>
        </div>
      </article>`;

  function notFound(msg = 'La página que buscas no existe.') {
    return `<section class="section"><div class="container container--narrow"><div class="empty">${emblem()}<h3 style="margin-top:20px">${esc(msg)}</h3><p>Vuelve al inicio o conoce a nuestros consultores.</p><div style="display:flex;gap:10px;justify-content:center;margin-top:22px"><a class="btn btn--navy btn--sm" href="#/">Inicio</a><a class="btn btn--line btn--sm" href="#/directorio">Directorio</a></div></div></div></section>`;
  }

  /* ======================================================================
     INICIO
     ====================================================================== */
  const Home = {
    title: 'Red Internacional de Consultores',
    render() {
      const ms = members();
      const ordered = sortMembers(ms);
      const sp = findMember(D.spot.id);

      return `<div data-view="home">
<section class="hero2 on-dark">
  <canvas class="hero__canvas" data-constellation aria-hidden="true"></canvas>
  <div class="container hero2__in">
    <div class="hero2__brand reveal">
      ${emblem('hero2__emblem')}
      <span class="hero2__sep" aria-hidden="true"></span>
      <h1 class="hero2__title">Red Internacional<br>de Consultores</h1>
    </div>
    <div class="hero2__actions reveal reveal-2">
      <a class="btn btn--gold btn--lg" href="#/directorio">Buscar un consultor</a>
      <a class="btn btn--ghost btn--lg" href="#/bolsa">Bolsa de trabajo</a>
    </div>
  </div>
</section>

<div class="cohort"><div class="container cohort__in cohort__in--solo"><span class="cohort__tag">Convocatoria abierta</span></div></div>

<section class="ricintro" id="que-es">
  <div class="container container--narrow">
    <p>La <b>Red Internacional de Consultores</b> es la comunidad de referencia de la consultoría política en América Latina. Respalda la trayectoria de sus miembros con el aval de GOBERNA, proyecta su trabajo a nivel internacional y los conecta con gobiernos, partidos y candidaturas.</p>
  </div>
</section>

<section class="section section--navy section--honor on-dark" id="miembros">
  <div class="container">
    <div class="section__head section__head--center honor__head">
      <span class="honor__eyebrow">Consultores de la Red</span>
      <h2 class="section-title honor__title">Nuestros Estrategas</h2>
    </div>
    <div class="carousel" data-carousel>
      <button class="carousel__btn carousel__btn--prev" data-car="-1" aria-label="Anterior">${icon('back')}</button>
      <div class="carousel__track" data-track>${ordered.map(ccard).join('')}</div>
      <button class="carousel__btn carousel__btn--next" data-car="1" aria-label="Siguiente">${icon('arrow')}</button>
    </div>
    <div style="text-align:center;margin-top:44px"><a class="btn btn--gold" href="#/directorio">Conoce a nuestros consultores</a></div>
  </div>
</section>

<section class="section section--spot" id="spot">
  <div class="container spot">
    <div class="spot__video" data-spot>
      <div class="spot__poster">
        <button class="spot__play" data-play aria-label="Reproducir el spot">${icon('play')}</button>
        ${sp ? `<div class="spot__who">${mono(sp, 'md')}<span><b>${esc(sp.name)}</b><small>Consultor de la Red · ${esc(sp.country)}</small></span></div>` : ''}
      </div>
    </div>
    <figure class="spot__quote">
      <span class="spot__mark" aria-hidden="true">“</span>
      <blockquote>${esc(D.spot.quote)}</blockquote>
      <a class="btn btn--gold" href="#/postular">Sé parte de la RIC</a>
    </figure>
  </div>
</section>

<section class="why why--min" id="por-que">
  <div class="container">
    <h2 class="why__title">Postular ya es un logro. <b>Ser admitido, un honor.</b></h2>
    <ul class="why__row">
      ${[
        ['seal', 'Credencial verificable'],
        ['pen', 'Columnista GOBERNA'],
        ['users', 'Visibilidad y clientes'],
        ['award', 'Medallas de especialidad']
      ].map(([ic, t]) => `<li><span class="why__ico">${icon(ic)}</span>${t}</li>`).join('')}
    </ul>
    <div class="why__cta"><a class="btn btn--gold" href="#/postular">Sé parte de la RIC</a></div>
  </div>
</section>

<section class="section section--compact section--areas" id="areas">
  <div class="container">
    <div class="section__head section__head--center">
      <h2 class="section-title">Áreas de Especialización</h2>
    </div>
    <div class="areas-min">
      ${D.areas.map((a) => `<a class="area-min" href="#/directorio?area=${a.id}">
        <span class="medal medal--lg"><span class="medal__disc">${icon(a.icon)}</span></span>
        <span class="area-min__txt"><b>${esc(a.name)}</b><small>${esc(a.tag)}</small></span>
      </a>`).join('')}
    </div>
    <div class="areas__cta"><a class="btn btn--gold" href="#/postular">Sé parte de la RIC</a></div>
  </div>
</section>

<section class="section section--compact section--paper" id="bolsa">
  <div class="container container--narrow">
    <div class="section__head section__head--center">
      <span class="eyebrow">Bolsa de trabajo</span>
      <h2 class="section-title">Conoce las oportunidades</h2>
      <p class="lead">Candidaturas, partidos y gobiernos piden consultores a GOBERNA. El contenido de la bolsa es exclusivo para los miembros de la RIC.</p>
    </div>
    <div class="jobs jobs--locked" aria-hidden="true">${[0, 1, 2].map(() => lockedJob()).join('')}</div>
    <div class="jobs__gate">
      <a class="btn btn--navy" href="#/bolsa">Conoce la bolsa de trabajo</a>
      <a class="btn btn--gold" href="#/postular">Sé parte de la RIC</a>
    </div>
  </div>
</section>

<section class="section section--compact" id="planes">
  <div class="container">
    <div class="section__head section__head--center">
      <h2 class="section-title">Sé parte de la Red Internacional de Consultores</h2>
    </div>
    <div class="tiers" data-tiers>${tierCards()}</div>
    ${allPlansLine()}
    <div style="text-align:center;margin-top:18px"><a class="arrow-link" href="#/membresia">Ver comparación completa ${icon('arrow')}</a></div>
  </div>
</section>

<section class="section section--ethics" id="etica">
  <div class="container ethics">
    <div class="ethics__txt">
      <span class="eyebrow">Código de ética</span>
      <p class="ethics__intro">Quienes forman parte de la Red se comprometen con tres reglas simples.</p>
      <ul class="ethics__items">
        ${D.ethics.map((e) => `<li><span class="ethics__ico">${icon(e.icon)}</span><div><h3>${esc(e.name)}</h3><p>${esc(e.short)}</p></div></li>`).join('')}
      </ul>
      <div class="ethics__cta"><button type="button" class="btn btn--navy btn--lg" data-code>${icon('doc')}Leer el código completo</button><small>Lo firmas una sola vez, al pagar tu plan.</small></div>
    </div>
    <div class="ethics__photo"><img src="assets/img/codigo-etica.jpg" alt="Firma de un documento" loading="lazy"></div>
  </div>
</section>

<section class="section section--tight section--paper" id="preguntas">
  <div class="container container--narrow">
    <div class="section__head section__head--center" style="margin-bottom:30px"><span class="eyebrow">Preguntas frecuentes</span><h2 class="section-title">Lo que más se pregunta</h2></div>
    ${faqHTML(HOME_FAQ)}
    <div style="text-align:center;margin-top:34px"><a class="btn btn--gold" href="#/postular">Sé parte de la RIC</a></div>
  </div>
</section>

<section class="section section--gray clients--min">
  <div class="container container--narrow" style="text-align:center">
    <h2 class="section-title">¿Buscas un estratega? GOBERNA te conecta.</h2>
    <p class="lead">Cuéntanos tu proyecto y te proponemos consultores de la Red. Sin costo para quien solicita.</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:28px">
      <button class="btn btn--navy" data-lead="">Solicitar un consultor</button>
      <a class="btn btn--line" href="#/verificar">Verificar una credencial</a>
    </div>
  </div>
</section>
</div>`;
    },
    mount(root) {
      const view = $('[data-view]', root);
      const canvas = $('[data-constellation]', root);
      if (canvas) onCleanup(constellation(canvas));
      const track = $('[data-track]', view);
      view.addEventListener('click', (e) => {
        const pl = e.target.closest('[data-play]');
        if (pl) {
          const box = pl.closest('[data-spot]');
          if (D.spot.video) box.innerHTML = `<video class="spot__media" src="${esc(D.spot.video)}" controls autoplay playsinline></video>`;
          else toast('El video del spot se publicará próximamente');
          return;
        }
        const car = e.target.closest('[data-car]');
        if (car && track) {
          const card = track.firstElementChild;
          const step = card ? card.getBoundingClientRect().width + 22 : track.clientWidth;
          const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
          const atStart = track.scrollLeft <= 4;
          if (+car.dataset.car > 0 && atEnd) track.scrollTo({ left: 0, behavior: 'smooth' });
          else if (+car.dataset.car < 0 && atStart) track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
          else track.scrollBy({ left: step * +car.dataset.car, behavior: 'smooth' });
        }
      });
    }
  };

  /* ======================================================================
     MEMBRESÍA
     ====================================================================== */
  const Membership = {
    title: 'Membresía',
    render() {
      const cell = (v, featured) => `<td class="${featured ? 'is-featured' : ''}">${v === true ? icon('check') : v === false ? '<span class="dash">—</span>' : esc(v)}</td>`;
      return `<div data-view="membership">
<section class="phead on-dark">
  <div class="container">
    <div class="crumbs"><a href="#/">La Red</a><span>/</span><span>Membresía</span></div>
    <h1>Membresía RIC</h1>
    <p class="lead">Cuatro planes anuales para ser parte de la Red. Elige el que corresponde a la visibilidad que buscas.</p>
  </div>
</section>

<section class="section section--tight" id="planes">
  <div class="container">
    <div class="tiers" data-tiers>${tierCards()}</div>
    ${allPlansLine()}
    <div class="notice renew-note">${icon('pen')}<div><b>Para renovar tu credencial:</b> 6 artículos al año. GOBERNA te ayuda a publicarlos.</div></div>
  </div>
</section>

<section class="section section--tight section--paper">
  <div class="container">
    <div class="section__head"><div><span class="eyebrow">Comparación</span><h2 class="section-title">Qué incluye cada plan</h2></div></div>
    <div style="overflow-x:auto">
      <table class="compare">
        <thead><tr><th>Beneficio</th>${D.tiers.map((t) => `<th class="${t.featured ? 'is-featured' : ''}">${esc(t.name)}<br><span style="font-weight:600;letter-spacing:0;text-transform:none;opacity:.7">${usd(t.price)}/año</span></th>`).join('')}</tr></thead>
        <tbody>${D.compare.map((r) => `<tr><td>${esc(r[0])}</td>${r.slice(1).map((v, i) => cell(v, D.tiers[i].featured)).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <p class="plans-note" style="text-align:left">${esc(D.plansNote)}</p>
  </div>
</section>

<section class="section section--tight" id="etica">
  <div class="container">
    <div class="areas">
      <div class="areas__intro">
        <span class="eyebrow">Compromiso</span>
        <h2 class="section-title">Código de ética</h2>
        <p class="lead">Quienes forman parte de la Red se comprometen con tres reglas simples. Lo firmas una sola vez, al pagar tu plan.</p>
        <div style="margin-top:26px"><button type="button" class="btn btn--navy btn--lg" data-code>${icon('doc')}Leer el código completo</button></div>
      </div>
      <div>
        <div class="subhead">Los tres compromisos</div>
        <div class="rules rules--light rules--3" style="margin-top:0">
          ${D.ethics.map((e) => `<div class="rule">${icon(e.icon)}<div><h4>${esc(e.name)}</h4><p>${esc(e.short)}</p></div></div>`).join('')}
        </div>
        <div class="subhead">Cada año, para renovar tu credencial</div>
        <ul class="benefit-list">
          <li>${icon('pen')}6 artículos publicados al año. GOBERNA te ayuda a publicarlos.</li>
          <li>${icon('doc')}Actualizar tu trayectoria y tus campañas del último ciclo.</li>
          <li>${icon('shield')}No tener sanciones de autoridades electorales ni faltas al código.</li>
        </ul>
        <div class="subhead">Cuándo se suspende o se da de baja una membresía</div>
        <div class="notice notice--warn">${icon('shield')}<div>Falsedad en la documentación presentada · incumplimiento del código de ética · sanción firme de una autoridad electoral · impago de la membresía por más de 60 días (suspensión hasta regularizar). La verificación pública refleja el estado de cada credencial.</div></div>
      </div>
    </div>
  </div>
</section>

<section class="section section--tight section--paper">
  <div class="container container--narrow">
    <div class="section__head section__head--center" style="margin-bottom:36px"><span class="eyebrow">Preguntas frecuentes</span><h2 class="section-title">Sobre la membresía</h2></div>
    ${faqHTML()}
    <div style="text-align:center;margin-top:44px"><a class="btn btn--gold" href="#/postular">Sé parte de la RIC ${icon('arrow')}</a></div>
  </div>
</section>
</div>`;
    },
    mount(root) { Home.mount.call(this, root); }
  };

  /* ======================================================================
     DIRECTORIO
     ====================================================================== */
  function filterMembers(f) {
    const q = norm(f.q);
    const list = members().filter((m) =>
      (!f.pais || m.country === f.pais) &&
      (!f.area || m.areas.includes(f.area)) &&
      (!q || norm([m.name, m.title, m.city, m.country, (m.skills || []).join(' '), m.areas.map((a) => AREA[a] ? AREA[a].name : a).join(' ')].join(' ')).includes(q)));
    const byName = (a, b) => a.name.localeCompare(b.name, 'es');
    const area1 = (m) => (AREA[m.areas[0]] || { name: 'zzz' }).name;
    if (f.orden === 'especialidad') list.sort((a, b) => area1(a).localeCompare(area1(b), 'es') || byName(a, b));
    else if (f.orden === 'nombre') list.sort(byName);
    else list.sort((a, b) => a.country.localeCompare(b.country, 'es') || byName(a, b));
    return list;
  }

  const Directory = {
    title: 'Conoce a nuestros consultores',
    render(seg, params) {
      const f = this.f = { q: params.get('q') || '', pais: params.get('pais') || '', area: params.get('area') || '', orden: params.get('orden') || 'pais' };
      const countries = Array.from(new Set(members().map((m) => m.country))).sort((a, b) => a.localeCompare(b, 'es'));
      const sel = (name, opts, cur, all) => `<select name="${name}" aria-label="${all}"><option value="">${all}</option>${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      return `<div data-view="directory">
<section class="phead on-dark">
  <div class="container">
    <div class="crumbs"><a href="#/">La Red</a><span>/</span><span>Consultores</span></div>
    <h1>Conoce a nuestros consultores</h1>
    <p class="lead">Estrategas y consultores políticos de la Red Internacional de Consultores, con el aval de GOBERNA. Filtra por país o por especialidad.</p>
  </div>
</section>
<div class="filters">
  <div class="container filters__in filters__in--3">
    <div class="search">${icon('search')}<input name="q" type="search" placeholder="Buscar por nombre, ciudad o especialidad" value="${esc(f.q)}" aria-label="Buscar"></div>
    ${sel('pais', countries.map((c) => [c, c]), f.pais, 'Todos los países')}
    ${sel('area', D.areas.map((a) => [a.id, a.name]), f.area, 'Todas las especialidades')}
    <button class="btn btn--line btn--sm" data-reset>Limpiar</button>
  </div>
</div>
<section class="section section--tight">
  <div class="container">
    <div class="results-bar"><h2 data-count></h2>
      <label class="small muted" style="display:flex;gap:10px;align-items:center">Ordenar por
        <select name="orden" class="input" style="height:38px;width:auto;padding-right:36px" data-sort>
          <option value="pais" ${f.orden === 'pais' ? 'selected' : ''}>País</option>
          <option value="especialidad" ${f.orden === 'especialidad' ? 'selected' : ''}>Especialidad</option>
          <option value="nombre" ${f.orden === 'nombre' ? 'selected' : ''}>Nombre (A–Z)</option>
        </select>
      </label>
    </div>
    <div data-results></div>
  </div>
</section>
</div>`;
    },
    mount(root) {
      const view = $('[data-view]', root);
      const f = this.f;
      const draw = () => {
        const list = filterMembers(f);
        const active = [f.pais, f.area && AREA[f.area] && AREA[f.area].name, f.q && `“${f.q}”`].filter(Boolean);
        $('[data-count]', view).innerHTML = active.length ? esc(active.join(' · ')) : 'Todos los consultores';
        $('[data-results]', view).innerHTML = list.length
          ? `<div class="cgrid">${list.map(ccard).join('')}</div>`
          : `<div class="empty"><h3>Sin resultados con estos filtros</h3><p>Prueba con otra especialidad o país, o pide a Goberna que te proponga perfiles.</p><div style="display:flex;gap:10px;justify-content:center;margin-top:22px"><button class="btn btn--line btn--sm" data-reset>Limpiar filtros</button><button class="btn btn--navy btn--sm" data-lead="">Solicitar un consultor</button></div></div>`;
        const qs = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && !(k === 'orden' && v === 'pais'))).toString();
        history.replaceState(null, '', '#/directorio' + (qs ? '?' + qs : ''));
      };
      let t;
      view.addEventListener('input', (e) => {
        const el = e.target; if (!el.name || !(el.name in f)) return;
        f[el.name] = el.value;
        clearTimeout(t); t = setTimeout(draw, el.name === 'q' ? 160 : 0);
      });
      view.addEventListener('click', (e) => {
        if (e.target.closest('[data-reset]')) {
          Object.assign(f, { q: '', pais: '', area: '', orden: 'pais' });
          $$('.filters select, .filters input, [data-sort]', view).forEach((el) => { el.value = el.name === 'orden' ? 'pais' : ''; });
          draw();
        }
      });
      draw();
    }
  };

  /* ======================================================================
     PERFIL
     ====================================================================== */
  const cvItem = (t, sub, when, extra = '') => `<div class="cv-item"><h4>${esc(t)}</h4>${sub ? `<p>${esc(sub)}</p>` : ''}${when ? `<span class="cv-item__when">${esc(when)}</span>` : ''}${extra}</div>`;

  /* Pestañas laterales del perfil (las mantiene la versión con foto y la versión con carnet) */
  const PTABS = [
    ['formacion', 'Formación', 'cap'],
    ['experiencia', 'Experiencia Profesional', 'briefcase'],
    ['articulos', 'Artículos', 'bookmark'],
    ['ponencias', 'Galería de Ponencias', 'gallery'],
    ['certificados', 'Certificados Obtenidos', 'award'],
    ['comentarios', 'Comentarios', 'chat']
  ];

  const Profile = {
    title: (seg) => { const m = findMember(seg[1]); return m ? m.name : 'Perfil'; },
    tab: 'formacion',
    view: 'carnet',
    render(seg, params) {
      const m = this.m = findMember(seg[1]);
      if (!m) return notFound('No encontramos este perfil.');
      this.tab = 'formacion';
      return `<div data-view="profile">
<div class="pf-bar">
  <div class="container pf-bar__in">
    <div class="crumbs"><a href="#/directorio">${icon('back', 'ico--sm')}</a><a href="#/directorio">Consultores</a><span>/</span><span>${esc(m.name)}</span></div>
  </div>
</div>
<div data-pview>${this.viewHTML()}</div>
<section class="section section--tight"><div class="container">
  <div class="section__head" style="margin-bottom:28px"><div><span class="eyebrow">También en ${esc(m.country)} y en sus áreas</span><h2 class="section-title" style="font-size:26px">Otros consultores de la Red</h2></div><a class="arrow-link" href="#/directorio">Directorio ${icon('arrow')}</a></div>
  <div class="cgrid">${sortMembers(members().filter((x) => x.id !== m.id && (x.country === m.country || x.areas.some((a) => m.areas.includes(a))))).slice(0, 4).map(ccard).join('')}</div>
</div></section>
</div>`;
    },

    viewHTML() { return this.carnetView(); },

    /* Botones: LinkedIn, solicitud a través de Goberna y recomendación */
    contact(m) {
      return `<div class="pcv__contact">
        ${m.linkedin ? `<a class="li-btn" href="${esc(m.linkedin)}" target="_blank" rel="noopener">
          <span class="li-btn__ico">${icon('linkedin')}</span>
          <span class="li-btn__txt"><b>Ver perfil en LinkedIn</b><small>Conectar con ${esc(m.name.split(' ')[0])}</small></span>
          ${icon('arrow')}
        </a>` : ''}
        <button class="btn btn--gold btn--block" data-lead="${esc(m.id)}">${icon('send')}Solicitar a través de Goberna</button>
        <button class="btn btn--line btn--block" data-recommend="${esc(m.id)}">${icon('award')}Recomendar</button>
      </div>`;
    },

    photo(m) { return m.photo ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}">` : `<span aria-hidden="true">${esc(initials(m.name))}</span>`; },

    /* Perfil: carné del consultor, resumen, medallas y pestañas */
    carnetView() {
      const m = this.m; const vig = `31 dic. ${new Date().getFullYear() + 1}`;
      return `<section class="pf-body pf-body--card">
  <div class="container pf-split">
    <aside class="pf-split__left">
      <div class="idcard idcard--${m.level}">
        <div class="idcard__top">
          <div class="idcard__brand">${emblem()}<div><b>GOBERNA</b><small>Red Internacional de Consultores</small></div></div>
          <div class="idcard__photo" data-tone="${tone(m.id)}">${this.photo(m)}${flag(m.country, 'idcard__flag')}</div>
        </div>
        <div class="idcard__body">
          <h1 class="idcard__name">${esc(m.name)}</h1>
          <p class="idcard__role">${esc(m.title)}</p>
          <div class="idcard__medals">${medals(m, { size: 'sm' })}</div>
          <div class="idcard__codek">Código de verificación</div>
          <div class="idcard__code">${esc(m.code)}</div>
          <div class="idcard__dates"><div><span>Miembro desde</span><b>${esc(m.since)}</b></div><div><span>Vigente hasta</span><b>${esc(vig)}</b></div></div>
          <span class="idcard__ok">${icon('seal')}Verificado por GOBERNA</span>
        </div>
      </div>
      <a class="idcard__verify" href="#/verificar/${esc(m.code)}">${icon('search', 'ico--sm')}Verificar este carné</a>
      ${this.contact(m)}
    </aside>
    <div class="pf-split__right">
      <div class="pf-card">
        ${m.alumni ? `<div class="pcv__tags"><span class="pcv__alumni">${icon('cap', 'ico--sm')}Egresado de la Escuela GOBERNA</span></div>` : ''}
        <h2 class="pcv__h pcv__h--lg" style="${m.alumni ? 'margin-top:16px' : ''}">Resumen profesional</h2>
        <p class="pcv__bio">${esc(m.bio)}</p>
        <p class="pcv__where">${esc(m.city)}, ${esc(m.country)}${(m.langs || []).length ? ' · ' + m.langs.map(esc).join(' · ') : ''}</p>
        <div class="pf-spec pf-spec--light"><span class="pf-spec__k">Medallas de especialidad</span><div class="pf-spec__row">${medals(m, { size: 'md', label: true })}</div></div>
        ${this.tabsHTML()}
      </div>
    </div>
  </div>
</section>`;
    },

    tabsHTML() {
      return `<div class="pf-tabs">
        <nav class="pf-tabs__nav" aria-label="Información del perfil">${PTABS.map(([id, l, ic]) => `<button type="button" data-tab="${id}" class="${id === this.tab ? 'is-active' : ''}">${icon(ic)}<span>${l}</span></button>`).join('')}</nav>
        <div class="pf-tabs__panel" data-tabpanel>${this.tabHTML(this.tab)}</div>
      </div>`;
    },

    tabHTML(tab) {
      const m = this.m;
      const empty = (t) => `<p class="muted">${t}</p>`;
      switch (tab) {
        case 'experiencia':
          return (m.exp || []).length ? m.exp.map(([c, o, p]) => cvItem(c, o, p)).join('') : empty('Sin registros.');
        case 'articulos':
          return (m.pubs || []).length ? m.pubs.map(([t, d, a]) => cvItem(t, `Columna en Goberna${AREA[a] ? ' · ' + AREA[a].name : ''}`, fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' }))).join('') : empty('Aún no hay artículos publicados.');
        case 'ponencias':
          return (m.talks || []).length ? `<div class="gal">${m.talks.map(([t, ev, y, city]) => `<figure class="gal__item"><span class="gal__ico">${icon('mic')}</span><figcaption><b>${esc(t)}</b><small>${esc(ev)} · ${esc(y)}${city ? ' · ' + esc(city) : ''}</small></figcaption></figure>`).join('')}</div>` : empty('Aún no hay ponencias registradas.');
        case 'certificados': {
          const list = (m.edu || []).map(([t, i, y]) => [t, i, y]);
          list.push(['Miembro de la Red Internacional de Consultores', `GOBERNA · Código de verificación ${m.code}`, m.since]);
          return `<div class="certs">${list.map(([t, i, y]) => `<div class="cert"><span class="cert__ico">${icon('award')}</span><div><b>${esc(t)}</b><small>${esc(i)}${y ? ' · ' + esc(y) : ''}</small></div></div>`).join('')}</div>`;
        }
        case 'comentarios':
          return (m.comments || []).length ? `<div class="quotes">${m.comments.map(([q, who, org]) => `<blockquote class="quote"><p>“${esc(q)}”</p><footer><b>${esc(who)}</b><small>${esc(org)} · cliente derivado por Goberna</small></footer></blockquote>`).join('')}</div>` : empty('Aún no hay comentarios de clientes.');
        default:
          return (m.edu || []).length ? m.edu.map(([t, i, y]) => cvItem(t, i, y)).join('') : empty('Sin registros.');
      }
    },
    mount(root) {
      const view = $('[data-view]', root);
      if (!this.m) return;
      view.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tab]'); if (!b) return;
        this.tab = b.dataset.tab;
        $$('[data-tab]', view).forEach((x) => x.classList.toggle('is-active', x === b));
        $('[data-tabpanel]', view).innerHTML = this.tabHTML(this.tab);
      });
    }
  };

  /* ======================================================================
     POSTULACIÓN
     ====================================================================== */
  const STEPS = [
    { id: 'plan', label: 'Tu plan', title: 'Elige tu plan', sub: 'Los planes son anuales. Puedes subir de plan más adelante.' },
    { id: 'datos', label: 'Datos y contacto', title: 'Datos personales y de contacto', sub: 'Usaremos estos datos para escribirte y crear tu panel de miembro.' },
    { id: 'formacion', label: 'Formación', title: 'Formación académica', sub: 'Registra tus grados y programas. Los títulos se adjuntan en el paso de documentación.' },
    { id: 'experiencia', label: 'Experiencia', title: 'Experiencia y especialidades', sub: 'Cuéntanos tu trayectoria y elige las especialidades que verás como medallas en tu perfil.' },
    { id: 'campanas', label: 'Campañas', title: 'Campañas realizadas', sub: 'Son lo que más pesa en tu perfil. Incluye enlaces de evidencia siempre que puedas.' },
    { id: 'documentos', label: 'Documentación', title: 'Documentación y referencias', sub: 'GOBERNA contactará a tus referencias durante la verificación.' },
    { id: 'envio', label: 'Firma y pago', title: 'Firma del código de ética y pago del plan', sub: 'Revisa tu información. Después del pago no podrás modificarla.' }
  ];
  const GRADOS = ['Bachiller / Licenciatura', 'Título profesional', 'Especialización / Diplomado', 'Maestría', 'Doctorado', 'Programa Escuela de Gobierno Goberna'];
  const ANIOS = ['Menos de 2', '2 – 4', '5 – 9', '10 – 14', '15 o más'];
  const TIPO_ELECCION = ['Presidencial', 'Legislativa / Parlamentaria', 'Regional / Estatal / Provincial', 'Municipal / Local', 'Consulta / Referéndum', 'Interna partidaria', 'Gobierno / Institucional (no electoral)'];
  const RESULTADOS = ['Ganada', 'Perdida', 'En curso', 'No aplica'];
  const blankEdu = () => ({ grado: '', titulo: '', institucion: '', anio: '' });
  const blankCamp = () => ({ cliente: '', tipo: '', pais: '', anio: '', rol: '', resultado: '', evidencia: '' });
  const blankRef = () => ({ nombre: '', cargo: '', contacto: '' });
  const newDraft = () => ({
    step: 0, maxStep: 0, plan: '',
    nombre: '', apellidos: '', email: '', telefono: '', pais: '', ciudad: '', nacionalidad: '', linkedin: '', web: '',
    formacion: [blankEdu()], certificaciones: '',
    anios: '', cargo: '', organizacion: '', areas: [], idiomas: '', resumen: '', motivacion: '', produccion: '',
    sinCampanas: false, campanas: [blankCamp()],
    docs: {}, referencias: [blankRef(), blankRef()],
    etica: false, veracidad: false, datos: false, pago: 'tarjeta'
  });

  function validateStep(i, d) {
    const e = {};
    const req = (p, msg = 'Campo obligatorio') => { const v = getPath(d, p); if (v == null || String(v).trim() === '') e[p] = msg; };
    switch (STEPS[i].id) {
      case 'plan':
        if (!d.plan || !TIER[d.plan]) e.plan = 'Elige un plan para continuar';
        break;
      case 'datos':
        ['nombre', 'apellidos', 'telefono', 'pais', 'ciudad', 'nacionalidad'].forEach((p) => req(p));
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = 'Ingresa un correo válido';
        if (d.linkedin && !/^https?:\/\/\S+$/i.test(d.linkedin.trim())) e.linkedin = 'Incluya la dirección completa (https://…)';
        break;
      case 'formacion':
        d.formacion.forEach((f, k) => ['grado', 'titulo', 'institucion', 'anio'].forEach((p) => req(`formacion.${k}.${p}`)));
        d.formacion.forEach((f, k) => { if (f.anio && !/^(19|20)\d{2}$/.test(String(f.anio).trim())) e[`formacion.${k}.anio`] = 'Año de 4 dígitos'; });
        break;
      case 'experiencia':
        ['anios', 'cargo', 'idiomas'].forEach((p) => req(p));
        if (!d.areas.length) e.areas = 'Selecciona al menos una especialidad';
        if (d.areas.length > 3) e.areas = 'Selecciona como máximo tres especialidades';
        if (d.resumen.trim().length < 150) e.resumen = `Mínimo 150 caracteres (lleva ${d.resumen.trim().length})`;
        if (d.motivacion.trim().length < 80) e.motivacion = `Mínimo 80 caracteres (lleva ${d.motivacion.trim().length})`;
        break;
      case 'campanas':
        d.campanas.forEach((c, k) => ['cliente', 'tipo', 'pais', 'anio', 'rol', 'resultado'].forEach((p) => req(`campanas.${k}.${p}`)));
        d.campanas.forEach((c, k) => { if (c.evidencia && !/^https?:\/\/\S+$/i.test(c.evidencia.trim())) e[`campanas.${k}.evidencia`] = 'Usa un enlace completo (https://…)'; });
        break;
      case 'documentos': {
        if (!d.docs.cv) e['docs.cv'] = 'Adjunta tu CV documentado';
        d.referencias.slice(0, 2).forEach((r, k) => ['nombre', 'cargo', 'contacto'].forEach((p) => req(`referencias.${k}.${p}`)));
        break;
      }
      case 'envio':
        ['etica', 'veracidad', 'datos'].forEach((p) => { if (!d[p]) e[p] = 'Debes aceptar para continuar'; });
        if (!d.pago) e.pago = 'Elige un método de pago';
        break;
    }
    return e;
  }

  /* Crea el miembro, su código de verificación y la sesión del portal al pagar el plan */
  function activateMember(app, plan) {
    if (!app.code) {
      const yy = String(new Date().getFullYear()).slice(2);
      const used = new Set(members().map((x) => x.code).concat(applications().map((x) => x.code).filter(Boolean)));
      let code; do { code = `${yy}GOV${String(Math.floor(10000 + Math.random() * 89999))}`; } while (used.has(code));
      app.code = code;
    }
    const m = {
      id: 'm-' + app.id.toLowerCase(), code: app.code, name: `${app.nombre} ${app.apellidos}`.trim(),
      country: app.pais, city: app.ciudad, nat: app.nacionalidad, level: plan, title: app.cargo || 'Consultor político',
      since: new Date().getFullYear(), areas: app.areas || [], langs: String(app.idiomas || '').split(',').map((x) => x.trim()).filter(Boolean),
      skills: [], bio: app.resumen, edu: (app.formacion || []).map((f) => [f.titulo || f.grado, f.institucion, f.anio]), photo: appPhoto(app),
      linkedin: app.linkedin || '', alumni: (app.formacion || []).some((f) => f.grado === 'Programa Escuela de Gobierno Goberna'),
      exp: app.cargo ? [[app.cargo, app.organizacion || 'Independiente', 'Actual']] : [],
      camp: (app.campanas || []).map((c) => [c.cliente, c.tipo || '', c.pais, c.anio, c.rol, RESULT_FROM_FORM[c.resultado] || 'wip']),
      pubs: []
    };
    const admitted = store.get('admitted', []).filter((x) => x.id !== m.id); admitted.push(m); store.set('admitted', admitted);
    app.status = 'admitida'; app.activated = { plan, billing: 'anual', date: todayISO() }; saveApplication(app);
    store.set('session', { memberId: m.id, plan, billing: 'anual', since: todayISO() });
    return m;
  }

  const Apply = {
    title: 'Sé parte de la RIC',
    render(seg, params) {
      this.d = Object.assign(newDraft(), store.get('draft', {}));
      const want = params && params.get('plan');
      if (want && TIER[want]) { this.d.plan = want; if (this.d.step === 0) this.d.maxStep = Math.max(this.d.maxStep, 0); store.set('draft', this.d); }
      this.e = {};
      return `<div data-view="apply">
<section class="phead on-dark" style="padding:56px 0 52px">
  <div class="container">
    <div class="crumbs"><a href="#/">La Red</a><span>/</span><span>Sé parte de la RIC</span></div>
    <h1>Sé parte de la RIC</h1>
    <p class="lead">Elige tu plan, cuéntanos tu trayectoria, firma el código de ética y paga. Tu avance se guarda automáticamente en este dispositivo.</p>
  </div>
</section>
<div class="container"><div data-apply-host></div></div>
</div>`;
    },
    layout() {
      const d = this.d; const i = d.step;
      const pl = d.plan ? TIER[d.plan] : null;
      return `<div class="apply">
  <aside class="apply__aside">
    <nav class="stepper" aria-label="Pasos de la postulación">
      ${STEPS.map((s, k) => `<button type="button" data-act="goto" data-i="${k}" class="${k === i ? 'is-current' : ''} ${k < i || k <= d.maxStep && k !== i ? 'is-done' : ''}" ${k > d.maxStep ? 'disabled' : ''}><span class="stepper__n">${k < i || (k <= d.maxStep && k !== i) ? '✓' : k + 1}</span><span>${s.label}</span></button>`).join('')}
    </nav>
    <div class="summary-box">
      <div class="k">Tu plan</div>
      <div class="v">${pl ? usd(pl.price) : '—'}</div>
      <p>${pl ? esc(pl.name) + ' · pago anual' : 'Elige tu plan para ver el precio'}</p>
      <hr>
      <div class="k">Después de pagar</div>
      <p style="margin-top:8px">Recibirás por correo el acceso a tu panel de miembro.</p>
    </div>
    <div class="save-note" data-saved>${icon('check')}Borrador guardado automáticamente</div>
    <div class="demo-box">
      <div class="demo-box__k">${icon('doc', 'ico--sm')}Versión de prueba</div>
      <p>Completa el formulario con datos ficticios para recorrerlo, o descarga un expediente de ejemplo.</p>
      <button type="button" class="btn btn--navy btn--sm" data-act="demo">${icon('pen', 'ico--sm')}Completar con datos de prueba</button>
      <a class="btn btn--line btn--sm" href="muestras/Expediente_RIC-27-0421.pdf" download="Expediente_RIC_ejemplo.pdf">${icon('upload', 'ico--sm')}Descargar PDF de prueba</a>
    </div>
  </aside>
  <div class="panel" data-panel>${this.stepHTML()}</div>
</div>`;
    },
    field(path, label, o = {}) {
      const d = this.d; const E = this.e;
      const v = getPath(d, path) ?? '';
      const err = E[path];
      const id = 'f-' + path.replace(/\./g, '-');
      const attrs = `name="${path}" id="${id}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.max ? `maxlength="${o.max}"` : ''} ${o.auto ? `autocomplete="${o.auto}"` : ''} ${o.inputmode ? `inputmode="${o.inputmode}"` : ''}`;
      let ctl;
      if (o.options) {
        ctl = `<select ${attrs}><option value="">${o.ph || 'Selecciona…'}</option>${o.options.map((x) => { const [val, lab] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select>`;
      } else if (o.rows) {
        ctl = `<textarea ${attrs} rows="${o.rows}">${esc(v)}</textarea>`;
      } else {
        ctl = `<input type="${o.type || 'text'}" ${attrs} value="${esc(v)}">`;
      }
      return `<label class="field ${o.full ? 'field--full' : ''} ${err ? 'is-invalid' : ''}" for="${id}">
        <span class="field__label">${label}${o.req ? ' <i>*</i>' : ''}</span>${ctl}
        ${o.count ? `<span class="field__count" data-count="${path}" data-min="${o.count}">${String(v).trim().length} / mínimo ${o.count}</span>` : ''}
        ${o.hint ? `<span class="field__hint">${o.hint}</span>` : ''}
        <span class="field__err">${esc(err || '')}</span>
      </label>`;
    },
    drop(key, title, sub, { multiple = false, accept = '.pdf,.doc,.docx', req = false } = {}) {
      const v = this.d.docs[key];
      const done = multiple ? (v || []).length > 0 : !!v;
      const err = this.e['docs.' + key];
      const list = multiple && done ? `<div class="file-list">${v.map((f, k) => `<span class="chip">${icon('doc', 'ico--sm')}${esc(f.name)} · ${fileSize(f.size)}<button type="button" class="icon-btn" style="padding:0 0 0 4px" data-act="rm-file" data-key="${key}" data-i="${k}" aria-label="Quitar">${icon('close', 'ico--sm')}</button></span>`).join('')}</div>` : '';
      return `<div class="field field--full ${err ? 'is-invalid' : ''}">
        <span class="field__label">${title}${req ? ' <i>*</i>' : ''}</span>
        <label class="drop ${done && !multiple ? 'is-done' : ''} ${err ? 'is-invalid' : ''}">
          <input type="file" data-file="${key}" accept="${accept}" ${multiple ? 'multiple' : ''}>
          <span class="drop__ico ${v && v.src ? 'drop__ico--img' : ''}">${v && v.src ? `<img src="${esc(v.src)}" alt="">` : icon(done && !multiple ? 'check' : 'upload')}</span>
          <span><span class="drop__t">${done && !multiple ? esc(v.name) : multiple && done ? 'Añadir más archivos' : 'Selecciona o arrastra el archivo'}</span><span class="drop__s">${done && !multiple ? fileSize(v.size) + ' · haz clic para reemplazar' : esc(sub)}</span></span>
        </label>${list}
        <span class="field__err">${esc(err || '')}</span>
      </div>`;
    },
    stepHTML() {
      const d = this.d; const E = this.e; const i = d.step; const s = STEPS[i];
      const F = this.field.bind(this);
      let body = '';
      switch (s.id) {
        case 'plan':
          body = `<div class="choices choices--plans">${D.tiers.map((t) => `<label class="choice"><input type="radio" name="plan" value="${t.id}" ${d.plan === t.id ? 'checked' : ''}><span class="choice__box"><span class="choice__top"><span class="choice__title">${esc(t.name)}</span><span class="choice__radio"></span></span><span class="choice__price">${usd(t.price)}<small>al año</small></span><span class="choice__desc">${esc(t.desc)}</span></span></label>`).join('')}</div>
          ${E.plan ? `<p class="field__err" style="display:block;margin-top:12px">${esc(E.plan)}</p>` : ''}
          <div class="subhead" style="margin-top:36px">Antes de empezar, ten a mano</div>
          <ul class="benefit-list">
            <li>${icon('doc')}CV documentado en PDF o Word (máx. 10 MB).</li>
            <li>${icon('award')}Títulos y certificados escaneados.</li>
            <li>${icon('chart')}Detalle de las campañas en que participaste: cargo en disputa, año, rol y resultado.</li>
            <li>${icon('users')}Datos de contacto de dos referencias profesionales.</li>
          </ul>`;
          break;
        case 'datos':
          body = `<div class="fgrid">
            ${F('nombre', 'Nombres', { req: true, auto: 'given-name' })}
            ${F('apellidos', 'Apellidos', { req: true, auto: 'family-name' })}
            ${F('email', 'Correo electrónico', { req: true, type: 'email', auto: 'email', ph: 'nombre@dominio.com' })}
            ${F('telefono', 'Teléfono / WhatsApp', { req: true, type: 'tel', auto: 'tel', ph: '+51 999 999 999', hint: 'Incluye el código de país.' })}
            ${F('pais', 'País de residencia', { req: true, options: COUNTRY_LIST })}
            ${F('ciudad', 'Ciudad de residencia', { req: true, auto: 'address-level2' })}
            ${F('nacionalidad', 'Nacionalidad', { req: true, ph: 'Ej.: Peruana' })}
            ${F('linkedin', 'Perfil de LinkedIn', { type: 'url', ph: 'https://www.linkedin.com/in/…' })}
            ${F('web', 'Sitio web o portafolio', { type: 'url', ph: 'https://…', full: true })}
          </div>`;
          break;
        case 'formacion':
          body = d.formacion.map((f, k) => `<div class="repeat">
              <div class="repeat__head"><span>Grado ${k + 1}</span>${d.formacion.length > 1 ? `<button type="button" class="icon-btn" data-act="rm" data-list="formacion" data-i="${k}">${icon('trash', 'ico--sm')}Quitar</button>` : ''}</div>
              <div class="fgrid">
                ${F(`formacion.${k}.grado`, 'Nivel', { req: true, options: GRADOS })}
                ${F(`formacion.${k}.titulo`, 'Título o programa', { req: true, ph: 'Ej.: Maestría en Comunicación Política' })}
                ${F(`formacion.${k}.institucion`, 'Institución', { req: true })}
                ${F(`formacion.${k}.anio`, 'Año de egreso', { req: true, inputmode: 'numeric', max: 4, ph: 'AAAA' })}
              </div></div>`).join('') +
            (d.formacion.length < 6 ? `<button type="button" class="add-btn" data-act="add" data-list="formacion">${icon('plus')}Añadir otro grado</button>` : '') +
            `<div style="margin-top:26px" class="fgrid">${F('certificaciones', 'Certificaciones y cursos relevantes', { rows: 3, full: true, ph: 'Un curso o certificación por línea', hint: 'Opcional. Incluye los programas de la Escuela de Gobierno Goberna.' })}</div>`;
          break;
        case 'experiencia':
          body = `<div class="fgrid">
            ${F('anios', 'Años de experiencia en consultoría política', { req: true, options: ANIOS })}
            ${F('cargo', 'Cargo o rol actual', { req: true, ph: 'Ej.: Estratega de campañas' })}
            ${F('organizacion', 'Organización actual', { ph: 'Consultora, institución o independiente' })}
            ${F('idiomas', 'Idiomas y nivel', { req: true, ph: 'Español (nativo), Inglés (avanzado)' })}
          </div>
          <div class="subhead">Especialidades que verás como medallas en tu perfil <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">· hasta tres</span></div>
          <div class="toggle-chips" role="group" aria-label="Áreas de especialización">${D.areas.map((a) => `<button type="button" class="tchip ${d.areas.includes(a.id) ? 'is-on' : ''}" data-act="area" data-id="${a.id}" aria-pressed="${d.areas.includes(a.id)}">${esc(a.name)}</button>`).join('')}</div>
          ${E.areas ? `<p class="field__err" style="display:block;margin-top:10px">${esc(E.areas)}</p>` : ''}
          <div class="fgrid" style="margin-top:28px">
            ${F('resumen', 'Resumen de trayectoria', { req: true, rows: 6, full: true, count: 150, ph: 'Cargos, responsabilidades, logros y el tipo de clientes con que has trabajado.' })}
            ${F('motivacion', '¿Por qué quieres integrar la RIC?', { req: true, rows: 4, full: true, count: 80 })}
            ${F('produccion', 'Producción intelectual', { rows: 3, full: true, ph: 'Artículos, libros, docencia o ponencias (opcional)' })}
          </div>`;
          break;
        case 'campanas':
          body = `<div class="notice" style="margin-bottom:22px">${icon('lock')}<div>Esta información es solo para GOBERNA y no se publica en tu perfil.</div></div>` +
            d.campanas.map((c, k) => `<div class="repeat">
                <div class="repeat__head"><span>Campaña ${k + 1}</span>${d.campanas.length > 1 ? `<button type="button" class="icon-btn" data-act="rm" data-list="campanas" data-i="${k}">${icon('trash', 'ico--sm')}Quitar</button>` : ''}</div>
                <div class="fgrid">
                  ${F(`campanas.${k}.cliente`, 'Cargo en disputa o encargo', { req: true, ph: 'Ej.: Alcaldía de Arequipa' })}
                  ${F(`campanas.${k}.tipo`, 'Tipo', { req: true, options: TIPO_ELECCION })}
                  ${F(`campanas.${k}.pais`, 'País', { req: true, options: COUNTRY_LIST })}
                  ${F(`campanas.${k}.anio`, 'Año', { req: true, inputmode: 'numeric', max: 4, ph: 'AAAA' })}
                  ${F(`campanas.${k}.rol`, 'Tu rol', { req: true, ph: 'Ej.: Director de estrategia' })}
                  ${F(`campanas.${k}.resultado`, 'Resultado', { req: true, options: RESULTADOS })}
                  ${F(`campanas.${k}.evidencia`, 'Enlace de evidencia', { type: 'url', full: true, ph: 'Nota de prensa, resultado oficial, publicación…', hint: 'Opcional, pero acelera la verificación.' })}
                </div></div>`).join('') +
            (d.campanas.length < 10 ? `<button type="button" class="add-btn" data-act="add" data-list="campanas">${icon('plus')}Añadir otra campaña</button>` : '');
          break;
        case 'documentos':
          body = `<div class="fgrid">
            ${this.drop('cv', 'CV documentado', 'PDF o Word, máx. 10 MB. Trayectoria, cargos y campañas.', { req: true })}
            ${this.drop('titulos', 'Títulos y certificados', 'Puedes adjuntar varios archivos (PDF o imagen).', { multiple: true, accept: '.pdf,.jpg,.jpeg,.png' })}
            ${this.drop('foto', 'Fotografía profesional', 'JPG o PNG, fondo neutro. Se usará en tu perfil.', { accept: '.jpg,.jpeg,.png' })}
          </div>
          <div class="subhead">Referencias profesionales</div>
          ${d.referencias.map((r, k) => `<div class="repeat"><div class="repeat__head"><span>Referencia ${k + 1}</span></div>
            <div class="fgrid fgrid--3">
              ${F(`referencias.${k}.nombre`, 'Nombre completo', { req: true })}
              ${F(`referencias.${k}.cargo`, 'Cargo / relación', { req: true, ph: 'Ej.: Excandidato a alcalde' })}
              ${F(`referencias.${k}.contacto`, 'Correo o teléfono', { req: true })}
            </div></div>`).join('')}
          <div class="notice" style="margin-top:20px">${icon('lock')}<div>Tus documentos solo los revisa el equipo de verificación de GOBERNA. <span class="muted">En este prototipo se registra el nombre del archivo; la carga al servidor se habilita al conectar el backend.</span></div></div>`;
          break;
        case 'envio': {
          const pl = d.plan ? TIER[d.plan] : null;
          const row = (k, v) => `<dt>${k}</dt><dd>${v || '<span class="muted">—</span>'}</dd>`;
          const block = (stepIdx, title, inner) => `<div class="review__block"><div class="review__head"><h4>${title}</h4><button type="button" class="btn btn--text small" data-act="goto" data-i="${stepIdx}">Editar</button></div><dl>${inner}</dl></div>`;
          body = `<div class="review">
            ${block(0, 'Plan', row('Plan', pl ? esc(pl.name) + ' · ' + usd(pl.price) + ' al año' : ''))}
            ${block(1, 'Datos y contacto', row('Nombre', esc(`${d.nombre} ${d.apellidos}`.trim())) + row('Correo', esc(d.email)) + row('Teléfono', esc(d.telefono)) + row('Residencia', esc([d.ciudad, d.pais].filter(Boolean).join(', '))) + row('Nacionalidad', esc(d.nacionalidad)))}
            ${block(2, 'Formación', row('Grados', d.formacion.filter((f) => f.titulo).map((f) => `${esc(f.titulo)} · ${esc(f.institucion)} (${esc(f.anio)})`).join('<br>')))}
            ${block(3, 'Experiencia', row('Experiencia', esc(d.anios ? d.anios + ' años' : '')) + row('Cargo actual', esc([d.cargo, d.organizacion].filter(Boolean).join(' · '))) + row('Medallas', d.areas.map((a) => esc(AREA[a].name)).join('<br>')))}
            ${block(4, 'Campañas', row('Registradas', d.campanas.filter((c) => c.cliente).map((c) => `${esc(c.cliente)} · ${esc(c.anio)} · ${esc(c.resultado)}`).join('<br>')))}
            ${block(5, 'Documentación', row('CV', d.docs.cv ? esc(d.docs.cv.name) : '') + row('Títulos', (d.docs.titulos || []).map((f) => esc(f.name)).join('<br>')) + row('Referencias', d.referencias.filter((r) => r.nombre).map((r) => esc(r.nombre)).join('<br>')))}
          </div>
          <div class="subhead">Firma y declaraciones</div>
          <div style="display:grid;gap:14px">
            <label class="check ${E.etica ? 'is-invalid' : ''}"><input type="checkbox" name="etica" ${d.etica ? 'checked' : ''}><span>Firmo y me comprometo a cumplir el código de ética de la RIC: confidencialidad, ética y exclusividad. <button type="button" class="link-btn" data-code>Leer el código completo</button></span></label>
            <label class="check ${E.veracidad ? 'is-invalid' : ''}"><input type="checkbox" name="veracidad" ${d.veracidad ? 'checked' : ''}><span>Declaro bajo juramento que la información y los documentos presentados son verdaderos y autorizo su verificación.</span></label>
            <label class="check ${E.datos ? 'is-invalid' : ''}"><input type="checkbox" name="datos" ${d.datos ? 'checked' : ''}><span>Autorizo el tratamiento de mis datos personales para crear mi perfil y mi cuenta de miembro.</span></label>
          </div>
          <div class="subhead">Método de pago</div>
          <div class="choices choices--3 choices--compact">
            ${[['tarjeta', 'Tarjeta', 'Crédito o débito, pasarela segura'], ['paypal', 'PayPal', 'Cuenta PayPal o tarjeta'], ['transferencia', 'Transferencia', 'Validación manual en 48 h']].map(([v, t, sub]) => `<label class="choice"><input type="radio" name="pago" value="${v}" ${d.pago === v ? 'checked' : ''}><span class="choice__box"><span class="choice__top"><span class="choice__title">${t}</span><span class="choice__radio"></span></span><span class="choice__desc" style="margin-top:6px">${sub}</span></span></label>`).join('')}
          </div>
          <div class="pay-total"><span>${pl ? esc(pl.name) : ''} · pago anual<br><span style="font-size:12.5px;opacity:.7">Se renueva cada año</span></span><b>${pl ? usd(pl.price) : '—'}</b></div>`;
          break;
        }
      }
      const pct = Math.round((i / (STEPS.length - 1)) * 100);
      const last = i === STEPS.length - 1;
      return `<div class="progress"><span style="width:${pct}%"></span></div>
        <div class="panel__head"><div class="step-k">Paso ${i + 1} de ${STEPS.length}</div><h2>${s.title}</h2><p>${s.sub}</p></div>
        <div class="panel__body">${body}</div>
        <div class="panel__foot">
          ${i > 0 ? `<button type="button" class="btn btn--line" data-act="prev">${icon('back')}Anterior</button>` : `<button type="button" class="btn btn--text small" data-act="reset">Descartar borrador</button>`}
          ${last ? `<div class="panel__foot-end"><button type="button" class="btn btn--gold" data-act="submit">${icon('lock')}Firmar y pagar ${d.plan ? usd(TIER[d.plan].price) : ''}</button><span class="apply__after">Recibirás por correo el acceso a tu panel de miembro.</span></div>` : `<button type="button" class="btn btn--navy" data-act="next">Continuar${icon('arrow')}</button>`}
        </div>`;
    },
    renderAll(scroll) {
      $('[data-apply-host]').innerHTML = this.layout();
      if (scroll) {
        const top = $('[data-apply-host]').getBoundingClientRect().top + window.scrollY - 90;
        if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
      }
    },
    save() {
      store.set('draft', this.d);
      const n = $('[data-saved]'); if (n) { n.style.opacity = .4; setTimeout(() => { n.style.opacity = 1; }, 180); }
    },
    focusFirstError() {
      const el = $('.field.is-invalid input, .field.is-invalid select, .field.is-invalid textarea, .check.is-invalid input, .field.is-invalid .drop');
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (el.focus) setTimeout(() => el.focus({ preventScroll: true }), 300); }
    },
    go(to) {
      const d = this.d;
      if (to > d.step) {
        const e = validateStep(d.step, d);
        if (Object.keys(e).length) { this.e = e; this.renderAll(); this.focusFirstError(); toast('Revisa los campos marcados'); return; }
      }
      this.e = {};
      d.step = Math.max(0, Math.min(STEPS.length - 1, to));
      d.maxStep = Math.max(d.maxStep, d.step);
      this.save(); this.renderAll(true);
    },
    async submit(btn) {
      const d = this.d;
      for (let k = 0; k < STEPS.length; k++) {
        const e = validateStep(k, d);
        if (Object.keys(e).length) {
          this.e = e; d.step = k; this.save(); this.renderAll(k !== STEPS.length - 1);
          this.focusFirstError(); toast(`Completa la sección «${STEPS[k].label}»`); return;
        }
      }
      btn.classList.add('is-loading'); btn.innerHTML = 'Procesando pago';
      await sleep(1500);
      const pl = TIER[d.plan];
      const existing = new Set(applications().map((a) => a.id));
      let id; do { id = `RIC-${String(new Date().getFullYear()).slice(2)}-${String(Math.floor(1000 + Math.random() * 9000))}`; } while (existing.has(id));
      const app = {
        id, own: true, createdAt: todayISO(), status: 'admitida', type: d.plan, fee: pl.price, payment: d.pago,
        nombre: d.nombre.trim(), apellidos: d.apellidos.trim(), email: d.email.trim(), telefono: d.telefono, pais: d.pais, ciudad: d.ciudad, nacionalidad: d.nacionalidad,
        linkedin: d.linkedin, web: d.web, anios: d.anios, cargo: d.cargo, organizacion: d.organizacion, areas: d.areas, idiomas: d.idiomas,
        resumen: d.resumen, motivacion: d.motivacion, produccion: d.produccion, certificaciones: d.certificaciones,
        formacion: d.formacion, campanas: d.campanas,
        referencias: d.referencias.filter((r) => r.nombre), docs: d.docs, scores: null
      };
      saveApplication(app);
      const m = activateMember(app, d.plan);
      store.del('draft'); store.set('lastApp', app.id);
      $('[data-apply-host]').innerHTML = this.successHTML(app, m);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    successHTML(app, m) {
      const pl = TIER[app.type];
      return `<div style="padding:56px 0 104px"><div class="panel success reveal">
        ${emblem()}
        <h2>¡Bienvenido a la RIC!</h2>
        <span class="success__k">Tu código de verificación</span>
        <span class="success__id">${esc(m.code)}</span>
        <p>Gracias, ${esc(app.nombre)}. Confirmamos el pago de ${usd(app.fee)} de tu plan ${esc(pl.name)} y enviamos el comprobante a <b>${esc(app.email)}</b>. Recibirás por correo el acceso a tu panel de miembro.</p>
        <div class="next-steps">
          <div><b>Tu perfil</b><span>Se publica en el directorio con tus medallas de especialidad.</span></div>
          <div><b>Tu carné</b><span>Con tu código de verificación, cualquier cliente comprueba que eres miembro.</span></div>
          <div><b>Tu panel</b><span>Publica tus columnas y consulta tus beneficios desde el panel de miembro.</span></div>
        </div>
        <div class="success__actions">
          <a class="btn btn--navy" href="#/portal">Ir a mi panel ${icon('arrow')}</a>
          <a class="btn btn--line" href="#/consultor/${esc(m.id)}">Ver mi perfil</a>
        </div>
      </div></div>`;
    },
    handleFile(input) {
      const key = input.dataset.file;
      const files = Array.from(input.files || []);
      if (!files.length) return;
      if (files.some((f) => f.size > 10 * 1048576)) { toast('Cada archivo debe pesar menos de 10 MB'); input.value = ''; return; }
      const meta = files.map((f) => ({ name: f.name, size: f.size }));
      if (key === 'foto') {
        readPhoto(files[0]).then((src) => {
          this.d.docs.foto = Object.assign(meta[0], { src });
          this.save(); this.renderAll();
        }).catch(() => toast('No se pudo leer la imagen. Use un JPG o PNG.'));
        return;
      }
      this.d.docs[key] = input.multiple ? (this.d.docs[key] || []).concat(meta) : meta[0];
      delete this.e['docs.' + key];
      this.save(); this.renderAll();
    },
    mount(root) {
      const view = $('[data-view]', root);
      this.renderAll();
      view.addEventListener('input', (e) => {
        const t = e.target;
        if (!t.name || t.type === 'file' || !view.contains(t) || !t.closest('[data-panel]')) return;
        const v = t.type === 'checkbox' ? t.checked : t.value;
        setPath(this.d, t.name, v);
        delete this.e[t.name];
        const wrap = t.closest('.field, .check'); if (wrap) wrap.classList.remove('is-invalid');
        const counter = $(`[data-count="${t.name}"]`, view);
        if (counter) counter.textContent = `${String(v).trim().length} / mínimo ${counter.dataset.min}`;
        this.save();
        if (t.name === 'plan' || t.name === 'pago') this.renderAll();
      });
      view.addEventListener('change', (e) => { if (e.target.type === 'file') this.handleFile(e.target); });
      view.addEventListener('dragover', (e) => { const z = e.target.closest('.drop'); if (z) z.classList.add('is-over'); });
      view.addEventListener('dragleave', (e) => { const z = e.target.closest('.drop'); if (z) z.classList.remove('is-over'); });
      view.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act]'); if (!b || !view.contains(b)) return;
        const d = this.d; const act = b.dataset.act;
        if (act === 'next') this.go(d.step + 1);
        else if (act === 'prev') this.go(d.step - 1);
        else if (act === 'goto') { const k = +b.dataset.i; if (k <= d.maxStep) this.go(k); }
        else if (act === 'add') { d[b.dataset.list].push(b.dataset.list === 'formacion' ? blankEdu() : blankCamp()); this.save(); this.renderAll(); }
        else if (act === 'rm') { d[b.dataset.list].splice(+b.dataset.i, 1); this.e = {}; this.save(); this.renderAll(); }
        else if (act === 'rm-file') { e.preventDefault(); d.docs[b.dataset.key].splice(+b.dataset.i, 1); this.save(); this.renderAll(); }
        else if (act === 'area') {
          const id = b.dataset.id; const on = d.areas.includes(id);
          if (!on && d.areas.length >= 3) { toast('Puedes seleccionar como máximo tres especialidades'); return; }
          d.areas = on ? d.areas.filter((x) => x !== id) : d.areas.concat(id);
          b.classList.toggle('is-on', !on); b.setAttribute('aria-pressed', String(!on));
          delete this.e.areas; this.save();
        }
        else if (act === 'reset') { if (confirm('¿Descartar el borrador y empezar de nuevo?')) { store.del('draft'); this.d = newDraft(); this.e = {}; this.renderAll(); } }
        else if (act === 'submit') this.submit(b);
        else if (act === 'demo') {
          const s = JSON.parse(JSON.stringify(D.sampleApplications.find((x) => x.id === 'RIC-27-0421')));
          ['id', 'createdAt', 'status', 'fee', 'payment', 'scores'].forEach((k) => delete s[k]);
          const last = STEPS.length - 1;
          this.d = Object.assign(newDraft(), s, { step: last, maxStep: last, plan: d.plan || 'internacional', veracidad: true, etica: true, datos: true, pago: 'tarjeta' });
          this.e = {}; this.save(); this.renderAll(true);
          toast('Formulario completado con datos de prueba. Revisa cada paso o envía.');
        }
      });
    }
  };

  /* ======================================================================
     SEGUIMIENTO DE POSTULACIÓN
     ====================================================================== */
  const STAGES = [
    ['recibida', 'Recibida', 'Pago confirmado y expediente abierto'],
    ['verificacion', 'Verificación', 'Documentos y referencias'],
    ['evaluacion', 'Evaluación', 'Revisión del expediente'],
    ['entrevista', 'Entrevista', 'Comité de Admisión'],
    ['decision', 'Decisión', 'Resultado y credencial']
  ];
  const STATUS_LABEL = { recibida: ['Recibida', 'info'], verificacion: ['En verificación', 'info'], evaluacion: ['En evaluación', 'warn'], entrevista: ['Entrevista', 'warn'], admitida: ['Admitida', 'ok'], no_admitida: ['No admitida', 'err'] };
  const stageIndex = (s) => ({ recibida: 0, verificacion: 1, evaluacion: 2, entrevista: 3, admitida: 4, no_admitida: 4 }[s] ?? 0);
  const statusPill = (s) => { const [l, c] = STATUS_LABEL[s] || [s, 'muted']; return `<span class="status status--${c}">${l}</span>`; };
  const Tracking = {
    title: 'Seguimiento de postulación',
    billing: 'mensual', plan: 'internacional',
    render(seg) {
      const id = seg[1] || '';
      const app = this.app = id ? findApplication(id) : null;
      if (!app) {
        const own = applications().filter((a) => a.own);
        return `<div data-view="tracking">
<section class="phead on-dark"><div class="container container--narrow">
  <div class="crumbs"><a href="#/">La Red</a><span>/</span><span>Seguimiento</span></div>
  <h1>Seguimiento de postulación</h1>
  <p class="lead">Ingrese el número de postulación que recibió al enviar su expediente.</p>
</div></section>
<section class="section section--tight"><div class="container container--narrow">
  ${id ? `<div class="notice notice--warn" style="margin-bottom:20px">${icon('search')}<div>No encontramos la postulación <b>${esc(id)}</b>. Revise el número e intente nuevamente.</div></div>` : ''}
  <form class="panel" style="padding:28px" data-lookup>
    <div class="fgrid" style="grid-template-columns:1fr auto;align-items:end">
      <label class="field"><span class="field__label">Número de postulación</span><input name="id" placeholder="RIC-27-0000" required style="text-transform:uppercase"></label>
      <button class="btn btn--navy">Consultar</button>
    </div>
  </form>
  ${own.length ? `<div class="subhead" style="margin-top:40px">Postulaciones enviadas desde este dispositivo</div>
  <div class="table-wrap"><table class="table"><tbody>${own.map((a) => `<tr class="is-click" data-go="#/seguimiento/${esc(a.id)}"><td><b>${esc(a.id)}</b></td><td>${esc(a.nombre)} ${esc(a.apellidos)}</td><td>${fmtDate(a.createdAt, { day: 'numeric', month: 'short' })}</td><td>${statusPill(a.status)}</td></tr>`).join('')}</tbody></table></div>` : ''}
</div></section></div>`;
      }
      const si = stageIndex(app.status);
      const total = scoreTotal(app.scores);
      const msg = {
        recibida: ['Expediente recibido', 'Su pago fue confirmado. El equipo de verificación revisará sus documentos en los próximos 5 días hábiles.'],
        verificacion: ['Verificación en curso', 'Estamos validando sus títulos y contactando a sus referencias.'],
        evaluacion: ['Evaluación en curso', 'El Comité está revisando su expediente.'],
        entrevista: ['Entrevista con el Comité', 'Su expediente superó la evaluación preliminar. Recibirá por correo la invitación a la entrevista.'],
        admitida: ['Ha sido admitido en la Red', `Felicitaciones. Su código de verificación es ${app.code || ''}. Active su membresía para publicar su perfil y acceder al portal.`],
        no_admitida: ['Postulación no admitida', 'En esta convocatoria su expediente no alcanzó el umbral de admisión. Puede volver a postular en una próxima cohorte.']
      }[app.status];
      return `<div data-view="tracking">
<section class="phead on-dark"><div class="container">
  <div class="crumbs"><a href="#/seguimiento">Seguimiento</a><span>/</span><span>${esc(app.id)}</span></div>
  <h1>${esc(app.nombre)} ${esc(app.apellidos)}</h1>
  <p class="lead">Postulación ${esc(app.id)} · ${esc(D.fees[app.type] ? D.fees[app.type].label : (TIER[app.type] || {}).name || '')} · enviada el ${fmtDate(app.createdAt)}</p>
  <a class="btn btn--gold" style="margin-top:24px" href="#/expediente/${esc(app.id)}">${icon('doc')}Ver expediente en PDF</a>
</div></section>
<section class="section section--tight"><div class="container">
  <div class="panel" style="padding:34px 40px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:28px"><h2 style="font-size:20px;color:var(--n900)">Estado del proceso</h2>${statusPill(app.status)}</div>
    <div class="timeline">${STAGES.map(([k, l, s], idx) => {
      const cls = idx < si ? 'is-done' : idx === si ? (app.status === 'admitida' ? 'is-done' : app.status === 'no_admitida' ? 'is-bad' : 'is-current') : '';
      return `<div class="tl ${cls}"><b>${l}</b><span>${s}</span></div>`;
    }).join('')}</div>
    <div class="notice ${app.status === 'admitida' ? 'notice--ok' : app.status === 'no_admitida' ? 'notice--warn' : ''}" style="margin-top:30px">${icon(app.status === 'admitida' ? 'seal' : 'clock')}<div><b>${msg[0]}.</b> ${esc(msg[1])}</div></div>
  </div>
  ${app.status === 'admitida' ? (app.activated ? `<div class="panel" style="padding:30px 40px;margin-top:20px;display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="flex:1"><h3 style="font-size:18px;color:var(--n900)">Membresía activa · ${esc(TIER[app.activated.plan].name)}</h3><p class="muted">Su perfil ya figura en el directorio.</p></div><a class="btn btn--navy" href="#/portal">Ir al portal ${icon('arrow')}</a></div>` : `<div class="panel" style="margin-top:20px" data-activate>${this.activateHTML()}</div>`) : ''}
  ${app.status !== 'admitida' && app.status !== 'no_admitida' ? `<p class="small muted" style="margin-top:18px">¿Prueba del prototipo? Abra el <a class="link" href="#/comite">panel del Comité</a> para evaluar esta postulación y ver cómo cambia su estado.</p>` : ''}
</div></section></div>`;
    },
    activateHTML() {
      const app = this.app;
      const t = TIER[this.plan];
      return `<div class="panel__head"><div class="step-k">Último paso</div><h2>Active su membresía</h2><p>Elija su plan y pague para activarlo. Su perfil se publicará en el directorio con el código de verificación ${esc(app.code)} y sus medallas de especialidad.</p></div>
      <div class="panel__body">
        <div class="choices">
          ${D.tiers.map((x) => `<label class="choice"><input type="radio" name="plan" value="${x.id}" ${this.plan === x.id ? 'checked' : ''}><span class="choice__box"><span class="choice__top"><span class="choice__title">${esc(x.name)}</span><span class="choice__radio"></span></span><span class="choice__price">${usd(x.price)}<small>/ año</small></span><span class="choice__desc">${esc(x.desc)}</span></span></label>`).join('')}
        </div>
        <div class="pay-total"><span>${esc(t.name)} · pago anual<br><span style="font-size:12.5px;opacity:.7">Renovación automática · cancele cuando quiera</span></span><b>${usd(t.price)}</b></div>
      </div>
      <div class="panel__foot"><span class="small muted">${icon('lock', 'ico--sm')} Pago procesado por pasarela segura</span><button class="btn btn--gold" data-activate-btn>Activar membresía ${icon('arrow')}</button></div>`;
    },
    async activate(btn) {
      const app = this.app; const plan = this.plan; const billing = 'anual';
      btn.classList.add('is-loading'); btn.textContent = 'Procesando';
      await sleep(1300);
      activateMember(app, plan);
      toast('Membresía activada. Bienvenido a la Red.');
      location.hash = '#/portal';
    },
    mount(root) {
      const view = $('[data-view]', root);
      view.addEventListener('submit', (e) => {
        if (!e.target.matches('[data-lookup]')) return;
        e.preventDefault();
        const v = new FormData(e.target).get('id');
        location.hash = '#/seguimiento/' + encodeURIComponent(String(v).trim().toUpperCase());
      });
      view.addEventListener('click', (e) => {
        const row = e.target.closest('[data-go]'); if (row) { location.hash = row.dataset.go; return; }
        const a = e.target.closest('[data-activate-btn]'); if (a) this.activate(a);
      });
      view.addEventListener('input', (e) => {
        if (e.target.name === 'plan') { this.plan = e.target.value; $('[data-activate]', view).innerHTML = this.activateHTML(); }
      });
    }
  };

  /* ======================================================================
     PORTAL DEL MIEMBRO
     ====================================================================== */
  function session() {
    const s = store.get('session', null);
    if (s) {
      const m = findMember(s.memberId);
      if (m) { const p = normLevel(s.plan); return { m: Object.assign({}, m, { level: p }), plan: p, billing: 'anual', since: s.since || todayISO(), demo: false }; }
    }
    const base = D.consultants.find((c) => c.id === 'acifuentes') || D.consultants[0];
    const plan = normLevel(store.get('demoPlan', base.level));
    return { m: Object.assign({}, base, { level: plan }), plan, billing: 'anual', since: `${base.since}-03-01`, demo: true };
  }
  function setPlan(S, plan, billing) {
    if (S.demo) { store.set('demoPlan', plan); store.set('demoBilling', billing); return; }
    const s = store.get('session'); s.plan = plan; s.billing = billing; store.set('session', s);
    const adm = store.get('admitted', []); const m = adm.find((x) => x.id === s.memberId); if (m) { m.level = plan; store.set('admitted', adm); }
  }
  function pubsOf(m) {
    const key = 'pubs:' + m.id;
    let list = store.get(key, null);
    if (!list) { list = (m.pubs || []).map(([t, d, a]) => ({ title: t, date: d, area: a, status: 'publicado' })); store.set(key, list); }
    return list;
  }
  const monthUsed = (list) => { const now = new Date(); return list.filter((p) => { const d = toDate(p.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length; };
  function firstWeekday(y, mo, wd) { const d = new Date(y, mo, 1, 12); d.setDate(1 + ((wd - d.getDay() + 7) % 7)); return d; }
  function nextCharge(since, billing) { let d = toDate(since); const step = billing === 'anual' ? 12 : 1; let n = 0; while (d <= new Date() && n < 600) { n += step; d = addMonths(since, n); } return d; }

  const PORTAL_TABS = [['resumen', 'Resumen', 'home'], ['publicaciones', 'Publicaciones', 'pen'], ['beneficios', 'Beneficios', 'gift'], ['bolsa', 'Bolsa de trabajo', 'briefcase'], ['credencial', 'Credencial', 'id'], ['facturacion', 'Membresía y pagos', 'card']];

  const Portal = {
    title: 'Portal del miembro',
    render(seg) {
      const S = this.S = session();
      const tab = this.tab = PORTAL_TABS.some((t) => t[0] === seg[1]) ? seg[1] : 'resumen';
      return `<div data-view="portal"><div class="container"><div class="portal">
  <aside class="pnav">
    <div class="pnav__user">${mono(S.m, 'md')}<div><b>${esc(S.m.name)}</b>${lvl(S.plan)}</div></div>
    ${PORTAL_TABS.map(([id, l, ic]) => `<a href="#/portal/${id}" class="${tab === id ? 'is-active' : ''}">${icon(ic)}${l}</a>`).join('')}
    <a href="#/consultor/${esc(S.m.id)}">${icon('users')}Ver mi perfil público</a>
  </aside>
  <div data-portal-main>
    ${S.demo ? `<div class="demo-bar">${icon('shield')}Estás viendo el panel con un perfil de ejemplo. Sé parte de la RIC para ver el tuyo.<a href="#/postular">Sé parte de la RIC →</a></div>` : ''}
    ${this[tab]()}
  </div>
</div></div></div>`;
    },
    resumen() {
      const { m, plan, billing, since } = this.S; const t = TIER[plan];
      const pubs = pubsOf(m); const used = monthUsed(pubs);
      const now = new Date();
      const brief = firstWeekday(now.getFullYear(), now.getMonth() + 1, 4);
      const cierre = new Date(now.getFullYear(), now.getMonth() + 1, 0, 12);
      const qMonth = Math.floor(now.getMonth() / 3) * 3 + 3;
      const mesa = firstWeekday(now.getFullYear(), qMonth, 2); mesa.setDate(mesa.getDate() + 7);
      const agenda = [
        [cierre, 'Cierre de edición del mes', `Fecha límite para enviar tus columnas del mes.`],
        ...(planIdx(plan) >= 2 ? [[brief, 'Evento internacional público de Goberna', 'Acceso VIP · ubicación preferente en la zona delantera']] : []),
        ...(plan === 'circulo' ? [[mesa, 'Encuentro privado anual del Círculo', 'Miami o Europa · Círculo Goberna']] : [])
      ].sort((a, b) => a[0] - b[0]);
      const leads = store.get('leads', []).filter((l) => l.consultantId === m.id);
      const first = m.name.split(' ')[0];
      return `<div class="p-title"><div><h1>Hola, ${esc(first)}</h1><p>${esc(t.name)} · membresía activa · pago anual</p></div><a class="btn btn--gold btn--sm" href="#/portal/publicaciones">${icon('pen')}Enviar artículo</a></div>
      <div class="kpis">
        <div class="kpi"><div class="kpi__k">Columnas del mes</div><div class="kpi__v">${used}<small> / ${t.quota}</small></div><div class="meter"><span style="width:${Math.min(100, (used / t.quota) * 100)}%"></span></div></div>
        <div class="kpi"><div class="kpi__k">Medallas en tu perfil</div><div class="kpi__v">${(m.areas || []).length}</div><div class="kpi__medals">${medals(m, { size: 'sm' })}</div></div>
        <div class="kpi"><div class="kpi__k">Próxima renovación</div><div class="kpi__v" style="font-size:20px">${fmtDate(nextCharge(since, billing), { day: 'numeric', month: 'short', year: 'numeric' })}</div><div class="kpi__s">${usd(t.price)} · anual</div></div>
        <div class="kpi"><div class="kpi__k">Código de verificación</div><div class="kpi__v" style="font-size:20px">${esc(m.code)}</div><div class="kpi__s"><a class="link" href="#/verificar/${esc(m.code)}">Verificación pública</a></div></div>
      </div>
      <div class="p-grid">
        <div class="box"><h3>Agenda de la Red</h3><p class="box__sub">Próximas fechas para miembros</p>
          <ul class="agenda">${agenda.map(([d, h, p]) => `<li><div class="agenda__d"><b>${d.getDate()}</b><span>${d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')}</span></div><div><h4>${esc(h)}</h4><p>${esc(p)}</p></div></li>`).join('')}</ul>
        </div>
        <div class="box" style="display:flex;flex-direction:column;gap:18px;align-items:flex-start">
          <div><h3>Tu credencial</h3><p class="box__sub">Compártela con clientes y en LinkedIn</p></div>
          ${cred(m, { small: true })}
          <a class="arrow-link" href="#/portal/credencial">Opciones de la credencial ${icon('arrow')}</a>
        </div>
      </div>
      <div class="box" style="margin-top:20px">
        <h3>Solicitudes de clientes derivadas</h3>
        ${leads.length
            ? `<div class="pub-list">${leads.map((l) => `<div class="pub-row"><div><h4>${esc(l.servicio || 'Consultoría')} · ${esc(l.pais || '')}</h4><p>${esc(l.org || l.nombre)} · recibida el ${fmtDate(l.date, { day: 'numeric', month: 'short' })}</p></div><span class="status status--warn">Coordinando con Goberna</span></div>`).join('')}</div>`
            : `<p class="box__sub">Aún no hay solicitudes dirigidas a tu perfil. Cuando un cliente lo solicite desde el directorio, aparecerá aquí.</p>`}
      </div>`;
    },
    publicaciones() {
      const { m, plan } = this.S; const t = TIER[plan];
      const pubs = pubsOf(m); const used = monthUsed(pubs);
      const full = used >= t.quota;
      const statusP = { publicado: ['Publicado', 'ok'], revision: ['En revisión editorial', 'warn'] };
      return `<div class="p-title"><div><h1>Publicaciones</h1><p>Tu columna en GOBERNA Reports. Hasta ${t.quota} columnas al mes.</p></div></div>
      <div class="p-grid" style="margin-top:0">
        <div class="box">
          <h3>Enviar un artículo</h3><p class="box__sub">El equipo editorial revisa estilo y rigor antes de publicar con tu firma y tu código de verificación.</p>
          ${full
            ? `<div class="notice notice--warn" style="margin-top:18px">${icon('clock')}<div>Ya usaste tus ${t.quota} columnas de este mes. La cuota se renueva el día 1.</div></div>`
            : `<form data-pubform style="margin-top:20px;display:grid;gap:18px">
              <label class="field"><span class="field__label">Título <i>*</i></span><input name="title" required maxlength="120"></label>
              <label class="field"><span class="field__label">Área <i>*</i></span><select name="area" required><option value="">Selecciona…</option>${D.areas.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select></label>
              <label class="field"><span class="field__label">Bajada <i>*</i></span><textarea name="lead" rows="2" required maxlength="280" placeholder="Una o dos frases que resuman el argumento"></textarea></label>
              <label class="field"><span class="field__label">Texto o documento</span><textarea name="body" rows="6" placeholder="Pegue aquí el texto (recomendado: 800 a 1.500 palabras)"></textarea><span class="field__hint">También puede adjuntarlo en Word.</span></label>
              <label class="drop" style="padding:16px"><input type="file" accept=".doc,.docx,.pdf" name="file"><span class="drop__ico">${icon('upload')}</span><span><span class="drop__t" data-filename>Adjuntar documento</span><span class="drop__s">Word o PDF</span></span></label>
              <div><button class="btn btn--navy">${icon('send')}Enviar a revisión editorial</button></div>
            </form>`}
        </div>
        <div class="box">
          <h3>Este mes</h3>
          <div class="kpi__v" style="margin-top:12px">${used}<small> / ${t.quota}</small></div>
          <div class="meter"><span style="width:${Math.min(100, (used / t.quota) * 100)}%"></span></div>
          <ul class="benefit-list" style="margin-top:18px">
            <li>${icon('check')}Extensión sugerida: 800 – 1.500 palabras.</li>
            <li>${icon('check')}Análisis propio; se citan las fuentes.</li>
            <li>${icon('check')}Sin propaganda de candidaturas en curso.</li>
            <li>${icon('check')}Publicación en 5 días hábiles tras la aprobación.</li>
          </ul>
        </div>
      </div>
      <div class="box" style="margin-top:20px"><h3>Historial</h3>
        <div class="pub-list">${pubs.length ? pubs.slice().sort((a, b) => b.date.localeCompare(a.date)).map((p) => { const [l, c] = statusP[p.status] || statusP.revision; return `<div class="pub-row"><div><h4>${esc(p.title)}</h4><p>${fmtDate(p.date, { day: 'numeric', month: 'short', year: 'numeric' })} · ${esc(AREA[p.area] ? AREA[p.area].name : '')}</p></div><span class="status status--${c}">${l}</span></div>`; }).join('') : '<p class="box__sub" style="margin-top:12px">Aún no ha enviado artículos.</p>'}</div>
      </div>`;
    },
    beneficios() {
      const { m, plan } = this.S; const t = TIER[plan]; const idx = planIdx(plan);
      const suffix = m.code.replace(/\D/g, '').slice(-5);
      const tierOf = (row) => { const j = row.findIndex((v, k) => k > 0 && v !== false); return j > 1 ? D.tiers[j - 1].name : null; };
      const top = idx === D.tiers.length;
      const pct = t.books; const prem = idx >= 3;
      return `<div class="p-title"><div><h1>Beneficios</h1><p>Lo que incluye tu plan ${esc(t.name)}.</p></div></div>
      <div class="p-grid" style="margin-top:0;grid-template-columns:1fr 1fr">
        <div class="box">${icon('book', 'ico--lg')}<h3 style="margin-top:14px">Libros físicos de GOBERNA</h3>
          <p class="box__sub">${pct}% de descuento en libros físicos${t.id === 'premium' ? ' y un libro físico de regalo al año' : t.id === 'circulo' ? ' y dos libros físicos al año, uno autografiado' : ''}.</p><div class="codebox"><code>RIC${pct}-LIB${suffix}</code><button class="btn btn--text small" data-copy="RIC${pct}-LIB${suffix}">${icon('copy', 'ico--sm')} Copiar</button></div></div>
        <div class="box">${icon('award', 'ico--lg')}<h3 style="margin-top:14px">Cursos online y certificados</h3>
          ${prem
            ? `<p class="box__sub">Todos los cursos online y grabados durante un año, con certificado al aprobar cada curso.</p><a class="arrow-link" style="margin-top:16px" href="${esc(D.links.escuela)}" target="_blank" rel="noopener">Ver la oferta académica ${icon('arrow')}</a>`
            : `<p class="box__sub">Los cursos online y los certificados están incluidos desde RIC Premium.</p><a class="arrow-link" style="margin-top:16px" href="#/portal/facturacion">Ver RIC Premium ${icon('arrow')}</a>`}</div>
      </div>
      <div class="box" style="margin-top:20px"><h3>Todo lo que incluye la Red</h3>
        <ul class="benefit-list" style="margin-top:10px">${D.compare.map((r) => { const v = r[idx]; const has = v !== false; return `<li class="${has ? '' : 'is-locked'}">${icon(has ? 'check' : 'lock')}<span>${esc(r[0])}${has && v !== true ? ` · <b>${esc(v)}</b>` : ''}</span>${has ? '' : `<em>${tierOf(r)}</em>`}</li>`; }).join('')}</ul>
        ${!top ? `<a class="btn btn--outline btn--sm" style="margin-top:18px" href="#/portal/facturacion">Ver otros planes</a>` : ''}
      </div>`;
    },
    bolsa() {
      return `<div class="p-title"><div><h1>Bolsa de trabajo</h1><p>Encargos de candidaturas, partidos y gobiernos que llegan a GOBERNA. Todos los miembros RIC acceden a la bolsa de trabajo y proyectos.</p></div></div>
      <div class="jobs" style="margin-top:0">${D.jobs.map(jobCard).join('')}</div>
      <p class="small muted" style="margin-top:18px">Ofertas de ejemplo para el prototipo.</p>`;
    },
    credencial() {
      const { m, plan } = this.S; const t = TIER[plan];
      const vurl = verifyUrl(m.code);
      const li = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(t.name + ' · Red Internacional de Consultores')}&organizationName=${encodeURIComponent('Goberna')}&issueYear=${encodeURIComponent(m.since)}&certId=${encodeURIComponent(m.code)}&certUrl=${encodeURIComponent(vurl)}`;
      const snippet = `<a href="${vurl}" target="_blank" rel="noopener">${t.name} · Red Internacional de Consultores Goberna · Código de verificación ${m.code}</a>`;
      return `<div class="p-title"><div><h1>Credencial</h1><p>Tu acreditación, verificable por cualquier persona con tu código de verificación.</p></div></div>
      ${plan === 'profesional'
        ? `<div class="box"><h3>Carné digital personalizado</h3><p class="box__sub">El carné digital está incluido desde RIC Internacional. Con RIC Profesional tu perfil y tu código de verificación siguen siendo verificables en la página Verificar credencial.</p><a class="btn btn--outline btn--sm" style="margin-top:16px" href="#/portal/facturacion">Ver RIC Internacional</a></div>`
        : `<div class="box" style="display:grid;grid-template-columns:auto 1fr;gap:36px;align-items:center">
        <div style="padding:20px;perspective:1200px">${cred(m, { cls: 'print-target' })}</div>
        <div style="display:grid;gap:12px;align-content:start">
          <a class="btn btn--navy" href="${li}" target="_blank" rel="noopener">${icon('linkedin')}Añadir a LinkedIn</a>
          <button class="btn btn--line" data-copy="${esc(vurl)}">${icon('link')}Copiar enlace de verificación</button>
          <button class="btn btn--line" data-print>${icon('print')}Imprimir o guardar en PDF</button>
          <a class="btn btn--text small" style="justify-content:flex-start" href="#/verificar/${esc(m.code)}">Ver la página de verificación pública →</a>
        </div>
      </div>`}
      <div class="box" style="margin-top:20px"><h3>Insignia para tu sitio web o firma</h3><p class="box__sub">Copia este código para enlazar tu credencial verificada.</p>
        <textarea class="input" readonly rows="3" style="height:auto;padding:12px;margin-top:14px;font-family:monospace;font-size:13px">${esc(snippet)}</textarea>
        <button class="btn btn--text small" style="margin-top:10px" data-copy="${esc(snippet)}">${icon('copy', 'ico--sm')} Copiar código</button>
      </div>`;
    },
    facturacion() {
      const { plan, billing, since, demo } = this.S; const t = TIER[plan];
      const step = 12;
      const rows = []; let n = 0; let d = toDate(since);
      while (d <= new Date() && n < 600) { rows.push(new Date(d)); n += step; d = addMonths(since, n); }
      const last = rows.slice(-6).reverse();
      return `<div class="p-title"><div><h1>Membresía y pagos</h1><p>Plan actual: ${esc(t.name)} · pago anual.</p></div></div>
      <div class="box">
        <div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;align-items:center">
          <div><h3>Cambiar de plan</h3><p class="box__sub">El cambio se aplica en la próxima renovación (${fmtDate(nextCharge(since, billing))}).</p></div>
        </div>
        <div class="choices" style="margin-top:22px">
          ${D.tiers.map((x) => `<label class="choice"><input type="radio" name="plan" value="${x.id}" ${plan === x.id ? 'checked' : ''}><span class="choice__box"><span class="choice__top"><span class="choice__title">${esc(x.name)}</span><span class="choice__radio"></span></span><span class="choice__price">${usd(x.price)}<small>/ año</small></span><span class="choice__desc">${esc(x.desc)}</span></span></label>`).join('')}
        </div>
      </div>
      <div class="box" style="margin-top:20px"><h3>Historial de pagos</h3>
        <table class="table" style="margin-top:12px"><thead><tr><th>Fecha</th><th>Concepto</th><th>Monto</th><th>Estado</th></tr></thead><tbody>
          ${last.map((x) => `<tr><td>${fmtDate(x, { day: 'numeric', month: 'short', year: 'numeric' })}</td><td>${esc(t.name)} · anual</td><td><b>${usd(t.price)}</b></td><td><span class="status status--ok">Pagado</span></td></tr>`).join('')}
        </tbody></table>
        <p class="small muted" style="margin-top:14px">${icon('lock', 'ico--sm')} Los pagos se procesan en una pasarela segura; Goberna no almacena datos de tarjetas.${demo ? ' Historial de ejemplo.' : ''}</p>
      </div>`;
    },
    mount(root) {
      const view = $('[data-view]', root);
      view.addEventListener('submit', async (e) => {
        if (!e.target.matches('[data-pubform]')) return;
        e.preventDefault();
        const fd = new FormData(e.target);
        const list = pubsOf(this.S.m);
        list.push({ title: String(fd.get('title')).trim(), area: fd.get('area'), date: todayISO(), status: 'revision' });
        store.set('pubs:' + this.S.m.id, list);
        toast('Artículo enviado a revisión editorial');
        router({ keepScroll: true });
      });
      view.addEventListener('change', (e) => {
        if (e.target.name === 'file' && e.target.files[0]) { const n = $('[data-filename]', view); if (n) n.textContent = e.target.files[0].name; }
      });
      view.addEventListener('input', (e) => {
        if (e.target.name === 'plan') { setPlan(this.S, e.target.value, this.S.billing); toast(`Plan actualizado a ${TIER[e.target.value].name}`); router({ keepScroll: true }); }
      });
      view.addEventListener('click', (e) => {
        const b = e.target.closest('[data-billing]');
        if (b) { setPlan(this.S, this.S.plan, b.dataset.billing); router({ keepScroll: true }); return; }
        if (e.target.closest('[data-print]')) {
          document.body.classList.add('print-cred');
          setTimeout(() => { window.print(); document.body.classList.remove('print-cred'); }, 50);
        }
      });
    }
  };

  /* ======================================================================
     COMITÉ DE ADMISIÓN (uso interno)
     ====================================================================== */
  const Committee = {
    title: 'Comité de Admisión',
    filter: 'todas',
    render() {
      const apps = applications();
      const pending = apps.filter((a) => ['recibida', 'verificacion', 'evaluacion'].includes(a.status));
      const admitted = apps.filter((a) => a.status === 'admitida');
      const revenue = apps.reduce((s, a) => s + (a.fee || 0), 0);
      const leads = store.get('leads', []);
      return `<div data-view="committee">
<section class="phead on-dark" style="padding:56px 0 52px"><div class="container">
  <span class="eyebrow eyebrow--light">Uso interno · Goberna</span>
  <h1>Comité de Admisión</h1>
  <p class="lead">${esc(D.cohort.name)} · cierre ${fmtDate(D.cohort.closes)} · ${D.cohort.seats} cupos</p>
</div></section>
<section class="section section--tight"><div class="container">
  <div class="notice" style="margin-bottom:24px">${icon('lock')}<div>Vista restringida. En producción, este panel requiere autenticación de los miembros del Comité y registra quién evalúa cada expediente.</div></div>
  <div class="kpis">
    <div class="kpi"><div class="kpi__k">Postulaciones</div><div class="kpi__v">${apps.length}</div><div class="kpi__s">en la cohorte</div></div>
    <div class="kpi"><div class="kpi__k">Por resolver</div><div class="kpi__v">${pending.length + apps.filter((a) => a.status === 'entrevista').length}</div><div class="kpi__s">${apps.filter((a) => a.status === 'entrevista').length} en entrevista</div></div>
    <div class="kpi"><div class="kpi__k">Admitidas</div><div class="kpi__v">${admitted.length}<small> / ${D.cohort.seats}</small></div><div class="meter"><span style="width:${(admitted.length / D.cohort.seats) * 100}%"></span></div></div>
    <div class="kpi"><div class="kpi__k">Recaudado por postulación</div><div class="kpi__v">${usd(revenue)}</div><div class="kpi__s">derechos de evaluación</div></div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;margin:32px 0 16px;flex-wrap:wrap">
    <div class="seg" data-seg>${[['todas', 'Todas', apps.length], ['pendientes', 'Por evaluar', pending.length], ['entrevista', 'Entrevista', apps.filter((a) => a.status === 'entrevista').length], ['admitida', 'Admitidas', admitted.length], ['no_admitida', 'No admitidas', apps.filter((a) => a.status === 'no_admitida').length]].map(([k, l, n]) => `<button data-filter="${k}" class="${this.filter === k ? 'is-active' : ''}">${l}<i>${n}</i></button>`).join('')}</div>
    <span class="small muted">Haga clic en una fila para abrir el expediente</span>
  </div>
  <div class="table-wrap" data-table></div>

  <div class="subhead" style="margin-top:48px">Solicitudes de clientes (${leads.length})</div>
  ${leads.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Fecha</th><th>Solicitante</th><th>Servicio</th><th>País</th><th>Consultor solicitado</th></tr></thead><tbody>${leads.slice().reverse().map((l) => { const m = findMember(l.consultantId); return `<tr><td>${fmtDate(l.date, { day: 'numeric', month: 'short' })}</td><td><b>${esc(l.nombre)}</b><br><span class="small muted">${esc(l.org || '')} · ${esc(l.email)}</span></td><td>${esc(l.servicio)}</td><td>${esc(l.pais)}</td><td>${m ? esc(m.name) : l.consultantId === 'fellow' ? '<span class="lvl lvl--fellow">Invitación Fellow</span>' : '<span class="muted">Propuesta de Goberna</span>'}</td></tr>`; }).join('')}</tbody></table></div>` : `<p class="muted small">Las solicitudes enviadas desde el sitio («Solicitar un consultor») aparecerán aquí para su asignación.</p>`}
</div></section></div>`;
    },
    tableHTML() {
      let apps = applications();
      if (this.filter === 'pendientes') apps = apps.filter((a) => ['recibida', 'verificacion', 'evaluacion'].includes(a.status));
      else if (this.filter !== 'todas') apps = apps.filter((a) => a.status === this.filter);
      if (!apps.length) return `<div class="empty" style="border:0">No hay postulaciones en esta vista.</div>`;
      return `<table class="table"><thead><tr><th>Expediente</th><th>Postulante</th><th>País</th><th>Tipo</th><th>Áreas</th><th>Fecha</th><th>Estado</th><th>Índice</th></tr></thead><tbody>
        ${apps.map((a) => { const s = scoreTotal(a.scores); return `<tr class="is-click" data-open="${esc(a.id)}">
          <td><b>${esc(a.id)}</b></td>
          <td><div style="display:flex;gap:10px;align-items:center">${mono({ id: a.id, name: `${a.nombre} ${a.apellidos}`, photo: appPhoto(a) }, 'sm')}<span><b>${esc(a.nombre)} ${esc(a.apellidos)}</b><br><span class="small muted">${esc(a.cargo || '')}</span></span></div></td>
          <td>${esc(a.pais)}</td><td>${a.type === 'estudiante' ? 'Estudiante' : 'Externo'}</td>
          <td><span class="small">${(a.areas || []).map((x) => AREA_SHORT[x]).join(', ')}</span></td>
          <td>${fmtDate(a.createdAt, { day: 'numeric', month: 'short' })}</td>
          <td>${statusPill(a.status)}</td>
          <td><span class="score-pill ${s == null ? '' : s >= D.threshold ? 'is-pass' : 'is-fail'}">${s == null ? '—' : s}</span></td>
        </tr>`; }).join('')}
      </tbody></table>`;
    },
    drawerHTML(a) {
      const s = a.scores || {};
      const total = scoreTotal(a.scores) || 0;
      const decided = a.status === 'admitida' || a.status === 'no_admitida';
      const list = (arr, fn) => (arr && arr.length ? arr.map(fn).join('') : '<p class="muted small">Sin registros.</p>');
      const docs = a.docs || {};
      const docItems = [['CV', docs.cv], ['Constancia', docs.constancia], ['Foto', docs.foto]].filter((x) => x[1]).map(([k, f]) => [k, f]).concat((docs.titulos || []).map((f) => ['Título', f]));
      return `<div class="drawer__head">${mono({ id: a.id, name: `${a.nombre} ${a.apellidos}`, photo: appPhoto(a) }, 'md')}<div><h2>${esc(a.nombre)} ${esc(a.apellidos)}</h2><p>${esc(a.id)} · ${a.type === 'estudiante' ? 'Estudiante' : 'Consultor externo'} · pagó ${usd(a.fee)} · ${fmtDate(a.createdAt)}</p><a class="link small" href="#/expediente/${esc(a.id)}" target="_blank" rel="noopener">${icon('doc', 'ico--sm')} Expediente en PDF</a></div><button class="drawer__close" data-close aria-label="Cerrar">${icon('close')}</button></div>
      <div class="drawer__body">
        <div class="box"><div style="display:flex;justify-content:space-between;align-items:center"><h3>Datos</h3>${statusPill(a.status)}</div>
          <dl class="dl"><dt>Correo</dt><dd>${esc(a.email)}</dd><dt>Teléfono</dt><dd>${esc(a.telefono)}</dd><dt>Residencia</dt><dd>${esc(a.ciudad)}, ${esc(a.pais)}</dd><dt>Nacionalidad</dt><dd>${esc(a.nacionalidad)}</dd><dt>Experiencia</dt><dd>${esc(a.anios)} años</dd><dt>Cargo actual</dt><dd>${esc(a.cargo)}${a.organizacion ? ' · ' + esc(a.organizacion) : ''}</dd><dt>Idiomas</dt><dd>${esc(a.idiomas)}</dd>${a.linkedin ? `<dt>LinkedIn</dt><dd><a class="link" href="${esc(a.linkedin)}" target="_blank" rel="noopener">Abrir perfil</a></dd>` : ''}</dl>
          <div class="chips" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px">${(a.areas || []).map((x) => `<span class="chip">${esc(AREA[x] ? AREA[x].name : x)}</span>`).join('')}</div>
        </div>
        <div class="box"><h3>Resumen de trayectoria</h3><p style="margin-top:10px;font-size:14.5px;color:var(--ink-2)">${esc(a.resumen)}</p>${a.motivacion ? `<h3 style="margin-top:18px;font-size:14px">Motivación</h3><p style="margin-top:6px;font-size:14.5px;color:var(--ink-2)">${esc(a.motivacion)}</p>` : ''}</div>
        <div class="box"><h3>Formación</h3><div class="entries">${list(a.formacion, (f) => `<div class="entry" style="grid-template-columns:70px 1fr;padding:12px 0"><span class="entry__when">${esc(f.anio)}</span><div><h4 style="font-size:14.5px">${esc(f.titulo)}</h4><p>${esc(f.grado)} · ${esc(f.institucion)}</p></div></div>`)}</div></div>
        <div class="box"><h3>Campañas declaradas (${(a.campanas || []).length})</h3><div class="entries">${list(a.campanas, (c) => `<div class="entry" style="grid-template-columns:70px 1fr auto;padding:12px 0"><span class="entry__when">${esc(c.anio)}</span><div><h4 style="font-size:14.5px">${esc(c.cliente)}</h4><p>${esc(c.pais)} · ${esc(c.rol)}${c.evidencia ? ` · <a class="link" href="${esc(c.evidencia)}" target="_blank" rel="noopener">evidencia</a>` : ''}</p></div><span class="res ${c.resultado === 'Ganada' ? 'res--win' : c.resultado === 'Perdida' ? 'res--lose' : 'res--wip'}">${esc(c.resultado)}</span></div>`)}</div></div>
        <div class="box"><h3>Documentos y referencias</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${docItems.length ? docItems.map(([k, f]) => `<span class="chip">${icon('doc', 'ico--sm')}${k}: ${esc(f.name)}</span>`).join('') : '<span class="muted small">Sin documentos</span>'}</div>
          <dl class="dl">${(a.referencias || []).map((r) => `<dt>${esc(r.nombre)}</dt><dd>${esc(r.cargo)} · ${esc(r.contacto)}</dd>`).join('')}</dl>
        </div>
        <div class="box"><h3>Índice RIC</h3><p class="box__sub">Asigne el puntaje por criterio. Umbral de admisión: ${D.threshold}.</p>
          <div style="margin-top:8px">${D.index.map((c) => `<div class="range-row"><label for="sc-${c.id}">${esc(c.label)}<span>${esc(c.desc)}</span><input type="range" id="sc-${c.id}" min="0" max="${c.max}" step="1" value="${s[c.id] || 0}" data-score="${c.id}" ${decided ? 'disabled' : ''}></label><output data-out="${c.id}">${s[c.id] || 0}<small> / ${c.max}</small></output></div>`).join('')}</div>
          <div class="total-score"><div><b data-total>${total}</b><small>de 100</small></div><div class="meter"><span data-total-bar style="width:${total}%"></span><i title="Umbral"></i></div></div>
          <label class="field" style="margin-top:16px"><span class="field__label">Notas del Comité</span><textarea data-notes rows="3" ${decided ? 'disabled' : ''}>${esc(a.notes || '')}</textarea></label>
        </div>
      </div>
      <div class="drawer__foot">
        ${decided
          ? `<span>${statusPill(a.status)}</span>${a.code ? `<span class="mono-num small" style="font-weight:700">Código asignado: ${esc(a.code)}</span>` : ''}<a class="btn btn--line btn--sm" style="margin-left:auto" href="#/seguimiento/${esc(a.id)}">Ver como postulante</a>`
          : `<label class="small muted" style="display:flex;gap:8px;align-items:center">Etapa
              <select class="input" style="height:38px;width:auto;padding-right:36px" data-stage>${STAGES.slice(0, 4).map(([k, l]) => `<option value="${k}" ${a.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <button class="btn btn--line btn--sm" style="margin-left:auto" data-decide="no_admitida">No admitir</button>
            <button class="btn btn--gold btn--sm" data-decide="admitida" ${total < D.threshold ? 'disabled' : ''} title="Requiere ${D.threshold}+ puntos">${icon('seal')}Admitir</button>`}
      </div>`;
    },
    openDrawer(id) {
      const a = findApplication(id); if (!a) return;
      const bg = document.createElement('div'); bg.className = 'drawer-bg';
      const dr = document.createElement('aside'); dr.className = 'drawer'; dr.setAttribute('role', 'dialog'); dr.setAttribute('aria-modal', 'true');
      dr.innerHTML = this.drawerHTML(a);
      document.body.append(bg, dr);
      requestAnimationFrame(() => { bg.classList.add('is-open'); dr.classList.add('is-open'); });
      document.body.style.overflow = 'hidden';
      const close = () => { bg.classList.remove('is-open'); dr.classList.remove('is-open'); document.body.style.overflow = ''; setTimeout(() => { bg.remove(); dr.remove(); }, 350); document.removeEventListener('keydown', onKey); };
      let dirty = false;
      const userClose = () => { close(); if (dirty) router({ keepScroll: true }); };
      const onKey = (e) => { if (e.key === 'Escape') userClose(); };
      document.addEventListener('keydown', onKey);
      onCleanup(() => { if (dr.isConnected) close(); });
      bg.addEventListener('click', userClose);
      const persist = () => { dirty = true; saveApplication(a); this.refresh(); };
      dr.addEventListener('input', (e) => {
        const k = e.target.dataset.score;
        if (k) {
          a.scores = Object.assign({}, a.scores || {}, { [k]: +e.target.value });
          const tot = scoreTotal(a.scores);
          $(`[data-out="${k}"]`, dr).innerHTML = `${e.target.value}<small> / ${D.index.find((c) => c.id === k).max}</small>`;
          $('[data-total]', dr).textContent = tot; $('[data-total-bar]', dr).style.width = tot + '%';
          const adm = $('[data-decide="admitida"]', dr); if (adm) adm.disabled = tot < D.threshold;
          if (a.status === 'recibida' || a.status === 'verificacion') { a.status = 'evaluacion'; const st = $('[data-stage]', dr); if (st) st.value = 'evaluacion'; }
          persist();
        }
        if (e.target.matches('[data-notes]')) { a.notes = e.target.value; saveApplication(a); }
        if (e.target.matches('[data-stage]')) { a.status = e.target.value; persist(); toast(`Etapa actualizada: ${STATUS_LABEL[a.status][0]}`); }
      });
      dr.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) return userClose();
        const d = e.target.closest('[data-decide]'); if (!d) return;
        if (d.dataset.decide === 'admitida') {
          if (scoreTotal(a.scores) < D.threshold) return;
          const yy = String(new Date().getFullYear()).slice(2);
          const used = new Set(members().map((m) => m.code).concat(applications().map((x) => x.code).filter(Boolean)));
          let code; do { code = `${yy}GOV${String(Math.floor(10000 + Math.random() * 89999))}`; } while (used.has(code));
          a.code = code; a.status = 'admitida'; a.decidedAt = todayISO();
          toast(`Admitido · código ${code}`);
        } else {
          if (!confirm('¿Confirmar que la postulación no es admitida?')) return;
          a.status = 'no_admitida'; a.decidedAt = todayISO(); toast('Postulación marcada como no admitida');
        }
        persist(); dr.innerHTML = this.drawerHTML(a);
      });
    },
    refresh() {
      const t = $('[data-table]'); if (t) t.innerHTML = this.tableHTML();
    },
    mount(root) {
      const view = $('[data-view]', root);
      this.refresh();
      view.addEventListener('click', (e) => {
        const f = e.target.closest('[data-filter]');
        if (f) { this.filter = f.dataset.filter; $$('[data-filter]', view).forEach((x) => x.classList.toggle('is-active', x === f)); this.refresh(); return; }
        const r = e.target.closest('[data-open]'); if (r) this.openDrawer(r.dataset.open);
      });
    }
  };

  /* ======================================================================
     VERIFICACIÓN PÚBLICA DE CREDENCIAL
     ====================================================================== */
  const Verify = {
    title: 'Verificar credencial',
    render(seg) {
      const code = (seg[1] || '').toUpperCase();
      const m = code ? findMember(code) : null;
      let result;
      if (!code) {
        result = `<div class="panel verify-result"><h3 style="font-size:18px;color:var(--n900)">Qué garantiza una credencial válida</h3>
          <ul class="benefit-list" style="margin-top:12px">
            <li>${icon('check')}La identidad y la trayectoria del titular fueron verificadas por Goberna.</li>
            <li>${icon('check')}Su carné tiene un código de verificación único.</li>
            <li>${icon('check')}Su membresía está activa y al día.</li>
            <li>${icon('check')}Se comprometió con el Código de Ética de la Red.</li>
          </ul></div>`;
      } else if (m) {
        result = `<div style="display:grid;gap:22px;justify-items:center">
          ${cred(m)}
          <div class="panel verify-result" style="width:100%">
            <div class="verify-result__state ok">${icon('seal', 'ico--lg')}Credencial válida · miembro activo</div>
            <dl class="dl"><dt>Titular</dt><dd><b>${esc(m.name)}</b></dd><dt>Código de verificación</dt><dd class="mono-num">${esc(m.code)}</dd><dt>Miembro desde</dt><dd>${esc(m.since)}</dd><dt>Revalidación</dt><dd>Vigente hasta el 31 de diciembre de ${new Date().getFullYear() + 1}</dd></dl>
            <a class="arrow-link" style="margin-top:18px" href="#/consultor/${esc(m.id)}">Ver perfil público ${icon('arrow')}</a>
          </div></div>`;
      } else {
        result = `<div class="panel verify-result"><div class="verify-result__state bad">${icon('close', 'ico--lg')}Credencial no encontrada</div>
          <p style="margin-top:14px;color:var(--ink-2)">No existe una credencial activa con el código <b>${esc(code)}</b>. Revisa que esté bien escrito. Si alguien se presenta como miembro de la RIC con este código, te pedimos informarlo a GOBERNA.</p>
          <button class="btn btn--line btn--sm" style="margin-top:20px" data-lead="">Contactar a Goberna</button></div>`;
      }
      return `<div data-view="verify"><section class="section" style="background:linear-gradient(180deg,var(--paper),var(--ivory))"><div class="container verify">
        <div>
          <span class="eyebrow">Verificación pública</span>
          <h1 class="section-title" style="font-size:clamp(32px,4vw,48px)">Verificar una <span class="accent">credencial</span></h1>
          <p class="lead">Ingresa el código de verificación que aparece en el carné del consultor. Cualquier persona puede comprobar si una membresía es auténtica y está vigente.</p>
          <form class="verify-form" data-verify><input class="input" name="code" placeholder="Ej.: 22GOV00231" value="${esc(code)}" aria-label="Código de verificación" required><button class="btn btn--navy">Verificar</button></form>
        </div>
        <div>${result}</div>
      </div></section></div>`;
    },
    mount(root) {
      $('[data-view]', root).addEventListener('submit', (e) => {
        if (!e.target.matches('[data-verify]')) return;
        e.preventDefault();
        location.hash = '#/verificar/' + encodeURIComponent(String(new FormData(e.target).get('code')).trim().toUpperCase());
      });
    }
  };

  /* ======================================================================
     MODALES, TOAST Y ACCIONES GLOBALES
     ====================================================================== */
  function openModal({ title, sub = '', body, submitLabel = 'Enviar', onSubmit }) {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<form class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}" novalidate>
      <div class="modal__head"><div><h2>${esc(title)}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="modal__close" data-close aria-label="Cerrar">${icon('close')}</button></div>
      <div class="modal__body">${body}</div>
      <div class="modal__foot"><button type="button" class="btn btn--line btn--sm" data-close>Cancelar</button><button class="btn btn--navy btn--sm">${submitLabel}</button></div>
    </form>`;
    document.body.appendChild(bg);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => bg.classList.add('is-open'));
    const form = $('form', bg);
    const close = () => { bg.classList.remove('is-open'); document.body.style.overflow = ''; setTimeout(() => bg.remove(), 250); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      $$('[required]', form).forEach((el) => {
        const bad = el.type === 'checkbox' ? !el.checked : (!el.value.trim() || (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim())));
        const box = el.closest('.field') || el.closest('.check');
        if (box) box.classList.toggle('is-invalid', bad); if (bad) ok = false;
      });
      if (!ok) { const f = $('.is-invalid input, .is-invalid select, .is-invalid textarea', form); if (f) f.focus(); return; }
      onSubmit(Object.fromEntries(new FormData(form).entries()));
      close();
    });
    setTimeout(() => { const f = $('input, select, textarea', form); if (f) f.focus(); }, 60);
  }
  const mf = (name, label, { type = 'text', req = false, options = null, rows = 0, full = false, ph = '' } = {}) => {
    const ctl = options
      ? `<select name="${name}" ${req ? 'required' : ''}><option value="">Selecciona…</option>${options.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`
      : rows ? `<textarea name="${name}" rows="${rows}" ${req ? 'required' : ''} placeholder="${esc(ph)}"></textarea>`
        : `<input name="${name}" type="${type}" ${req ? 'required' : ''} placeholder="${esc(ph)}">`;
    return `<label class="field ${full ? 'field--full' : ''}"><span class="field__label">${label}${req ? ' <i>*</i>' : ''}</span>${ctl}<span class="field__err">${type === 'email' ? 'Ingresa un correo válido' : 'Campo obligatorio'}</span></label>`;
  };

  function openLead(consultantId) {
    const m = consultantId && consultantId !== 'fellow' ? findMember(consultantId) : null;
    const fellow = consultantId === 'fellow';
    openModal({
      title: fellow ? 'Solicitar invitación Fellow' : m ? `Solicitar a ${m.name}` : 'Solicitar un consultor',
      sub: fellow ? 'El nivel Fellow es por invitación. Cuéntenos sobre su trayectoria y el Comité evaluará su candidatura.' : m ? 'Goberna coordina el primer contacto y te responde en 48 horas hábiles.' : 'Te proponemos hasta tres consultores acreditados en 48 horas hábiles.',
      submitLabel: 'Enviar solicitud',
      body: `<div class="fgrid">
        ${mf('nombre', 'Nombre completo', { req: true })}
        ${mf('org', fellow ? 'Código de verificación (si eres miembro)' : 'Organización o candidatura')}
        ${mf('email', 'Correo electrónico', { type: 'email', req: true })}
        ${mf('telefono', 'Teléfono / WhatsApp', { type: 'tel' })}
        ${mf('pais', 'País', { req: true, options: COUNTRY_LIST })}
        ${fellow ? mf('servicio', 'Años de ejercicio', { req: true, options: ANIOS }) : mf('servicio', 'Tipo de servicio', { req: true, options: ['Campaña electoral', 'Asesoría de gobierno', 'Asesoría parlamentaria', 'Comunicación y oratoria', 'Inteligencia y análisis', 'Investigación de opinión', 'Estrategia digital', 'Otro'] })}
        ${fellow ? '' : mf('plazo', 'Plazo estimado', { options: ['Inmediato', 'En 1 a 3 meses', 'En 3 a 6 meses', 'Más de 6 meses'] })}
        ${mf('mensaje', fellow ? 'Trayectoria y motivación' : 'Describe tu proyecto', { rows: 4, full: true, req: true })}
      </div>`,
      onSubmit(v) {
        const leads = store.get('leads', []);
        leads.push(Object.assign({ id: 'L' + Date.now(), date: todayISO(), consultantId: m ? m.id : fellow ? 'fellow' : null }, v));
        store.set('leads', leads);
        toast('Solicitud enviada. GOBERNA te contactará en 48 horas hábiles.');
      }
    });
  }

  function openRecommend(id) {
    const m = findMember(id); if (!m) return;
    openModal({
      title: `Recomendar a ${m.name}`,
      sub: 'Las recomendaciones de clientes y colegas se verifican antes de sumarse a la evaluación anual del consultor.',
      submitLabel: 'Enviar recomendación',
      body: `<div class="fgrid">
        ${mf('nombre', 'Tu nombre', { req: true })}
        ${mf('email', 'Tu correo', { type: 'email', req: true })}
        ${mf('relacion', 'Relación profesional', { req: true, options: ['Cliente (candidatura)', 'Cliente (institución)', 'Colega', 'Superior jerárquico', 'Otro'] })}
        ${mf('proyecto', 'Proyecto en común', { ph: 'Ej.: Campaña municipal 2024' })}
        ${mf('texto', 'Tu recomendación', { rows: 4, full: true, req: true })}
      </div>`,
      onSubmit(v) {
        const recs = store.get('recs', []); recs.push(Object.assign({ consultantId: m.id, date: todayISO(), status: 'pendiente' }, v)); store.set('recs', recs);
        toast('Gracias. Tu recomendación será verificada por GOBERNA.');
      }
    });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.innerHTML = `${icon('check')}<span>${esc(msg)}</span>`;
    t.classList.add('is-on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('is-on'), 3200);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) { /* noop */ } ta.remove(); }
    toast('Copiado al portapapeles');
  }

  /* ------------------------------------------------------- constelación */
  function constellation(canvas) {
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, pts = [], raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(95, Math.round((w * h) / 15000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.16, vy: (Math.random() - 0.5) * 0.16, r: Math.random() * 1.3 + 0.6, g: Math.random() < 0.14 }));
      if (reduce) draw();
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const max = 140;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j]; const dx = a.x - b.x, dy = a.y - b.y; const d = Math.sqrt(dx * dx + dy * dy);
          if (d < max) { ctx.strokeStyle = `rgba(190,205,225,${(1 - d / max) * 0.16})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
      }
      for (const p of pts) {
        ctx.fillStyle = p.g ? 'rgba(227,180,63,.85)' : 'rgba(220,230,242,.55)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        if (!reduce) { p.x += p.vx; p.y += p.vy; if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10; if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10; }
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    resize(); if (!reduce) draw();
    window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }

  /* ------------------------------------------------------------- router */
  /* ======================================================================
     EXPEDIENTE DE POSTULACIÓN (vista imprimible / PDF)
     ====================================================================== */
  const appPhoto = (a) => (a && a.docs && a.docs.foto && a.docs.foto.src) || '';
  function readPhoto(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = reject;
      fr.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const W = 480; const H = 600; const c = document.createElement('canvas'); c.width = W; c.height = H;
          const r = Math.max(W / img.width, H / img.height); const w = img.width * r; const h = img.height * r;
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
          g.drawImage(img, (W - w) / 2, Math.min(0, (H - h) * 0.2), w, h);
          resolve(c.toDataURL('image/jpeg', 0.86));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  const Dossier = {
    title: (seg) => `Expediente ${seg[1] || ''}`.trim(),
    render(seg) {
      const a = findApplication(seg[1] || '');
      if (!a) return notFound('No encontramos ese expediente. Revise el número de postulación.');
      const fee = D.fees[a.type] || { label: (TIER[a.type] || {}).name || a.type, price: a.fee };
      const isSample = D.sampleApplications.some((x) => x.id === a.id);
      const photo = appPhoto(a);
      const name = `${a.nombre} ${a.apellidos}`.trim();
      const v = (x) => (x && String(x).trim() ? esc(x) : '<span class="dz-na">No indicado</span>');
      const lines = (x) => String(x || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const camps = a.campanas || [];
      const won = camps.filter((c) => c.resultado === 'Ganada').length;
      const docs = a.docs || {};
      const docRows = [['CV documentado', docs.cv], a.type === 'estudiante' ? ['Constancia de estudios', docs.constancia] : null, ['Fotografía profesional', docs.foto]]
        .filter(Boolean).concat((docs.titulos || []).map((f) => ['Título / certificado', f]));
      const PAGO = { tarjeta: 'Tarjeta de crédito o débito', paypal: 'PayPal', transferencia: 'Transferencia bancaria' };
      const [stLabel] = STATUS_LABEL[a.status] || [a.status];
      const sec = (n, title, body) => `<section class="dz-sec"><h2 class="dz-h"><span>${n}</span>${title}</h2>${body}</section>`;
      const kv = (rows) => `<dl class="dz-kv">${rows.map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>`;

      return `<div data-view="dossier" class="dossier">
  <div class="dossier__bar">
    <div class="container dossier__barin">
      <a class="btn btn--text small" href="#/seguimiento/${esc(a.id)}">${icon('back')}Volver al seguimiento</a>
      <span class="dossier__hint">${icon('print', 'ico--sm')}<span>En el diálogo de impresión elija <b>Guardar como PDF</b>.</span></span>
      <button type="button" class="btn btn--gold" data-dz-print>${icon('doc')}Descargar PDF</button>
    </div>
  </div>

  <article class="dz-sheet">
    <header class="dz-head">
      <div class="dz-brand">${emblem()}<div><b>GOBERNA</b><span>Consultoría Política</span></div><i></i><div class="dz-net">Red Internacional<br>de Consultores</div></div>
      <div class="dz-doc"><span>Expediente de postulación</span><b>${esc(a.id)}</b><small>${esc(D.cohort.name)}</small></div>
    </header>

    <div class="dz-id">
      <div class="dz-photo">${photo ? `<img src="${esc(photo)}" alt="Fotografía de ${esc(name)}">` : `<span>${esc(initials(name))}</span>`}</div>
      <div class="dz-who">
        <div class="dz-kicker">Postulante · ${esc(fee.label)}</div>
        <h1>${esc(a.nombre)} <b>${esc(a.apellidos)}</b></h1>
        <div class="dz-bar"></div>
        <p class="dz-role">${v(a.cargo)}${a.organizacion ? ` · ${esc(a.organizacion)}` : ''}</p>
        <div class="dz-tags">${(a.areas || []).map((x) => `<span>${esc(AREA[x] ? AREA[x].name : x)}</span>`).join('')}</div>
      </div>
      <aside class="dz-box">
        <div><small>Fecha de envío</small><b>${fmtDate(a.createdAt)}</b></div>
        <div><small>Derecho de postulación</small><b>${usd(a.fee)} · pagado</b></div>
        <div><small>Método de pago</small><b>${esc(PAGO[a.payment] || 'Pasarela en línea')}</b></div>
        <div><small>Estado</small><b>${esc(stLabel)}</b></div>
      </aside>
    </div>

    ${sec('01', 'Datos personales y de contacto', kv([
      ['Nombres', v(a.nombre)], ['Apellidos', v(a.apellidos)],
      ['Correo electrónico', v(a.email)], ['Teléfono / WhatsApp', v(a.telefono)],
      ['País de residencia', v(a.pais)], ['Ciudad', v(a.ciudad)],
      ['Nacionalidad', v(a.nacionalidad)], ['LinkedIn', v(a.linkedin)],
      ['Sitio web o portafolio', v(a.web)]
    ]))}

    ${sec('02', 'Perfil profesional', kv([
      ['Experiencia en consultoría', a.anios ? esc(a.anios) + ' años' : v('')], ['Cargo actual', v(a.cargo)],
      ['Organización', v(a.organizacion)], ['Idiomas', v(a.idiomas)],
      ['Áreas solicitadas', (a.areas || []).map((x) => esc(AREA[x] ? AREA[x].name : x)).join(' · ') || v('')]
    ]) + `<div class="dz-text"><h3>Resumen de trayectoria</h3><p>${v(a.resumen)}</p></div>
      <div class="dz-text"><h3>Motivación para integrar la RIC</h3><p>${v(a.motivacion)}</p></div>`)}

    ${sec('03', 'Formación académica', `<table class="dz-table"><thead><tr><th style="width:60px">Año</th><th>Título o programa</th><th>Nivel</th><th>Institución</th></tr></thead><tbody>
      ${(a.formacion || []).filter((f) => f.titulo || f.institucion).map((f) => `<tr><td class="dz-num">${esc(f.anio)}</td><td><b>${esc(f.titulo)}</b></td><td>${esc(f.grado)}</td><td>${esc(f.institucion)}</td></tr>`).join('') || '<tr><td colspan="4" class="dz-na">Sin registros</td></tr>'}
      </tbody></table>
      ${lines(a.certificaciones).length ? `<div class="dz-text"><h3>Certificaciones y cursos</h3><ul class="dz-list">${lines(a.certificaciones).map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}`)}

    ${sec('04', `Campañas y encargos <em>${camps.length} declaradas${camps.length ? ` · ${won} ganadas` : ''}</em>`, camps.length ? `<table class="dz-table"><thead><tr><th style="width:60px">Año</th><th>Cargo en disputa o encargo</th><th>Tipo</th><th>País</th><th>Rol</th><th style="width:84px">Resultado</th></tr></thead><tbody>
      ${camps.map((c) => `<tr><td class="dz-num">${esc(c.anio)}</td><td><b>${esc(c.cliente)}</b>${c.evidencia ? `<span class="dz-ev">Evidencia: ${esc(c.evidencia)}</span>` : ''}</td><td>${esc(c.tipo || '—')}</td><td>${esc(c.pais)}</td><td>${esc(c.rol)}</td><td><span class="dz-res dz-res--${c.resultado === 'Ganada' ? 'win' : c.resultado === 'Perdida' ? 'lose' : 'wip'}">${esc(c.resultado)}</span></td></tr>`).join('')}
      </tbody></table>` : `<p class="dz-na">Postulación de estudiante sin campañas registradas.</p>`)}

    ${sec('05', 'Producción intelectual', lines(a.produccion).length ? `<ul class="dz-list">${lines(a.produccion).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="dz-na">No indicada.</p>')}

    ${sec('06', 'Documentación y referencias', `<div class="dz-cols">
      <div><h3>Documentos adjuntos</h3><ul class="dz-docs">${docRows.map(([k, f]) => `<li class="${f ? 'is-ok' : ''}"><i>${icon(f ? 'check' : 'close', 'ico--sm')}</i><span><b>${k}</b>${f ? `${esc(f.name)} · ${fileSize(f.size)}` : 'No adjuntado'}</span></li>`).join('')}</ul></div>
      <div><h3>Referencias profesionales</h3><ul class="dz-refs">${(a.referencias || []).map((r) => `<li><b>${esc(r.nombre)}</b><span>${esc(r.cargo)}</span><span>${esc(r.contacto)}</span></li>`).join('') || '<li class="dz-na">Sin referencias</li>'}</ul></div>
    </div>`)}

    ${sec('07', 'Declaraciones', `<ul class="dz-decl">
      <li><i>${icon('check', 'ico--sm')}</i>Declaró bajo juramento que la información y los documentos presentados son verdaderos y autorizó su verificación.</li>
      <li><i>${icon('check', 'ico--sm')}</i>Se comprometió a cumplir el Código de Ética de la Red Internacional de Consultores.</li>
      <li><i>${icon('check', 'ico--sm')}</i>Autorizó el tratamiento de sus datos personales para el proceso de admisión.</li>
    </ul>
    <div class="dz-sign"><div><span></span><small>Firma del postulante · aceptación electrónica del ${fmtDate(a.createdAt)}</small></div><div><span></span><small>Recepción · Comité de Admisión RIC</small></div></div>`)}

    <footer class="dz-foot">
      <span>${emblem()}Goberna · Red Internacional de Consultores</span>
      <span>Documento confidencial · uso exclusivo del Comité de Admisión${isSample ? ' · <b>modelo con datos de ejemplo</b>' : ''}</span>
      <span>${esc(a.id)}</span>
    </footer>
  </article>
</div>`;
    },
    mount(root) {
      const view = $('[data-view]', root); if (!view) return;
      view.addEventListener('click', (e) => {
        if (!e.target.closest('[data-dz-print]')) return;
        if (!IN_FRAME) { window.print(); return; }
        const id = (location.hash.split('/')[2] || '').toUpperCase();
        if (SAMPLE_PDF[id]) saveFile(SAMPLE_PDF[id], `Expediente_${id}.pdf`);
        else toast('En esta vista no se puede imprimir. Abra la plataforma en el navegador para guardar el PDF.');
      });
    }
  };

  /* ======================================================================
     BOLSA DE TRABAJO
     ====================================================================== */
  const Jobs = {
    title: 'Bolsa de trabajo',
    render() {
      return `<div data-view="jobs">
<section class="phead on-dark">
  <div class="container">
    <div class="crumbs"><a href="#/">La Red</a><span>/</span><span>Bolsa de trabajo</span></div>
    <h1>Bolsa de trabajo</h1>
    <p class="lead">Conoce las oportunidades: candidaturas, partidos y gobiernos piden consultores a GOBERNA.</p>
  </div>
</section>
<section class="section section--tight">
  <div class="container container--narrow">
    <div class="jobs jobs--locked" aria-hidden="true">${[0, 1, 2, 3].map(() => lockedJob()).join('')}</div>
    <div class="panel jobs__lock">
      ${icon('lock', 'ico--lg')}
      <h2>El contenido de la bolsa es exclusivo para miembros</h2>
      <p>Hay encargos abiertos de candidaturas, partidos y gobiernos. Los miembros de la RIC los ven y se postulan desde su panel.</p>
      <div class="jobs__gate">
        <a class="btn btn--gold" href="#/postular">Sé parte de la RIC</a>
        <a class="btn btn--line" href="#/portal/bolsa">Ya soy miembro · Ingresar</a>
      </div>
    </div>
    <div class="clients--min jobs__cta">
      <h2 class="section-title">¿Buscas un consultor para tu proyecto?</h2>
      <p class="lead">Cuéntanos tu encargo y lo ofrecemos a los consultores de la Red.</p>
      <div style="margin-top:22px"><button class="btn btn--navy" data-lead="">Publicar un encargo</button></div>
    </div>
  </div>
</section>
</div>`;
    },
    mount() { if (store.get('session', null)) location.replace('#/portal/bolsa'); }
  };

  const ROUTES = { '': Home, bolsa: Jobs, directorio: Directory, consultor: Profile, membresia: Membership, postular: Apply, seguimiento: Tracking, portal: Portal, comite: Committee, verificar: Verify, expediente: Dossier };
  const NAV_KEY = { consultor: 'directorio', seguimiento: 'portal', postular: '', bolsa: '' };
  let cleanups = [];
  function onCleanup(fn) { if (typeof fn === 'function') cleanups.push(fn); }

  function router(opts) {
    const keep = !!(opts && opts.keepScroll);
    cleanups.splice(0).forEach((f) => { try { f(); } catch (e) { /* noop */ } });
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = raw.split('?');
    const seg = path.split('/').filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch (e) { return s; } });
    const params = new URLSearchParams(qs || '');
    const View = ROUTES[seg[0] || ''];
    const app = $('#app');
    if (!View) { app.innerHTML = notFound(); document.title = 'Página no encontrada · Goberna RIC'; return; }
    app.innerHTML = View.render(seg, params);
    const t = typeof View.title === 'function' ? View.title(seg) : View.title;
    document.title = `${t} · RIC Goberna`;
    if (View.mount) View.mount(app, seg, params);
    document.body.classList.toggle('route-home', !seg[0]);
    document.body.dataset.route = seg[0] || 'inicio';
    const key = NAV_KEY[seg[0]] ?? (seg[0] || '');
    $$('#nav [data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === key));
    closeMenu();
    const s = params.get('s');
    if (s && document.getElementById(s)) setTimeout(() => document.getElementById(s).scrollIntoView({ behavior: 'smooth' }), 60);
    else if (!keep) window.scrollTo(0, 0);
  }

  function closeMenu() { $('#topbar').classList.remove('is-open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }

  /* ------------------------------------------------------------- init */
  document.addEventListener('click', (e) => {
    const lead = e.target.closest('[data-lead]'); if (lead) { e.preventDefault(); openLead(lead.dataset.lead); return; }
    const rec = e.target.closest('[data-recommend]'); if (rec) { openRecommend(rec.dataset.recommend); return; }
    if (e.target.closest('[data-code]')) { e.preventDefault(); openCode(); return; }
    const pp = e.target.closest('[data-plans-pop]'); if (pp) { openPlansPop(+pp.dataset.plansPop); return; }
    const jb = e.target.closest('[data-job]');
    if (jb) { if (store.get('session', null) || jb.closest('[data-view="portal"]')) toast('Listo: GOBERNA recibió tu interés en este encargo y te escribirá.'); else { toast('Para acceder a los encargos, sé parte de la RIC.'); location.hash = '#/postular'; } return; }
    const cp = e.target.closest('[data-copy]'); if (cp) { e.preventDefault(); copy(cp.dataset.copy); return; }
    const sc = e.target.closest('[data-scrollto]'); if (sc) { const t = document.getElementById(sc.dataset.scrollto); if (t) t.scrollIntoView({ behavior: 'smooth' }); return; }
    const dl = e.target.closest('a[download]');
    if (dl && IN_FRAME) { e.preventDefault(); saveFile(dl.getAttribute('href'), dl.getAttribute('download')); return; }
    if (e.target.closest('#menuBtn')) { const tb = $('#topbar'); const open = !tb.classList.contains('is-open'); tb.classList.toggle('is-open', open); $('#menuBtn').setAttribute('aria-expanded', String(open)); }
  });
  $$('[data-ext]').forEach((a) => { const u = D.links[a.dataset.ext]; if (u && u !== '#') { a.href = u; a.target = '_blank'; a.rel = 'noopener'; } else a.addEventListener('click', (e) => e.preventDefault()); });
  $('#year').textContent = new Date().getFullYear();
  const onScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  window.addEventListener('hashchange', router);
  router();
})();
