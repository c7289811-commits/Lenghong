'use strict';
// ផ្ទាំង User: អតិថិជន (កុម្ម៉ង់) និងបុគ្គលិក (លក់ / ឆុង / តុ / ស្តុក)
let menu, branches, branchId, cart = [], tab, catId = 0, member = null, timer;
const isStaff = () => me.role !== 'customer';

async function renderUser() {
  if (me.role === 'admin' && !new URLSearchParams(location.search).has('pos')) return location.replace('admin.html');
  cart = []; member = null;
  const [b, categories, products, variants, addons] = await Promise.all([
    q(sb.from('branches').select('*').order('id')),
    q(sb.from('categories').select('*').order('sort_order')),
    q(sb.from('products').select('*').order('product_id')),
    q(sb.from('product_variants').select('*')),
    q(sb.from('addons').select('*').eq('is_available', true).order('addon_id'))
  ]);
  branches = b.filter((x) => x.status === 'open' && (me.role !== 'staff' || x.id === me.branch_id));
  menu = { categories: categories.filter((c) => products.some((p) => p.category_id === c.category_id)), products, variants, addons };
  branchId = branches[0]?.id;
  if (!branchId) { $('#app').innerHTML = header('☕ Arabica') + '<main><p>មិនទាន់មានសាខាសម្រាប់អ្នក សូមទាក់ទង Admin។</p></main>'; $('#logout').onclick = () => sb.auth.signOut(); return; }

  const tabs = isStaff()
    ? [['menu', '🧾 លក់ (POS)'], ['orders', '☕ ជួរកុម្ម៉ង់'], ['tables', '🪑 តុ'], ['stock', '📦 ស្តុក'], ['account', '👤 គណនី']]
    : [['menu', '📋 ម៉ឺនុយ'], ['orders', '🧾 កុម្ម៉ង់របស់ខ្ញុំ'], ['account', '👤 គណនី']];
  $('#app').innerHTML = header('☕ Arabica Coffee',
    `<select id="branch" aria-label="សាខា">${branches.map((x) => `<option value="${esc(x.id)}">${esc(x.name_km)}</option>`).join('')}</select>
     ${me.role === 'admin' ? '<a href="admin.html" style="color:#fff">⚙️ Admin</a>' : ''}`) +
    `<nav>${tabs.map(([k, l]) => `<button data-tab="${k}">${l}</button>`).join('')}</nav><main id="main"></main>`;
  $('#logout').onclick = () => sb.auth.signOut();
  $('#branch').onchange = (e) => { branchId = e.target.value; cart = []; go(tab); };
  $$('[data-tab]').forEach((x) => (x.onclick = () => go(x.dataset.tab)));
  go('menu');
}

function go(name) {
  tab = name;
  clearInterval(timer);
  $$('[data-tab]').forEach((x) => x.classList.toggle('on', x.dataset.tab === name));
  ({ menu: viewMenu, orders: viewOrders, tables: viewTables, stock: viewStock, account: viewAccount })[name]();
  if (name === 'orders') timer = setInterval(() => { if (me && !$('.modal') && !document.hidden) viewOrders(); }, 10000);
}

function viewMenu() {
  $('#main').innerHTML = `<div class="shop"><section>
      <div class="chips">${[{ category_id: 0, category_name_km: 'ទាំងអស់' }, ...menu.categories]
        .map((c) => `<button data-cat="${c.category_id}" class="${c.category_id === catId ? 'on' : ''}">${esc(c.category_name_km)}</button>`).join('')}</div>
      <div class="grid">${menu.products.filter((p) => !catId || p.category_id === catId).map((p) => `
        <button class="card prod ${p.is_available ? '' : 'off'}" data-p="${p.product_id}" ${p.is_available ? '' : 'disabled'}>
          <img src="${esc(p.image_url || 'images/espresso.jpg')}" alt="" loading="lazy">
          <div><b>${esc(p.product_name_km)}</b><br><span class="muted">${p.is_available ? 'ចាប់ពី ' + usd(p.price_usd) : 'អស់ហើយ'}</span></div>
        </button>`).join('')}</div>
    </section><aside class="card" id="cart"></aside></div>`;
  $$('[data-cat]').forEach((x) => (x.onclick = () => { catId = Number(x.dataset.cat); viewMenu(); }));
  $$('[data-p]').forEach((x) => (x.onclick = () => customize(Number(x.dataset.p))));
  drawCart();
}

