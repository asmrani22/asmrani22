-- ============================================================
-- SalesPhone (نظام إدارة ورشة صيانة الهواتف) — Supabase schema
-- طريقة التشغيل: افتح مشروعك في Supabase Dashboard ->
--   SQL Editor -> New query -> الصق هذا الملف بالكامل -> Run
-- الملف آمن للتشغيل أكثر من مرة (IF NOT EXISTS).
-- ============================================================

-- ---------- 1) توسيع جدول workshops الحالي ----------
alter table public.workshops add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.workshops add column if not exists shop_name text;
alter table public.workshops add column if not exists whatsapp text;
alter table public.workshops add column if not exists plan_label text;
create unique index if not exists workshops_user_id_idx on public.workshops(user_id);

-- ---------- 2) توسيع جدول tickets الحالي ----------
alter table public.tickets add column if not exists device_brand text;
alter table public.tickets add column if not exists device_passcode text;
alter table public.tickets add column if not exists technician_id text;
alter table public.tickets add column if not exists condition_checklist jsonb;
alter table public.tickets add column if not exists battery_level text;
alter table public.tickets add column if not exists warranty_period text;
alter table public.tickets add column if not exists warranty_expiry_date date;
alter table public.tickets add column if not exists delivered_at timestamptz;
alter table public.tickets add column if not exists expected_cost numeric;
alter table public.tickets add column if not exists deposit_amount numeric;
alter table public.tickets add column if not exists remaining_amount numeric;
alter table public.tickets add column if not exists updated_at timestamptz not null default now();

-- ---------- 3) جدول المشرفين العامين (بدون تكرار/حلقة في سياسات RLS) ----------
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- إعدادات المنصة العامة (مثل رقم واتساب دعم الإدارة المعروض للورش)
create table if not exists public.platform_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.platform_settings (key, value) values ('support_whatsapp', '966500000000')
on conflict (key) do nothing;
insert into public.platform_settings (key, value) values
  ('copyright_name', 'Albirir Ali Ahmad'),
  ('copyright_link', '')
on conflict (key) do nothing;

-- ---------- 4) جداول بيانات كل ورشة ----------
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  part_name text not null default '',
  category text not null default '',
  quantity numeric not null default 0,
  purchase_price numeric not null default 0,
  selling_price numeric not null default 0,
  min_stock numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  title text not null default '',
  amount numeric not null default 0,
  category text not null default '',
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  purchase_amount numeric not null default 0,
  paid_amount numeric not null default 0,
  remaining_amount numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.technicians (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  name text not null default '',
  commission_percent numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.shop_settings (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null unique references public.workshops(id) on delete cascade,
  shop_name text not null default '',
  shop_phone text not null default '',
  shop_address text not null default '',
  tax_number text,
  receipt_note text not null default '',
  country_id text not null default 'SA',
  language text not null default 'ar',
  theme_preset text,
  custom_background text,
  custom_accent text,
  weather_city text,
  updated_at timestamptz not null default now()
);

create index if not exists tickets_workshop_idx on public.tickets(workshop_id);
create index if not exists tickets_number_idx on public.tickets(ticket_number);
create index if not exists inventory_workshop_idx on public.inventory(workshop_id);
create index if not exists expenses_workshop_idx on public.expenses(workshop_id);
create index if not exists suppliers_workshop_idx on public.suppliers(workshop_id);
create index if not exists technicians_workshop_idx on public.technicians(workshop_id);

-- ---------- 5) دوال مساعدة للسياسات ----------
create or replace function public.is_platform_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from public.platform_admins where user_id = auth.uid());
$$;

create or replace function public.is_workshop_member(wid uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select public.is_platform_admin()
      or exists (select 1 from public.workshops w where w.id = wid and w.user_id = auth.uid());
$$;

-- ---------- 6) تفعيل RLS والسياسات ----------
alter table public.workshops enable row level security;
alter table public.tickets enable row level security;
alter table public.inventory enable row level security;
alter table public.expenses enable row level security;
alter table public.suppliers enable row level security;
alter table public.technicians enable row level security;
alter table public.shop_settings enable row level security;
alter table public.platform_admins enable row level security;
alter table public.platform_settings enable row level security;

drop policy if exists platform_settings_select_public on public.platform_settings;
create policy platform_settings_select_public on public.platform_settings
  for select to anon, authenticated using (true);

