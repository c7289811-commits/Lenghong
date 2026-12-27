'use strict';
let sb, me = null;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = (v) => '$' + Number(v || 0).toFixed(2);
const khr = (v) => Math.round(Number(v || 0) * 4000).toLocaleString('en-US') + '៛';
const when = (v) => new Date(v).toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh', dateStyle: 'short', timeStyle: 'short' });
const ROLE_KM = { admin: 'Admin', staff: 'បុគ្គលិក', customer: 'អតិថិជន' };

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.add('hidden'), 3500);
}
// រាល់ការហៅ Supabase ឆ្លងកាត់ទីនេះ ដើម្បីបង្ហាញ error
async function q(promise) {
  const { data, error } = await promise;
  if (error) { toast('⚠️ ' + error.message); throw error; }
  return data;
}
window.addEventListener('unhandledrejection', (e) => console.error(e.reason));

function modal(html) {
  closeModal();
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = `<div class="card">${html}</div>`;
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) closeModal(); });
  document.body.appendChild(d);
  return d;
}
function closeModal() { $$('.modal').forEach((m) => m.remove()); }

async function boot(render) {
  try {
    const res = await fetch('/api/config');
    const cfg = await res.json();
    if (!res.ok) throw new Error(cfg.error);
    sb = window.supabase.createClient(cfg.url, cfg.key);
  } catch (err) {
    $('#app').innerHTML = `<div class="card auth"><h2>⚙️ មិនទាន់ភ្ជាប់ Supabase</h2><p>${esc(err.message)}</p></div>`;
    return;
  }
  let uid;
  sb.auth.onAuthStateChange((event, session) => {
    // setTimeout: supabase-js មិនអនុញ្ញាតឱ្យ query ផ្ទាល់ក្នុង callback នេះ
    setTimeout(async () => {
      if (event === 'PASSWORD_RECOVERY') return newPasswordForm();
      const next = session?.user?.id || null;
      if (next === uid) return;
      uid = next;
      closeModal();
      me = null;
      if (!session) return authForm('login');
      me = await q(sb.from('profiles').select('*').eq('id', next).maybeSingle());
      if (!me || !me.is_active) { toast('គណនីត្រូវបានបិទ'); return sb.auth.signOut(); }
      render();
    });
  });
}

function authForm(mode) {
  const reg = mode === 'register', forgot = mode === 'forgot';
  $('#app').innerHTML = `
    <form class="card auth">
      <h2>☕ ${reg ? 'ចុះឈ្មោះ' : forgot ? 'ភ្លេចពាក្យសម្ងាត់' : 'ចូលប្រើប្រាស់'}</h2>
      ${reg ? '<label>ឈ្មោះ</label><input name="full_name" required maxlength="120"><label>លេខទូរស័ព្ទ</label><input name="phone" type="tel">' : ''}
      <label>Email</label><input name="email" type="email" required autocomplete="email">
      ${forgot ? '' : `<label>ពាក្យសម្ងាត់</label><input name="password" type="password" required minlength="8" autocomplete="${reg ? 'new-password' : 'current-password'}">`}
      <button class="primary">${reg ? 'បង្កើតគណនី' : forgot ? 'ផ្ញើ Link' : 'ចូល'}</button>
      <a data-mode="${reg || forgot ? 'login' : 'register'}">${reg || forgot ? '← ត្រឡប់ទៅ Login' : 'ចុះឈ្មោះថ្មី'}</a>
      ${reg || forgot ? '' : '&nbsp;&nbsp;<a data-mode="forgot">ភ្លេចពាក្យសម្ងាត់?</a>'}
    </form>`;
  $$('[data-mode]').forEach((a) => (a.onclick = () => authForm(a.dataset.mode)));
  $('form').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const btn = $('form button');
    btn.disabled = true;
    try {
      if (forgot) {
        await q(sb.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin }));
        toast('សូមពិនិត្យ Email របស់អ្នក');
      } else if (reg) {
        const data = await q(sb.auth.signUp({ email: f.email, password: f.password,
          options: { data: { full_name: f.full_name, phone: f.phone }, emailRedirectTo: location.origin } }));
        if (!data.session) { authForm('login'); toast('សូមចុច Link ក្នុង Email ដើម្បីបញ្ជាក់ រួច Login'); }
      } else {
        const data = await q(sb.auth.signInWithPassword({ email: f.email, password: f.password }));
        await sb.from('activity_logs').insert({ user_id: data.user.id, email: f.email, action: 'login', details: navigator.userAgent.slice(0, 200) });
      }
    } finally { btn.disabled = false; }
  };
}