const opts = (list, sel) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
const SIZE_ADD = { S: 0, M: 0.5, L: 1 };

function customize(id) {
  const p = menu.products.find((x) => x.product_id === id);
  const vars = menu.variants.filter((v) => v.product_id === id);
  const d = modal(`<form><h3>${esc(p.product_name_km)}</h3><p class="muted">${esc(p.description)}</p>
    ${vars.length ? `<label>ប្រភេទ</label><select name="variant_type">${opts(vars.map((v) => [v.variant_type, `${v.variant_label_km} — ${usd(v.price_usd)}`]))}</select>` : ''}
    <label>ទំហំ</label><select name="size">${opts([['S', 'S'], ['M', 'M (+$0.50)'], ['L', 'L (+$1.00)']], 'M')}</select>
    <label>ស្ករ</label><select name="sugar_level">${opts([['0%', '0%'], ['50%', '50%'], ['100%', '100%']], '100%')}</select>
    <label>ទឹកកក</label><select name="ice_level">${opts(['គ្មាន', 'តិច', 'ធម្មតា', 'ច្រើន'].map((x) => [x, x]), 'ធម្មតា')}</select>
    <label>គ្រឿងបន្ថែម</label>${menu.addons.map((a) => `<label><input type="checkbox" name="addon" value="${a.addon_id}"> ${esc(a.addon_name_km)} (+${usd(a.price_usd)})</label>`).join('')}
    <label>ចំនួន</label><input name="quantity" type="number" min="1" max="50" value="1" required>
    <p class="row"><button class="primary">ដាក់ចូលកន្ត្រក</button><button type="button" data-close>បិទ</button></p></form>`);
  $('form', d).onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const item = { ...Object.fromEntries(fd), product_id: id, quantity: Number(fd.get('quantity')), addon_ids: fd.getAll('addon').map(Number), name: p.product_name_km };
    delete item.addon;
    const v = vars.find((x) => x.variant_type === item.variant_type);
    // តម្លៃបង្ហាញប៉ុណ្ណោះ — server គណនាតម្លៃពិតម្ដងទៀត
    item.unit = Number(v ? v.price_usd : p.price_usd) + SIZE_ADD[item.size] +
      item.addon_ids.reduce((s, a) => s + Number(menu.addons.find((x) => x.addon_id === a).price_usd), 0);
    cart.push(item);
    closeModal(); drawCart();
  };
}

