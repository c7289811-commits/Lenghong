-- ១) ចុះឈ្មោះគណនីនៅលើ Website ជាមុនសិន
-- ២) ប្ដូរ email ខាងក្រោម រួច Run ក្នុង SQL Editor
update public.profiles set role = 'admin'
 where email = 'your-email@example.com';

select email, role from public.profiles where role = 'admin';
