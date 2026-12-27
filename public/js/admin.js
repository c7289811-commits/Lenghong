'use strict';
// ផ្ទាំង Admin — សិទ្ធិពិតត្រូវបានការពារដោយ RLS ក្នុង Supabase (មិនមែនដោយ JavaScript ទេ)
let refs = {}, page = 'dashboard';

const T = (label, o = {}) => ({ label, type: 'text', ...o });
const N = (label, o = {}) => ({ label, type: 'number', ...o });
const B = (label) => ({ label, type: 'bool' });
const S = (label, options, o = {}) => ({ label, type: 'select', options, ...o });
const REF = (label, table, key, name, o = {}) => S(label, () => refs[table].map((r) => [r[key], r[name]]), o);
const branchF = () => REF('សាខា', 'branches', 'id', 'name_km', { required: true });
const productF = () => REF('មុខទំនិញ', 'products', 'product_id', 'product_name_km', { required: true, num: true });
const ingF = (o = { required: true }) => REF('គ្រឿងផ្សំ', 'ingredients', 'ingredient_id', 'name_km', { num: true, ...o });

// តារាងដែល Admin គ្រប់គ្រង
const TABLES = {
  products: { title: '🥤 មុខទំនិញ', pk: ['product_id'], fields: {
    category_id: REF('ប្រភេទ', 'categories', 'category_id', 'category_name_km', { required: true, num: true }),
    product_name_km: T('ឈ្មោះ (ខ្មែរ)', { required: true }), product_name: T('ឈ្មោះ (EN)', { required: true }),
    price_usd: N('តម្លៃ $', { required: true }), is_available: B('មានលក់'), image_url: T('រូបភាព (images/… ឬ https://…)'), description: T('ពិពណ៌នា') } },
  product_variants: { title: '🧊 ក្តៅ/ទឹកកក', pk: ['variant_id'], fields: {
    product_id: productF(), variant_type: S('ប្រភេទ', () => ['Hot', 'Iced', 'Frappe'].map((x) => [x, x]), { required: true }),
    variant_label_km: T('ស្លាក', { required: true }), price_usd: N('តម្លៃ $', { required: true }) } },
  categories: { title: '🗂️ ប្រភេទ', pk: ['category_id'], fields: {
    category_name_km: T('ឈ្មោះ (ខ្មែរ)', { required: true }), category_name: T('ឈ្មោះ (EN)', { required: true }), sort_order: N('លំដាប់', { required: true }) } },
  addons: { title: '🍡 គ្រឿងបន្ថែម', pk: ['addon_id'], fields: {
    addon_name_km: T('ឈ្មោះ (ខ្មែរ)', { required: true }), addon_name: T('ឈ្មោះ (EN)', { required: true }), price_usd: N('តម្លៃ $', { required: true }),
    ingredient_id: ingF({}), ingredient_qty: N('បរិមាណកាត់ស្តុក', { required: true }), is_available: B('មានលក់') } },
  ingredients: { title: '🌾 គ្រឿងផ្សំ', pk: ['ingredient_id'], fields: {
    name_km: T('ឈ្មោះ (ខ្មែរ)', { required: true }), name: T('ឈ្មោះ (EN)', { required: true }), unit: S('ឯកតា', () => ['g', 'ml', 'pcs'].map((x) => [x, x]), { required: true }) } },
  recipes: { title: '📖 រូបមន្ត', pk: ['recipe_id'], fields: { product_id: productF(), ingredient_id: ingF(), quantity_needed: N('បរិមាណ', { required: true }) } },
  branch_stock: { title: '📦 ស្តុកតាមសាខា', pk: ['branch_id', 'ingredient_id'], fields: {
    branch_id: branchF(), ingredient_id: ingF(), stock_quantity: N('នៅសល់', { required: true }), low_stock_alert: N('ជូនដំណឹងពេលនៅ', { required: true }) } },
  customers: { title: '💳 សមាជិក', pk: ['customer_id'], fields: {
    full_name: T('ឈ្មោះ', { required: true }), phone: T('ទូរស័ព្ទ'), points: N('ពិន្ទុ', { required: true }), total_spent_usd: N('ចំណាយសរុប $', { required: true }) } },
  branches: { title: '🏪 សាខា', pk: ['id'], fields: {
    id: T('លេខកូដ', { required: true }), name_km: T('ឈ្មោះ (ខ្មែរ)', { required: true }), name_en: T('ឈ្មោះ (EN)'), address: T('អាសយដ្ឋាន'), phone: T('ទូរស័ព្ទ'),
    hours: T('ម៉ោងបើក'), map_url: T('Link ផែនទី'), cover: T('រូបភាព'), tables_count: N('ចំនួនតុ', { required: true }),
    status: S('ស្ថានភាព', () => [['open', 'បើក'], ['closed', 'បិទ']], { required: true }) } },
  dining_tables: { title: '🪑 តុ', pk: ['id'], fields: { branch_id: branchF(), table_no: T('លេខតុ', { required: true }), zone: T('តំបន់'), seats: T('កៅអី'),
    status: S('ស្ថានភាព', () => [['free', 'ទំនេរ'], ['occupied', 'មានភ្ញៀវ']], { required: true }), guest_name: T('ភ្ញៀវ') } },
  motos: { title: '🏍️ ម៉ូតូដឹក', pk: ['id'], fields: { branch_id: branchF(), code: T('កូដ', { required: true }), plate: T('ផ្លាកលេខ'), driver: T('អ្នកបើក'), phone: T('ទូរស័ព្ទ'), bay: T('ចំណត'),
    status: S('ស្ថានភាព', () => [['parked', 'នៅចំណត'], ['delivering', 'កំពុងដឹក']], { required: true }), order_number: T('លេខកុម្ម៉ង់'), destination: T('គោលដៅ') } },
  partners: { title: '🤝 ដៃគូ', pk: ['id'], fields: { branch_id: branchF(), name: T('ឈ្មោះ', { required: true }), category: T('ផ្គត់ផ្គង់'), contact: T('ទំនាក់ទំនង'), status: T('ស្ថានភាព') } }
};
const REF_TABLES = { categories: 'sort_order', products: 'product_id', ingredients: 'ingredient_id', branches: 'id' };
const PAGES = [['dashboard', '📊 របាយការណ៍'], ['orders', '🧾 កុម្ម៉ង់'], ['users', '👥 គណនី'], ...Object.entries(TABLES).map(([k, v]) => [k, v.title]),
  ['movements', '🔁 ចលនាស្តុក'], ['settings', '⚙️ ហាង & KHQR'], ['logs', '🔐 ប្រវត្តិ Login']];

