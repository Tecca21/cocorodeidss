{
  const form = $('#rform'), doc = $('#doc'), help = $('#help'), done = $('#done');
  for (const [v, t] of Object.entries(NAMES.help)) help.append(h('option', { value: v }, t));
  let want = '';
  const fill = () => {
    const c = form.country.value, was = doc.value || want;
    doc.replaceChildren(h('option', { value: '' }, c ? 'Choose a document' : 'Choose a country first'), ...Object.entries(DOCS[c] || {}).map(([v, t]) => h('option', { value: v }, t)));
    if (DOCS[c]?.[was]) doc.value = was;
  };
  form.addEventListener('change', e => e.target.name === 'country' && fill());
  document.addEventListener('click', e => { const a = e.target.closest('[data-country]'); if (a) { form.country.value = a.dataset.country; fill(); } });
  document.addEventListener('click', e => {
    const a = e.target.closest('.act'); if (!a) return;
    if (a.dataset.help) help.value = a.dataset.help;
    if (a.dataset.doc) { want = a.dataset.doc; doc.value = ''; fill(); }
  });
  fill();

  // Hero country buttons: the globe turns (globe.js) and this line says who issues documents there.
  const FACT = {
    us: 'State motor vehicle agencies issue driver’s licenses and state ID cards.',
    uk: 'DVLA and DVA issue driving licences. There is no national ID card.',
    nl: 'Municipalities and RDW handle driving licences. Municipalities handle ID cards.',
  };
  const chips = document.querySelectorAll('.chips button');
  chips.forEach(b => b.addEventListener('click', () => {
    chips.forEach(c => c.setAttribute('aria-pressed', c === b));
    $('#fact').replaceChildren(FACT[b.dataset.country] + ' ', h('a', { href: '#' + b.dataset.country }, 'See how it works'));
  }));

  onSubmit(form, async d => {
    const ref = await rpc('submit_request', { ...d, ack: d.ack === 'on' });
    const wa = whatsapp(`Hello, I sent a request on your website. My reference is ${ref}.`);
    done.replaceChildren(...[
      h('h3', {}, 'Your request has been sent'),
      h('div', { className: 'codes' }, h('div', {}, 'Reference', h('b', {}, ref))),
      wa && h('p', {}, 'Please keep your reference. For the quickest reply, send it to us on WhatsApp.'),
      wa && h('a', { className: 'btn gold', href: wa, rel: 'noopener', style: 'margin:18px 0 26px' }, 'Continue on WhatsApp'),
      h('p', {}, `You can also follow it in the portal: sign in with ${d.email.trim()} and we will email you a link.`),
      h('a', { className: 'btn line', href: 'portal.html', style: 'margin-top:18px' }, 'Open customer portal'),
    ].filter(Boolean));
    form.hidden = true; done.hidden = false; done.focus();
  });

  const s = window.SITE || {};
  if (s.email) { $('#cmail').textContent = s.email; $('#amail').href = 'mailto:' + s.email; $('#byemail').hidden = false; }
  if (s.whatsapp) { $('#cwa').textContent = '+' + s.whatsapp.replace(/\D/g, ''); $('#awa').href = whatsapp(); $('#awa').hidden = false; $('#dockwa').href = whatsapp(); $('#dockwa').hidden = false; }

  if (s.supabaseUrl) rpc('public_reviews').then(list => {
    if (!list.length) return;
    $('#rnote').textContent = 'Each review was written from the portal of a customer whose request we completed.';
    $('#quotes').append(...list.map(v => h('blockquote', {}, v.body, h('footer', {}, `${v.display}, ${DOCS[v.country][v.doc] || NAMES.doc[v.doc]}, ${NAMES.country[v.country]}`))));
  }).catch(() => {});

  // Mark the section being read in the navigation.
  const links = [...document.querySelectorAll('.links a[href^="#"]')];
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50%' });
  links.forEach(a => seen.observe($(a.hash)));

  // The floating buttons step aside at the top and wherever their own destination is on screen.
  const dock = $('#dock'), near = new Set();
  const dockEye = new IntersectionObserver(es => { es.forEach(e => near[e.isIntersecting ? 'add' : 'delete'](e.target)); dock.classList.toggle('show', !near.size); }, { rootMargin: '0px 0px -15% 0px' });
  ['#home', '#request', '#contact', '.foot'].forEach(q => dockEye.observe($(q)));

  if (matchMedia('(prefers-reduced-motion:no-preference)').matches) {
    // Cards, flags and the emblem lean towards the pointer.
    if (matchMedia('(hover:hover)').matches) for (const f of document.querySelectorAll('.flag,[data-tilt]')) {
      const set = (k, v) => f.style.setProperty(k, v);
      f.onpointermove = e => { const b = f.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; set('--ry', (x - .5) * 18 + 'deg'); set('--rx', (.5 - y) * 14 + 'deg'); set('--mx', x * 100 + '%'); set('--my', y * 100 + '%'); };
      f.onpointerleave = () => ['--ry', '--rx', '--mx', '--my'].forEach(k => f.style.removeProperty(k));
    }
    // Flags wave: each is drawn as narrow strips that rise and fall, more so away from the pole.
    for (const img of document.querySelectorAll('.flag img')) {
      const W = 640, H = 480, pad = 34, c = h('canvas', { width: W, height: H + pad * 2 }), g = c.getContext('2d'), src = new Image();
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', img.alt);
      let on = false;
      const paint = ms => {
        if (!on) return;
        g.clearRect(0, 0, W, H + pad * 2);
        for (let x = 0; x < W; x += 2) {
          const d = x / W, p = d * 8.5 - ms / 420, y = pad + Math.sin(p) * 28 * Math.sqrt(d), light = Math.cos(p) * .24 * Math.sqrt(d);
          g.drawImage(src, x, 0, 2, H, x, y, 2, H);
          g.fillStyle = light > 0 ? `rgba(7,18,39,${light})` : `rgba(255,255,255,${-light})`; g.fillRect(x, y, 2, H);
        }
        requestAnimationFrame(paint);
      };
      src.onload = () => {
        img.replaceWith(c); c.closest('.flag').classList.add('wave');
        new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(paint); }).observe(c);
      };
      src.src = img.src;
    }
  }
}
