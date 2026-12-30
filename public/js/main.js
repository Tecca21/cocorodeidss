{
  const form = $('#rform'), doc = $('#doc'), help = $('#help'), done = $('#done');
  for (const [v, t] of Object.entries(NAMES.help)) help.append(h('option', { value: v }, t));
  const fill = () => {
    const c = form.country.value, was = doc.value;
    doc.replaceChildren(h('option', { value: '' }, c ? 'Choose a document' : 'Choose a country first'), ...Object.entries(DOCS[c] || {}).map(([v, t]) => h('option', { value: v }, t)));
    if (DOCS[c]?.[was]) doc.value = was;
  };
  form.addEventListener('change', e => e.target.name === 'country' && fill());
  document.addEventListener('click', e => { const a = e.target.closest('[data-country]'); if (a) { form.country.value = a.dataset.country; fill(); } });
  fill();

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
  if (s.whatsapp) { $('#cwa').textContent = '+' + s.whatsapp.replace(/\D/g, ''); $('#awa').href = whatsapp(); $('#awa').hidden = false; }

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

  // Flags turn towards the pointer.
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) for (const f of document.querySelectorAll('.flag')) {
    f.onpointermove = e => { const b = f.getBoundingClientRect(); f.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 30 + 'deg'); f.style.setProperty('--rx', (.5 - (e.clientY - b.top) / b.height) * 20 + 'deg'); };
    f.onpointerleave = () => { f.style.removeProperty('--ry'); f.style.removeProperty('--rx'); };
  }
}