function renderAdmin() {
  if (me.role !== 'admin') return location.replace('index.html');
  $('#app').innerHTML = header('⚙️ Admin — Arabica Coffee', '<a href="index.html?pos=1" style="color:#fff">🧾 POS</a>') +
    `<nav>${PAGES.map(([k, l]) => `<button data-page="${k}">${l}</button>`).join('')}</nav><main id="main"></main>`;
  $('#logout').onclick = () => sb.auth.signOut();
  $$('[data-page]').forEach((x) => (x.onclick = () => go(x.dataset.page)));
  go(page);
}

async function loadRefs() {
  await Promise.all(Object.entries(REF_TABLES).map(async ([t, order]) => (refs[t] = await q(sb.from(t).select('*').order(order)))));
}

async function go(name) {
  page = name;
  $$('[data-page]').forEach((x) => x.classList.toggle('on', x.dataset.page === name));
  $('#main').innerHTML = '<p class="muted">កំពុងផ្ទុក…</p>';
  await loadRefs();
  if (page !== name) return;
  const views = { dashboard: viewDashboard, orders: viewOrders, users: viewUsers, movements: viewMovements, settings: viewSettings, logs: viewLogs };
  (views[name] || (() => viewTable(name)))();
}

const table = (head, rows) => `<div class="scroll"><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.join('') || `<tr><td colspan="${head.length}" class="muted">គ្មានទិន្នន័យ</td></tr>`}</table></div>`;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date());
const branchOptions = (sel) => `<option value="">គ្រប់សាខា</option>` + refs.branches.map((b) => `<option value="${esc(b.id)}" ${sel === b.id ? 'selected' : ''}>${esc(b.name_km)}</option>`).join('');