let form = { order_type: 'Dine-in', payment_method: 'Cash' };
function drawCart() {
  const box = $('#cart');
  if (!box) return;
  const total = cart.reduce((s, i) => s + i.unit * i.quantity, 0);
  const field = (name, label, type = 'text') => `<label>${label}</label><input name="${name}" type="${type}" value="${esc(form[name])}">`;
  box.innerHTML = `<h3>🛒 កន្ត្រក</h3>
    ${cart.length ? cart.map((i, n) => `<div class="line row"><span>${i.quantity}× ${esc(i.name)} <span class="muted">${esc(i.size)}</span></span>
      <span>${usd(i.unit * i.quantity)} <button class="danger" data-rm="${n}" aria-label="លុប">✕</button></span></div>`).join('') : '<p class="muted">មិនទាន់មានមុខទំនិញ</p>'}
    <form id="checkout">
      <label>ប្រភេទ</label><select name="order_type">${opts([['Dine-in', 'ញ៉ាំនៅហាង'], ['Pick-up', 'មកយក'], ['Delivery', 'ដឹកជញ្ជូន']], form.order_type)}</select>
      ${form.order_type === 'Dine-in' ? field('table_no', 'លេខតុ') : ''}
      ${form.order_type === 'Delivery' ? field('delivery_address', 'អាសយដ្ឋាន') + field('contact_phone', 'លេខទូរស័ព្ទ', 'tel') : ''}
      <label>ការទូទាត់</label><select name="payment_method">${opts([['Cash', 'សាច់ប្រាក់'], ['KHQR / ABA', 'KHQR / ABA'], ['ACLEDA', 'ACLEDA']], form.payment_method)}</select>
      ${isStaff() ? `<label>សមាជិក (លេខទូរស័ព្ទ)</label><div class="row" style="flex-wrap:nowrap"><input id="mphone" value="${esc(member?.phone)}"><button type="button" id="mfind">រក</button></div>
        ${member ? `<div class="muted">✅ ${esc(member.full_name)} — ${member.points} ពិន្ទុ</div>` : ''}` : ''}
      ${field('redeem_points', 'ប្ដូរពិន្ទុ (10 ពិន្ទុ = $0.50)', 'number')}
      ${field('notes', 'កំណត់ចំណាំ')}
      ${isStaff() ? '<label><input type="checkbox" name="paid_now"> ទទួលប្រាក់ហើយ</label>' : ''}
      <p class="row total"><span>សរុប</span><span>${usd(total)}</span></p>
      <button class="primary" style="width:100%" ${cart.length ? '' : 'disabled'}>កុម្ម៉ង់</button>
    </form>`;
  $$('[data-rm]', box).forEach((x) => (x.onclick = () => { cart.splice(Number(x.dataset.rm), 1); drawCart(); }));
  const f = $('#checkout');
  f.oninput = (e) => { if (e.target.name) form[e.target.name] = e.target.value; };
  f.order_type.onchange = (e) => { form.order_type = e.target.value; drawCart(); };
  if (isStaff()) $('#mfind').onclick = findMember;
  f.onsubmit = submitOrder;
}

async function findMember() {
  const phone = $('#mphone').value.trim();
  if (!phone) { member = null; return drawCart(); }
  member = await q(sb.from('customers').select('*').eq('phone', phone).maybeSingle());
  if (!member) {
    const name = prompt('មិនទាន់ជាសមាជិក។ បញ្ចូលឈ្មោះដើម្បីចុះឈ្មោះ:');
    if (name) member = await q(sb.from('customers').insert({ full_name: name, phone }).select().single());
  }
  drawCart();
}

async function submitOrder(e) {
  e.preventDefault();
  const paidNow = e.target.paid_now?.checked;
  const btn = $('button.primary', e.target);
  btn.disabled = true;
  try {
    const id = await q(sb.rpc('place_order', { p: {
      ...form, redeem_points: parseInt(form.redeem_points, 10) || 0, branch_id: branchId, customer_id: member?.customer_id || null,
      items: cart.map(({ name, unit, ...i }) => i)
    } }));
    cart = []; member = null; form = { order_type: 'Dine-in', payment_method: 'Cash' };
    if (paidNow) await q(sb.rpc('pay_order', { p_order: id, p_method: (await q(sb.from('orders').select('payment_method').eq('order_id', id).single())).payment_method }));
    toast('✅ កុម្ម៉ង់ ORD-' + id);
    const o = (await fetchOrders((s) => s.eq('order_id', id)))[0];
    drawCart();
    if (!isStaff() && o.payment_method !== 'Cash') showKhqr(o.total_amount_usd);
    else showReceipt(o);
  } finally { btn.disabled = false; }
}

async function viewOrders() {
  const orders = await fetchOrders((s) => isStaff() ? s.eq('branch_id', branchId) : s);
  if (tab !== 'orders') return;
  $('#main').innerHTML = `<h2>${isStaff() ? 'ជួរកុម្ម៉ង់' : 'កុម្ម៉ង់របស់ខ្ញុំ'}</h2>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(270px,1fr))">${orders.map((o) => orderCard(o, isStaff())).join('') || '<p class="muted">មិនទាន់មានកុម្ម៉ង់</p>'}</div>`;
  bindOrderActions($('#main'), orders, viewOrders);
}