function newPasswordForm() {
  const d = modal('<form><h3>ពាក្យសម្ងាត់ថ្មី</h3><input type="password" minlength="8" required><p><button class="primary">រក្សាទុក</button></p></form>');
  $('form', d).onsubmit = async (e) => {
    e.preventDefault();
    await q(sb.auth.updateUser({ password: $('input', d).value }));
    closeModal(); toast('បានប្ដូរពាក្យសម្ងាត់');
  };
}

// ---------- កុម្ម៉ង់ (ប្រើរួមគ្នា) ----------
async function fetchOrders(build) {
  const orders = await q(build(sb.from('orders').select('*')).order('order_id', { ascending: false }).limit(100));
  const items = orders.length
    ? await q(sb.from('order_items').select('*').in('order_id', orders.map((o) => o.order_id)).order('order_item_id'))
    : [];
  orders.forEach((o) => (o.items = items.filter((i) => i.order_id === o.order_id)));
  return orders;
}
const itemLine = (i) => `${i.quantity}× ${esc(i.product_name)} <span class="muted">(${esc(i.variant_type)}, ${esc(i.size)}, ស្ករ ${esc(i.sugar_level)}, ទឹកកក ${esc(i.ice_level)}${i.addons_text ? ', + ' + esc(i.addons_text) : ''})</span>`;

function orderCard(o, staff) {
  const cancelled = o.order_status === 'បោះបង់';
  const paid = o.payment_status === 'paid';
  const canCancel = !cancelled && (staff ? !paid || me.role === 'admin' : !paid && o.order_status === 'កំពុងឆុង');
  return `<div class="card" data-order="${o.order_id}">
    <div class="row"><b>${esc(o.order_number)}</b><span class="muted">${when(o.created_at)}</span></div>
    <div class="row">
      <span class="tag ${cancelled ? 'bad' : o.order_status === 'រួចរាល់' ? 'ok' : ''}">${esc(o.order_status)}</span>
      <span class="tag ${paid ? 'ok' : ''}">${paid ? 'បានទូទាត់' : 'មិនទាន់ទូទាត់'} • ${esc(o.payment_method)}</span>
    </div>
    <div class="muted">${esc(o.branch_id)} • ${esc(o.order_type)} ${o.table_no ? '• តុ ' + esc(o.table_no) : ''}
      ${o.delivery_address ? '• ' + esc(o.delivery_address) : ''} ${o.contact_phone ? '• ' + esc(o.contact_phone) : ''}</div>
    ${o.items.map((i) => `<div class="line">${itemLine(i)}</div>`).join('')}
    ${o.notes ? `<div class="muted">📝 ${esc(o.notes)}</div>` : ''}
    <div class="row"><span class="total">${usd(o.total_amount_usd)}</span><span class="muted">${khr(o.total_amount_usd)}</span></div>
    <div class="row" style="justify-content:flex-start">
      ${staff && o.order_status === 'កំពុងឆុង' ? '<button class="primary" data-act="ready">✅ រួចរាល់</button>' : ''}
      ${staff && !paid && !cancelled ? '<button data-act="pay">💵 ទូទាត់</button>' : ''}
      ${!staff && !paid && !cancelled && o.payment_method !== 'Cash' ? '<button data-act="qr">📱 KHQR</button>' : ''}
      <button data-act="receipt">🧾 វិក្កយបត្រ</button>
      ${canCancel ? '<button class="danger" data-act="cancel">បោះបង់</button>' : ''}
    </div>
  </div>`;
}