const range = { from: null, to: null, branch: '' };
async function viewDashboard() {
  range.to ||= today();
  range.from ||= range.to.slice(0, 8) + '01';
  const [r, stock] = await Promise.all([
    q(sb.rpc('sales_report', { p_from: range.from, p_to: range.to, p_branch: range.branch || null })),
    q(sb.from('branch_stock').select('*'))
  ]);
  if (page !== 'dashboard') return;
  const low = stock.filter((s) => Number(s.stock_quantity) <= Number(s.low_stock_alert));
  const max = Math.max(1, ...r.by_day.map((d) => Number(d.total)));
  $('#main').innerHTML = `<form class="row card" id="rf" style="justify-content:flex-start;margin-bottom:12px">
      <input type="date" name="from" value="${range.from}" style="width:auto"> → <input type="date" name="to" value="${range.to}" style="width:auto">
      <select name="branch" style="width:auto">${branchOptions(range.branch)}</select><button class="primary">មើល</button><button type="button" id="csv">📥 CSV</button></form>
    <div class="kpis"><div class="card">ចំណូល (បានទូទាត់)<b>${usd(r.revenue)}</b><span class="muted">${khr(r.revenue)}</span></div>
      <div class="card">វិក្កយបត្រ<b>${r.orders}</b></div><div class="card">មិនទាន់ទូទាត់<b>${r.unpaid}</b></div><div class="card">បោះបង់<b>${r.cancelled}</b></div></div>
    <h3>ការលក់តាមថ្ងៃ</h3>${table(['ថ្ងៃ', 'វិក្កយបត្រ', 'ចំណូល', ''], r.by_day.map((d) => `<tr><td>${esc(d.d)}</td><td>${d.n}</td><td>${usd(d.total)}</td><td style="width:50%"><div class="bar" style="width:${(d.total / max) * 100}%"></div></td></tr>`))}
    <h3 style="margin-top:16px">តាមសាខា</h3>${table(['សាខា', 'វិក្កយបត្រ', 'ចំណូល'], r.by_branch.map((d) => `<tr><td>${esc(d.branch_id)}</td><td>${d.n}</td><td>${usd(d.total)}</td></tr>`))}
    <h3 style="margin-top:16px">លក់ដាច់ជាងគេ</h3>${table(['មុខទំនិញ', 'ចំនួន', 'ទឹកប្រាក់'], r.top_products.map((d) => `<tr><td>${esc(d.product_name)}</td><td>${d.qty}</td><td>${usd(d.total)}</td></tr>`))}
    <h3 style="margin-top:16px">⚠️ ស្តុកជិតអស់</h3>${table(['សាខា', 'គ្រឿងផ្សំ', 'នៅសល់'], low.map((s) => `<tr><td>${esc(s.branch_id)}</td><td>${esc(refs.ingredients.find((i) => i.ingredient_id === s.ingredient_id)?.name_km)}</td><td>${Number(s.stock_quantity)}</td></tr>`))}`;
  $('#rf').onsubmit = (e) => { e.preventDefault(); Object.assign(range, Object.fromEntries(new FormData(e.target))); viewDashboard(); };
  $('#csv').onclick = () => downloadCsv(`sales-${range.from}-${range.to}.csv`, [['Date', 'Orders', 'Revenue USD'], ...r.by_day.map((d) => [d.d, d.n, d.total])]);
}