drop policy if exists platform_settings_admin_all on public.platform_settings;
create policy platform_settings_admin_all on public.platform_settings
  for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

drop policy if exists workshops_select on public.workshops;
create policy workshops_select on public.workshops
  for select to authenticated
  using (public.is_platform_admin() or user_id = auth.uid());

drop policy if exists workshops_insert_own on public.workshops;
create policy workshops_insert_own on public.workshops
  for insert to authenticated
  with check (user_id = auth.uid());

-- السماح بإنشاء صف الورشة فور signUp حتى قبل تأكيد البريد (بدون جلسة):
-- الصفوف المدرجة بلا جلسة يجب أن تكون طلبات pending من ورش جديدة فقط.
drop policy if exists workshops_insert_pending_anon on public.workshops;
create policy workshops_insert_pending_anon on public.workshops
  for insert to anon
  with check (role = 'workshop' and status = 'pending' and user_id is not null);

drop policy if exists workshops_update on public.workshops;
create policy workshops_update on public.workshops
  for update to authenticated
  using (public.is_platform_admin() or user_id = auth.uid())
  with check (public.is_platform_admin() or user_id = auth.uid());

drop policy if exists platform_admins_select_self on public.platform_admins;
create policy platform_admins_select_self on public.platform_admins
  for select to authenticated
  using (user_id = auth.uid());

-- سياسات موحّدة لباقي الجداول: العضو يرى بيانات ورشته فقط، والمدير العام يرى الكل
do $$
declare t text;
begin
  foreach t in array array['tickets','inventory','expenses','suppliers','technicians','shop_settings']
  loop
    execute format('drop policy if exists %I_all on public.%I', t || '_member_all', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_workshop_member(workshop_id)) with check (public.is_workshop_member(workshop_id))',
      t || '_member_all', t);
  end loop;
end $$;

-- ---------- 6ب) مجتمع الورش والآراء ----------
create or replace function public.is_workshop_user()
returns boolean
language sql
security definer
set search_path = public
as $$
  select public.is_platform_admin()
      or exists (select 1 from public.workshops w where w.user_id = auth.uid());
$$;

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid references public.workshops(id) on delete cascade,
  author_name text not null default '',
  shop_name text not null default '',
  country_id text not null default 'SA',
  category text not null default 'نصائح عامة',
  content text not null default '',
  likes_count int not null default 0,
  admin_reply text,
  admin_reply_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.community_posts add column if not exists likes_count int not null default 0;

create table if not exists public.app_reviews (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid references public.workshops(id) on delete cascade,
  author_name text not null default '',
  shop_name text not null default '',
  country_id text not null default 'SA',
  rating int not null default 5 check (rating between 1 and 5),
  review_text text not null default '',
  admin_reply text,
  admin_reply_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.community_post_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.community_post_likes
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'community_post_likes' and column_name = 'workshop_id'
  ) then
    execute 'update public.community_post_likes l set user_id = w.user_id from public.workshops w where w.id = l.workshop_id and l.user_id is null and w.user_id is not null';
  end if;
end $$;

update public.community_posts p
set likes_count = (select count(*) from public.community_post_likes l where l.post_id = p.id);

create index if not exists community_posts_created_idx on public.community_posts(created_at desc);
create index if not exists app_reviews_created_idx on public.app_reviews(created_at desc);
create index if not exists community_post_likes_post_idx on public.community_post_likes(post_id);

alter table public.community_posts enable row level security;
alter table public.app_reviews enable row level security;
alter table public.community_post_likes enable row level security;

drop policy if exists community_posts_select_public on public.community_posts;
create policy community_posts_select_public on public.community_posts
  for select to anon using (true);

drop policy if exists community_posts_select on public.community_posts;
create policy community_posts_select on public.community_posts
  for select to authenticated
  using (true);

drop policy if exists community_posts_insert on public.community_posts;
create policy community_posts_insert on public.community_posts
  for insert to authenticated
  with check (public.is_platform_admin() or public.is_workshop_member(workshop_id));

drop policy if exists community_posts_update on public.community_posts;
create policy community_posts_update on public.community_posts
  for update to authenticated
  using (public.is_platform_admin() or public.is_workshop_member(workshop_id))
  with check (public.is_platform_admin() or public.is_workshop_member(workshop_id));

drop policy if exists community_posts_delete on public.community_posts;
create policy community_posts_delete on public.community_posts
  for delete to authenticated
  using (public.is_platform_admin());

