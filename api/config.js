// Vercel Serverless Function: ផ្ដល់ Supabase URL + Publishable key ទៅ browser
// (key នេះអាចបង្ហាញជាសាធារណៈបាន ព្រោះ Row Level Security ការពារទិន្នន័យ)
module.exports = (req, res) => {
  const url = process.env.SUPABASE_URL || '';
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
  // ការពារកុំឱ្យដាក់ secret key ច្រឡំ
  let secret = key.startsWith('sb_secret_');
  try { secret = secret || JSON.parse(Buffer.from(key.split('.')[1], 'base64').toString()).role === 'service_role'; } catch (_) {}
  res.setHeader('Cache-Control', 'no-store');
  if (!url || !key || secret) {
    return res.status(500).json({ error: secret
      ? 'អ្នកបានដាក់ SECRET key! សូមប្ដូរទៅ Publishable (anon) key ហើយបង្កើត secret key ថ្មី'
      : 'មិនទាន់ដាក់ SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY ក្នុង Vercel' });
  }
  res.status(200).json({ url, key });
};