function downloadCsv(name, rows) {
  // ' ការពារ formula injection ពេលបើកក្នុង Excel
  const cell = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

let orderBranch = '';
async function viewOrders() {
  const orders = await fetchOrders((s) => (orderBranch ? s.eq('branch_id', orderBranch) : s));
  if (page !== 'orders') return;
  $('#main').innerHTML = `<div class="row"><h2>កុម្ម៉ង់ចុងក្រោយ (១០០)</h2><select id="ob" style="width:auto">${branchOptions(orderBranch)}</select></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(270px,1fr))">${orders.map((o) => orderCard(o, true)).join('') || '<p class="muted">គ្មានកុម្ម៉ង់</p>'}</div>`;
  $('#ob').onchange = (e) => { orderBranch = e.target.value; viewOrders(); };
  bindOrderActions($('#main'), orders, viewOrders);
}

async function viewTable(name) {
  const cfg = TABLES[name];
  let query = sb.from(name).select('*');
  cfg.pk.forEach((k) => (query = query.order(k)));
  const rows = await q(query.limit(1000));
  if (page !== name) return;
  const cols = Object.entries(cfg.fields);
  const show = (f, v) => {
    if (f.type === 'bool') return v ? '✅' : '—';
    if (f.type === 'select') return esc(f.options().find(([k]) => String(k) === String(v))?.[1] ?? v);
    return esc(v);
  };
  $('#main').innerHTML = `<div class="row" style="margin-bottom:10px"><h2>${cfg.title}</h2>
      <input id="find" placeholder="🔍 ស្វែងរក" style="max-width:240px"><button class="primary" id="add">+ បន្ថែម</button></div>
    ${table([...cols.map(([, f]) => f.label), ''], rows.map((r, i) => `<tr data-i="${i}">${cols.map(([k, f]) => `<td>${show(f, r[k])}</td>`).join('')}
      <td><button data-edit>✏️</button> <button class="danger" data-del>🗑️</button></td></tr>`))}`;
  $('#find').oninput = (e) => {
    const s = e.target.value.toLowerCase();
    $$('[data-i]').forEach((tr) => tr.classList.toggle('hidden', !tr.textContent.toLowerCase().includes(s)));
  };
  const match = (query2, row) => cfg.pk.reduce((acc, k) => acc.eq(k, row[k]), query2);
  const reload = () => go(name);
  $('#add').onclick = () => editRow(name, cfg, null, match, reload);
  $$('[data-i]').forEach((tr) => {
    const row = rows[Number(tr.dataset.i)];
    $('[data-edit]', tr).onclick = () => editRow(name, cfg, row, match, reload);
    $('[data-del]', tr).onclick = async () => {
      if (!confirm('លុបមែនទេ? មិនអាចយកមកវិញបានទេ')) return;
      await q(match(sb.from(name).delete(), row));
      reload();
    };
  });
}

function editRow(name, cfg, row, match, reload) {
  const input = ([k, f]) => {
    const v = row ? row[k] : f.type === 'bool' ? true : '';
    const locked = row && cfg.pk.includes(k) ? 'disabled' : '';
    const req = f.required ? 'required' : '';
    if (f.type === 'bool') return `<label><input type="checkbox" name="${k}" ${v ? 'checked' : ''}> ${f.label}</label>`;
    if (f.type === 'select') return `<label>${f.label}</label><select name="${k}" ${req} ${locked}><option value="">—</option>${f.options().map(([o, l]) => `<option value="${esc(o)}" ${String(o) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    return `<label>${f.label}</label><input name="${k}" type="${f.type}" ${f.type === 'number' ? 'step="any" min="0"' : ''} value="${esc(v)}" ${req} ${locked}>`;
  };
  // ថ្មី: ទុកចន្លោះទំនេរ ដើម្បីឱ្យ database ប្រើតម្លៃ default
  const d = modal(`<form><h3>${row ? 'កែប្រែ' : 'បន្ថែម'} — ${cfg.title}</h3>${Object.entries(cfg.fields).map(input).join('')}
    <p class="row"><button class="primary">រក្សាទុក</button><button type="button" data-close>បិទ</button></p></form>`);
  $('form', d).onsubmit = async (e) => {
    e.preventDefault();
    const data = {};
    for (const [k, f] of Object.entries(cfg.fields)) {
      const el = e.target.elements[k];
      if (el.disabled) continue;
      if (f.type === 'bool') data[k] = el.checked;
      else if (el.value === '') { if (row) data[k] = null; }
      else data[k] = f.type === 'number' || f.num ? Number(el.value) : el.value;
    }
    await q(row ? match(sb.from(name).update(data), row) : sb.from(name).insert(data));
    closeModal(); toast('បានរក្សាទុក'); reload();
  };
}

async function viewUsers() {
  const users = await q(sb.from('profiles').select('*').order('created_at', { ascending: false }).limit(1000));
  if (page !== 'users') return;
  $('#main').innerHTML = `<h2>គណនីអ្នកប្រើប្រាស់</h2><p class="muted">បុគ្គលិកថ្មី៖ ឱ្យគាត់ចុះឈ្មោះខ្លួនឯង រួចប្ដូរតួនាទីជា "បុគ្គលិក" និងជ្រើសសាខានៅទីនេះ។</p>
    ${table(['ឈ្មោះ', 'Email', 'ទូរស័ព្ទ', 'តួនាទី', 'សាខា', 'ដំណើរការ', ''], users.map((u) => `<tr data-u="${u.id}">
      <td>${esc(u.full_name)}</td><td>${esc(u.email)}</td><td>${esc(u.phone)}</td>
      <td><select class="r">${Object.entries(ROLE_KM).map(([k, l]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
      <td><select class="b">${branchOptions(u.branch_id).replace('គ្រប់សាខា', '—')}</select></td>
      <td><input type="checkbox" class="a" ${u.is_active ? 'checked' : ''}></td><td><button class="primary">រក្សាទុក</button></td></tr>`))}`;
  $$('[data-u]').forEach((tr) => ($('button', tr).onclick = async () => {
    await q(sb.rpc('admin_set_user', { p_user: tr.dataset.u, p_role: $('.r', tr).value, p_branch: $('.b', tr).value, p_active: $('.a', tr).checked }));
    toast('បានរក្សាទុក');
  }));
}

async function viewMovements() {
  const rows = await q(sb.from('stock_movements').select('*').order('id', { ascending: false }).limit(300));
  if (page !== 'movements') return;
  const why = { order: 'ឆុងកុម្ម៉ង់', restock: 'បន្ថែមស្តុក', cancel: 'បោះបង់ (ដាក់វិញ)' };
  $('#main').innerHTML = `<h2>ចលនាស្តុក</h2>${table(['ពេល', 'សាខា', 'គ្រឿងផ្សំ', 'ប្រែប្រួល', 'មូលហេតុ', 'កុម្ម៉ង់'], rows.map((r) => `<tr><td>${when(r.created_at)}</td><td>${esc(r.branch_id)}</td>
    <td>${esc(refs.ingredients.find((i) => i.ingredient_id === r.ingredient_id)?.name_km)}</td><td>${Number(r.delta) > 0 ? '+' : ''}${Number(r.delta)}</td><td>${esc(why[r.reason] || r.reason)}</td><td>${r.order_id ? 'ORD-' + r.order_id : ''}</td></tr>`))}`;
}

async function viewSettings() {
  const rows = await q(sb.from('settings').select('*'));
  if (page !== 'settings') return;
  const get = (k) => rows.find((r) => r.key === k)?.value || {};
  const shop = get('shop'), khqr = get('khqr');
  $('#main').innerHTML = `<form class="card" id="sf"><h3>ព័ត៌មានហាង</h3>
      <label>ឈ្មោះហាង</label><input name="name" value="${esc(shop.name)}"><label>ឈ្មោះរង</label><input name="subtitle" value="${esc(shop.subtitle)}">
      <label>អំពីហាង</label><textarea name="bio">${esc(shop.bio)}</textarea><p><button class="primary">រក្សាទុក</button></p></form>
    <form class="card" id="kf" style="margin-top:12px"><h3>KHQR</h3>
      <label>ឈ្មោះគណនី</label><input name="account_name" value="${esc(khqr.account_name)}"><label>លេខគណនី</label><input name="account_number" value="${esc(khqr.account_number)}">
      <label>រូប QR (មិនលើស 500KB)</label><input type="file" name="file" accept="image/png,image/jpeg">
      ${khqr.qr_image ? `<img src="${esc(khqr.qr_image)}" alt="KHQR" style="max-width:200px;display:block;margin-top:8px">` : ''}
      <p><button class="primary">រក្សាទុក</button></p></form>`;
  const save = async (key, value) => { await q(sb.from('settings').upsert({ key, value, is_public: true })); toast('បានរក្សាទុក'); viewSettings(); };
  $('#sf').onsubmit = (e) => { e.preventDefault(); save('shop', { ...shop, ...Object.fromEntries(new FormData(e.target)) }); };
  $('#kf').onsubmit = async (e) => {
    e.preventDefault();
    const { file, ...v } = Object.fromEntries(new FormData(e.target));
    if (file?.size) {
      if (file.size > 500 * 1024) return toast('រូបធំពេក');
      v.qr_image = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
    }
    save('khqr', { ...khqr, ...v });
  };
}

async function viewLogs() {
  const rows = await q(sb.from('activity_logs').select('*').order('id', { ascending: false }).limit(200));
  if (page !== 'logs') return;
  $('#main').innerHTML = `<h2>ប្រវត្តិ Login</h2>${table(['ពេល', 'Email', 'សកម្មភាព', 'ឧបករណ៍'], rows.map((r) => `<tr><td>${when(r.created_at)}</td><td>${esc(r.email)}</td><td>${esc(r.action)}</td><td class="wrap muted">${esc(r.details)}</td></tr>`))}`;
}

boot(renderAdmin);