drop policy if exists app_reviews_select_public on public.app_reviews;
create policy app_reviews_select_public on public.app_reviews
  for select to anon using (true);

drop policy if exists app_reviews_select on public.app_reviews;
create policy app_reviews_select on public.app_reviews
  for select to authenticated
  using (true);

drop policy if exists app_reviews_insert on public.app_reviews;
create policy app_reviews_insert on public.app_reviews
  for insert to authenticated
  with check (public.is_platform_admin() or public.is_workshop_member(workshop_id));

drop policy if exists app_reviews_update on public.app_reviews;
create policy app_reviews_update on public.app_reviews
  for update to authenticated
  using (public.is_platform_admin() or public.is_workshop_member(workshop_id))
  with check (public.is_platform_admin() or public.is_workshop_member(workshop_id));

drop policy if exists app_reviews_delete on public.app_reviews;
create policy app_reviews_delete on public.app_reviews
  for delete to authenticated
  using (public.is_platform_admin());

drop policy if exists community_post_likes_select_public on public.community_post_likes;
create policy community_post_likes_select_public on public.community_post_likes
  for select to anon using (true);

drop policy if exists community_post_likes_select on public.community_post_likes;
create policy community_post_likes_select on public.community_post_likes
  for select to authenticated
  using (true);

drop policy if exists community_post_likes_insert on public.community_post_likes;
create policy community_post_likes_insert on public.community_post_likes
  for insert to authenticated
  with check (public.is_platform_admin() or auth.uid() = user_id);

drop policy if exists community_post_likes_delete on public.community_post_likes;
create policy community_post_likes_delete on public.community_post_likes
  for delete to authenticated
  using (public.is_platform_admin() or auth.uid() = user_id);

create or replace function public.sync_post_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.community_posts set likes_count = likes_count + 1 where id = new.post_id;
    return new;
  end if;
  update public.community_posts set likes_count = greatest(0, likes_count - 1) where id = old.post_id;
  return old;
end $$;

drop trigger if exists community_post_likes_count on public.community_post_likes;
create trigger community_post_likes_count
  after insert or delete on public.community_post_likes
  for each row execute function public.sync_post_likes_count();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'community_posts'
  ) then
    alter publication supabase_realtime add table public.community_posts;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'app_reviews'
  ) then
    alter publication supabase_realtime add table public.app_reviews;
  end if;
end $$;

-- ---------- 7) عرض التتبع العام للعملاء (بدون parts_cost وبدون notes) ----------
create or replace view public.ticket_tracking_view with (security_invoker = false) as
select
  t.id,
  t.ticket_number,
  t.customer_name,
  t.customer_phone,
  t.imei,
  t.device_brand,
  t.device_model,
  t.issue_description,
  t.status,
  t.total_cost,
  t.expected_cost,
  t.paid_amount,
  t.deposit_amount,
  t.remaining_amount,
  t.photos,
  t.warranty_period,
  t.warranty_expiry_date,
  t.created_at,
  w.shop_name,
  w.phone as shop_phone,
  w.country as shop_country,
  s.shop_address
from public.tickets t
left join public.workshops w on w.id = t.workshop_id
left join public.shop_settings s on s.workshop_id = t.workshop_id;

grant select on public.ticket_tracking_view to anon, authenticated;

-- ============================================================
-- 8) إنشاء حساب المدير العام (Super Admin) — خطوات يدوية مرة واحدة:
-- أ) من لوحة Supabase: Authentication -> Users -> Add user
--    (بريد وكلمة مرور المدير العام، ووضع علامة Auto Confirm User)
-- ب) ثم شغّل الاستعلام التالي بعد تغيير البريد الموجود بين القوسين:
--
-- insert into public.workshops
--   (user_id, owner_name, shop_name, email, phone, whatsapp, country, currency, role, status, subscription_end, plan_label)
-- select id, 'المدير العام', 'منصة سيلز فون', email, '966500000000', '966500000000',
--        'SA', 'SAR', 'super_admin', 'active', null, 'مفتوح'
-- from auth.users
-- where email = 'ضع-بريد-المدير-العام-هنا@example.com';
--
-- insert into public.platform_admins (user_id)
-- select id from auth.users where email = 'ضع-بريد-المدير-العام-هنا@example.com';
-- ============================================================