async function viewTables() {
  const rows = await q(sb.from('dining_tables').select('*').eq('branch_id', branchId).order('id'));
  if (tab !== 'tables') return;
  $('#main').innerHTML = `<h2>តុ</h2><p class="muted">ចុចលើតុ ដើម្បីប្ដូរ ទំនេរ / មានភ្ញៀវ</p><div class="grid">${rows.map((t) => `
    <button class="card" data-t="${t.id}"><b>${esc(t.table_no)}</b><br><span class="muted">${esc(t.zone)}</span><br>
    <span class="tag ${t.status === 'free' ? 'ok' : 'bad'}">${t.status === 'free' ? 'ទំនេរ' : 'មានភ្ញៀវ ' + esc(t.guest_name)}</span></button>`).join('')}</div>`;
  $$('[data-t]').forEach((x) => (x.onclick = async () => {
    const t = rows.find((r) => r.id === Number(x.dataset.t));
    await q(sb.from('dining_tables').update({ status: t.status === 'free' ? 'occupied' : 'free', guest_name: null }).eq('id', t.id));
    viewTables();
  }));
}

async function viewStock() {
  const [stock, ings] = await Promise.all([
    q(sb.from('branch_stock').select('*').eq('branch_id', branchId).order('ingredient_id')),
    q(sb.from('ingredients').select('*'))
  ]);
  if (tab !== 'stock') return;
  $('#main').innerHTML = `<h2>ស្តុក</h2><div class="scroll"><table><tr><th>គ្រឿងផ្សំ</th><th>នៅសល់</th><th></th></tr>${stock.map((s) => {
    const g = ings.find((i) => i.ingredient_id === s.ingredient_id);
    return `<tr><td>${esc(g.name_km)}</td><td><span class="tag ${Number(s.stock_quantity) <= Number(s.low_stock_alert) ? 'bad' : 'ok'}">${Number(s.stock_quantity)} ${esc(g.unit)}</span></td>
      <td><button data-r="${s.ingredient_id}">+ បន្ថែម</button></td></tr>`;
  }).join('')}</table></div>`;
  $$('[data-r]').forEach((x) => (x.onclick = async () => {
    const amount = Number(prompt('ចំនួនដែលបន្ថែម:'));
    if (!(amount > 0)) return;
    await q(sb.rpc('restock', { p_branch: branchId, p_ingredient: Number(x.dataset.r), p_amount: amount }));
    viewStock();
  }));
}

async function viewAccount() {
  const [c, b] = await Promise.all([
    q(sb.from('customers').select('*').eq('user_id', me.id).maybeSingle()),
    q(sb.from('branches').select('*').eq('id', branchId).maybeSingle())
  ]);
  if (tab !== 'account') return;
  $('#main').innerHTML = `<div class="kpis">
      <div class="card">ពិន្ទុ<b>${c?.points ?? 0}</b></div><div class="card">ចំណាយសរុប<b>${usd(c?.total_spent_usd)}</b></div></div>
    <form class="card" id="pf"><h3>ព័ត៌មានផ្ទាល់ខ្លួន</h3><div class="muted">${esc(me.email)}</div>
      <label>ឈ្មោះ</label><input name="full_name" value="${esc(me.full_name)}" required>
      <label>លេខទូរស័ព្ទ</label><input name="phone" value="${esc(me.phone)}">
      <p class="row"><button class="primary">រក្សាទុក</button><button type="button" id="pw">ប្ដូរពាក្យសម្ងាត់</button></p></form>
    <div class="card" style="margin-top:12px"><h3>📍 ${esc(b.name_km)}</h3>${esc(b.address)}<br>🕒 ${esc(b.hours)} • 📞 ${esc(b.phone)}<br>
      ${/^https:\/\//.test(b.map_url || '') ? `<a href="${esc(b.map_url)}" target="_blank" rel="noopener">មើលផែនទី</a>` : ''}</div>`;
  $('#pw').onclick = newPasswordForm;
  $('#pf').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    await q(sb.from('profiles').update(f).eq('id', me.id));
    Object.assign(me, f); toast('បានរក្សាទុក');
  };
}

boot(renderUser);