function bindOrderActions(root, orders, reload) {
  $$('[data-order] [data-act]', root).forEach((b) => (b.onclick = async () => {
    const o = orders.find((x) => x.order_id === Number(b.closest('[data-order]').dataset.order));
    const act = b.dataset.act;
    if (act === 'receipt') return showReceipt(o);
    if (act === 'qr') return showKhqr(o.total_amount_usd);
    if (act === 'pay') {
      const d = modal(`<h3>ទូទាត់ ${esc(o.order_number)} — ${usd(o.total_amount_usd)}</h3>
        <div class="row">${['Cash', 'KHQR / ABA', 'ACLEDA'].map((m) => `<button data-m="${m}">${m}</button>`).join('')}</div>`);
      $$('[data-m]', d).forEach((x) => (x.onclick = async () => {
        x.disabled = true;
        await q(sb.rpc('pay_order', { p_order: o.order_id, p_method: x.dataset.m }));
        closeModal(); toast('បានទូទាត់'); reload();
      }));
      return;
    }
    if (act === 'cancel' && !confirm('បោះបង់ ' + o.order_number + '?')) return;
    b.disabled = true;
    try {
      await q(sb.rpc('set_order_status', { p_order: o.order_id, p_status: act === 'ready' ? 'រួចរាល់' : 'បោះបង់' }));
      reload();
    } finally { b.disabled = false; }
  }));
}

function showReceipt(o) {
  modal(`<h3 style="text-align:center">☕ Arabica Coffee</h3>
    <div class="muted" style="text-align:center">${esc(o.order_number)} • ${when(o.created_at)} • ${esc(o.branch_id)}</div>
    ${o.items.map((i) => `<div class="line row"><span>${itemLine(i)}</span><b>${usd(i.subtotal)}</b></div>`).join('')}
    ${Number(o.discount_usd) ? `<div class="row"><span>បញ្ចុះ</span><span>-${usd(o.discount_usd)}</span></div>` : ''}
    <div class="row total"><span>សរុប</span><span>${usd(o.total_amount_usd)}</span></div>
    <div class="row muted"><span>${o.payment_status === 'paid' ? 'បានទូទាត់' : 'មិនទាន់ទូទាត់'} • ${esc(o.payment_method)}</span><span>${khr(o.total_amount_usd)}</span></div>
    <p class="row"><button onclick="print()">🖨️ បោះពុម្ព</button><button data-close>បិទ</button></p>`);
}

async function showKhqr(amount) {
  const row = await q(sb.from('settings').select('value').eq('key', 'khqr').maybeSingle());
  const k = row?.value || {};
  const img = /^(data:image\/|https:\/\/|images\/)/.test(k.qr_image || '') ? k.qr_image : '';
  modal(`<h3>📱 ស្កេនដើម្បីទូទាត់ ${usd(amount)} (${khr(amount)})</h3>
    ${img ? `<img class="qr" src="${esc(img)}" alt="KHQR">` : '<p>ហាងមិនទាន់ដាក់រូប KHQR ទេ សូមទូទាត់នៅបញ្ជរ។</p>'}
    <p>${esc(k.account_name)} ${esc(k.account_number)}</p>
    <p class="muted">បុគ្គលិកនឹងពិនិត្យ និងបញ្ជាក់ការទូទាត់។</p><button data-close>បិទ</button>`);
}

function header(title, extra = '') {
  return `<header><b>${title}</b><span class="sp"></span>${extra}
    <span>${esc(me.full_name)} (${ROLE_KM[me.role]})</span><button id="logout">ចាកចេញ</button></header>`;
}
