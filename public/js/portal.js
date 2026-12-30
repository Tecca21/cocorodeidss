{
  const ORDER = ['received', 'review', 'preparing', 'ready', 'submitted', 'completed'];
  const date = ms => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const field = (label, el) => h('label', {}, label, el);
  const formOf = (kids, label, fn) => { const f = h('form', {}, ...kids, h('p', { className: 'msg' }), h('button', { className: 'btn gold' }, label)); $('.msg', f).setAttribute('role', 'alert'); onSubmit(f, async d => { await fn(d); await load(); }); return f; };

  function card(r, staff) {
    const at = ORDER.indexOf(r.stage);
    const box = h('section', { className: 'panel req' },
      h('header', {}, h('h2', {}, `${DOCS[r.country][r.doc] || NAMES.doc[r.doc]}, ${NAMES.country[r.country]}`), h('b', {}, r.ref)),
      h('p', { className: 'hint' }, `${NAMES.help[r.help]}. Sent ${date(r.created)}`));
    if (staff) box.append(h('p', {}, h('b', {}, r.name), ', ', h('a', { href: 'mailto:' + r.email }, r.email)));
    if (r.notes) box.append(h('p', {}, 'Message: ' + r.notes));
    box.append(r.stage === 'closed' ? h('p', { className: 'msg' }, 'This request is closed.')
      : h('ol', { className: 'track' }, ...ORDER.map((s, i) => { const li = h('li', { className: i < at || r.stage === 'completed' ? 'done' : i === at ? 'now' : '' }, NAMES.stage[s]); if (i === at) li.setAttribute('aria-current', 'step'); return li; })));
    box.append(h('ul', { className: 'log' }, ...r.updates.map(u => h('li', {}, h('time', {}, `${date(u.created)}, ${NAMES.stage[u.stage]}`), u.message))));

    if (staff) {
      const sel = h('select', { name: 'stage' }, ...[...ORDER, 'closed'].map(s => h('option', { value: s, selected: s === r.stage }, NAMES.stage[s])));
      box.append(formOf([field('Stage', sel), field('Message to customer', h('textarea', { name: 'message', required: true, maxLength: 1000 }))], 'Post update', d => act('staff_update', { ...d, ref: r.ref })));
      if (r.review) box.append(formOf([h('p', {}, `Review by ${r.review.display}: “${r.review.body}”`)], r.review.approved ? 'Remove from website' : 'Publish on website', () => act('staff_review', { ref: r.ref, approved: !r.review.approved })));
    } else if (r.review) box.append(h('p', { className: 'msg ok' }, r.review.approved ? 'Your review is on our website. Thank you.' : 'Thank you. Your review is waiting to be published.'));
    else if (r.stage === 'completed') box.append(formOf([h('h3', {}, 'Leave a review'), field('Name to show publicly', h('input', { name: 'display', required: true, maxLength: 60 })), field('Your review', h('textarea', { name: 'body', required: true, minLength: 10, maxLength: 600 }))], 'Send review', d => act('add_review', { ...d, ref: r.ref })));
    return box;
  }

  const { supabaseUrl: url, supabaseKey: key } = window.SITE;
  const auth = url && key ? supabase.createClient(url, key).auth : null;
  const fail = e => { $('#fatal').textContent = e.message; };
  const act = async (name, args) => {
    const { data } = await auth.getSession(); // refreshes an expired session
    if (!data.session) throw new Error('Your session has ended. Please sign in again.');
    return rpc(name, args, data.session.access_token);
  };

  async function load() {
    const session = auth && (await auth.getSession()).data.session;
    $('#out').hidden = !!session; $('#inn').hidden = !session;
    if (!session) { $('#list').replaceChildren(); return; }
    const { email, staff, requests } = await act('portal');
    $('#hello').textContent = staff ? 'All requests' : 'Your requests';
    $('#who').textContent = 'Signed in as ' + email;
    $('#list').replaceChildren(...(requests.length ? requests.map(r => card(r, staff)) : [h('p', { className: 'lead' }, 'There are no requests under this email address. If you used a different one on the form, sign in with that.')]));
  }
  onSubmit($('#login'), async d => {
    if (!auth) throw new Error('This service is not connected yet. Please try again later.');
    const { error } = await auth.signInWithOtp({ email: d.email.trim(), options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) throw new Error(error.status === 429 ? 'Too many sign-in emails were requested. Please wait and try again.' : 'We could not send the email. Please check the address and try again, or contact us with your reference.');
    $('#login').hidden = true; $('#sent').hidden = false;
    $('#sent').textContent = `If ${d.email.trim()} is correct, a sign-in link is on its way. Check your spam folder too.`;
  });
  $('#bye').onclick = () => auth.signOut({ scope: 'local' }).then(load).catch(fail);
  if (/error_description=/.test(location.hash)) fail(new Error('That sign-in link has expired or was already used. Please request a new one.'));
  if (whatsapp()) { $('#wlink').href = whatsapp('Hello, I need help with my request. My reference is '); $('#walt').hidden = false; }
  load().catch(fail);
}
