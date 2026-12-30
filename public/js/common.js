// Shared by every page.
const $ = (s, el = document) => el.querySelector(s);
const NAMES = {
  country: { us: 'United States', uk: 'United Kingdom', nl: 'Netherlands' },
  doc: { 'driving-licence': 'Driving licence', 'national-id': 'National or state ID card', 'other-id': 'Other photo ID' },
  help: { new: 'First application', renewal: 'Renewal', replacement: 'Lost, stolen or damaged', preparation: 'Preparing my documents', status: 'Application already sent' },
  stage: { received: 'Received', review: 'In review', preparing: 'Preparing documents', ready: 'Ready for you to submit', submitted: 'With the authority', completed: 'Completed', closed: 'Closed' },
};
// Document names as each country uses them.
const DOCS = {
  us: { 'driving-licence': 'Driver’s license', 'national-id': 'State ID card', 'other-id': 'REAL ID or other' },
  uk: { 'driving-licence': 'Driving licence', 'other-id': 'Voter or proof of age ID' },
  nl: { 'driving-licence': 'Driving licence', 'national-id': 'Identity card', 'other-id': 'Not sure yet' },
};
// Builds elements from text only, so nothing typed by a person is ever treated as HTML.
function h(tag, props, ...kids) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids.filter(k => k != null && k !== false));
  return el;
}
// Calls one of the database functions in supabase/migrations.
async function rpc(name, args = {}, token) {
  const { supabaseUrl: url, supabaseKey: key } = window.SITE || {};
  if (!url || !key) throw new Error('This service is not connected yet. Please try again later.');
  let r, j;
  try {
    r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key, ...(token && { Authorization: 'Bearer ' + token }) }, body: JSON.stringify(args) });
    j = r.status === 204 ? null : await r.json();
  } catch { throw new Error('We could not reach the server. Please try again in a moment.'); }
  // P0001 marks messages written for people; anything else is technical.
  if (!r.ok) throw new Error(j?.code === 'P0001' ? j.message : 'Something went wrong. Please check your answers and try again.');
  return j;
}
// WhatsApp link with an optional ready-written message; empty when no number is set.
function whatsapp(text) {
  const n = (window.SITE?.whatsapp || '').replace(/\D/g, '');
  return n && `https://wa.me/${n}${text ? '?text=' + encodeURIComponent(text) : ''}`;
}
function onSubmit(form, fn) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('button', form), msg = $('.msg', form);
    btn.disabled = true; msg.textContent = '';
    try { await fn(Object.fromEntries(new FormData(form))); } catch (err) { msg.textContent = err.message; }
    btn.disabled = false;
  });
}
{
  const nav = $('#nav'), menu = $('#menu');
  const open = on => { nav.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); };
  menu.onclick = () => open(!nav.classList.contains('open'));
  $('#links').onclick = e => e.target.closest('a') && open(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { open(false); menu.focus(); } });
  const s = window.SITE || {}, ent = $('#entity');
  if (ent) ent.textContent = [s.legalName, s.registration].filter(Boolean).join(', ');
}
