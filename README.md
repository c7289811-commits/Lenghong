# Arabica Coffee — Supabase + Vercel

```
supabase/setup.sql       តារាង + សិទ្ធិ (RLS) + មុខងារ + ទិន្នន័យ
supabase/make_admin.sql  តែងតាំង Admin ដំបូង
api/config.js            ផ្ដល់ key ពី Vercel ទៅ Website
public/index.html        ផ្ទាំង User (អតិថិជន / បុគ្គលិក)
public/admin.html        ផ្ទាំង Admin
```

## ជំហានទី ១ — បង្កើត Database
1. ចូល https://supabase.com → **New project** (ជ្រើស region Singapore)
2. **SQL Editor** → New query → ចម្លង `supabase/setup.sql` ទាំងមូល → **Run**

## ជំហានទី ២ — យក API key
1. **Project URL**: ចុចប៊ូតុង **Connect** ខាងលើ (ទម្រង់ `https://xxxx.supabase.co`)
2. **Settings → API Keys** → ចម្លង **Publishable key** (`sb_publishable_...`)

⚠️ កុំប្រើ **Secret key** (`sb_secret_...`) ឬ `service_role` ឡើយ។ វារំលងការការពារទាំងអស់។

## ជំហានទី ៣ — ដាក់លើ Vercel
**វិធី A (តាម GitHub)**
1. បង្កើត repository ថ្មី (Private) ហើយ upload ឯកសារ **ក្នុង** folder នេះ (`api`, `public`, `supabase`, `README.md`)
2. https://vercel.com → **Add New → Project** → Import repository
3. Framework Preset: **Other** (Build Command ទុកទទេ)
4. បើក **Environment Variables** ហើយបន្ថែម៖

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key |

5. ចុច **Deploy**

**វិធី B (តាម Terminal ក្នុង folder នេះ)**
```bash
npx vercel
npx vercel env add SUPABASE_URL production
npx vercel env add SUPABASE_PUBLISHABLE_KEY production
npx vercel --prod
```

បើប្ដូរ Environment Variables ក្រោយ Deploy ត្រូវ **Redeploy**។

> ចំណាំ៖ គម្រោង Hobby (ឥតគិតថ្លៃ) របស់ Vercel សម្រាប់ការប្រើមិនមែនពាណិជ្ជកម្ម។ បើប្រើក្នុងហាងពិត សូមពិនិត្យលក្ខខណ្ឌ/គម្រោង Pro។

## ជំហានទី ៤ — កំណត់ Login
Supabase → **Authentication → URL Configuration**
- **Site URL** = `https://ឈ្មោះរបស់អ្នក.vercel.app`
- **Redirect URLs** បន្ថែម URL ដដែល

Email ដែល Supabase ផ្ញើឱ្យដោយឥតគិតថ្លៃ មានកំណត់ចំនួនតិចណាស់។ សម្រាប់អតិថិជនច្រើន សូមដាក់ SMTP ផ្ទាល់ខ្លួន
(ឬបិទ **Confirm email** ក្នុង Sign In / Providers ពេលកំពុងសាកល្បង)។

## ជំហានទី ៥ — បង្កើត Admin
1. បើក Website → **ចុះឈ្មោះថ្មី** ដោយ Email របស់អ្នក
2. Supabase SQL Editor → បើក `make_admin.sql` → ប្ដូរ email → **Run**
3. Login ម្ដងទៀត (ឬ refresh) → ចូលផ្ទាំង Admin ស្វ័យប្រវត្តិ

**បុគ្គលិក៖** ឱ្យគាត់ចុះឈ្មោះ រួច Admin → **គណនី** → តួនាទី "បុគ្គលិក" + ជ្រើសសាខា។
**KHQR៖** Admin → **ហាង & KHQR** → upload រូប QR របស់ហាង។

## អ្នកណាធ្វើអ្វីបាន
| | អតិថិជន | បុគ្គលិក | Admin |
|---|---|---|---|
| កុម្ម៉ង់ / មើលពិន្ទុ | ✅ (របស់ខ្លួន) | ✅ | ✅ |
| ទូទាត់ / ឆុងរួច / តុ / បន្ថែមស្តុក | — | ✅ (សាខាខ្លួន) | ✅ |
| បោះបង់វិក្កយបត្របានទូទាត់ | — | — | ✅ |
| ម៉ឺនុយ តម្លៃ របាយការណ៍ គណនី សាខា | — | — | ✅ |

## ការផ្លាស់ប្ដូរពីកូដចាស់
- ស្តុកកាត់ពេលចុច **រួចរាល់** (មុននេះកាត់ពេលកុម្ម៉ង់) ហើយបោះបង់ ស្តុកត្រឡប់មកវិញ
- ពិន្ទុបានពេល **ទូទាត់** ($1 = 1 ពិន្ទុ, 10 ពិន្ទុ = $0.50)
- ទំហំ M បូក $0.50, L បូក $1.00 (ដូចកូដចាស់)
- ការទូទាត់ KHQR ត្រូវបុគ្គលិកបញ្ជាក់ដោយដៃ (គ្មានការផ្ទៀងផ្ទាត់ពីធនាគារ)
- ស្តុកដំបូងនៃសាខាទាំង ៣ ដូចគ្នា សូមកែតាមជាក់ស្ដែងក្នុង Admin → ស្តុកតាមសាខា
- ទិន្នន័យចាស់ក្នុង browser (localStorage / SQLite) និងការលក់គំរូ **មិនបាននាំចូលទេ**

**មិនទាន់មានក្នុងកំណែថ្មី៖** ប្លង់ហាងក្រាហ្វិក, AI assistant, ភាសា English/中文, ការប្ដូរ theme,
វិចិត្រសាលវិញ្ញាបនបត្រ, ការបង្កើតភ្ញៀវសាកល្បង, និង Telegram (bot ចាស់ពឹងលើ server ចាស់ ហើយ Vercel មិនអាចដំណើរការ bot បែប polling បានទេ)។
