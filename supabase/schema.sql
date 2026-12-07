create extension if not exists pgcrypto;
create table if not exists public.groups (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(name) between 1 and 60),
 invite_code text not null unique default encode(gen_random_bytes(12),'hex'),
 status text not null default 'collecting' check(status in('collecting','drawn')),
 created_at timestamptz not null default now()
);
create table if not exists public.participants (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.groups(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 60),
 email text not null,
 reveal_token text not null unique default encode(gen_random_bytes(24),'hex'),
 created_at timestamptz not null default now(),
 unique(group_id,email)
);
create table if not exists public.assignments (
 participant_id uuid primary key references public.participants(id) on delete cascade,
 friend_id uuid not null references public.participants(id) on delete cascade,
 created_at timestamptz not null default now(),
 check(participant_id<>friend_id),
 unique(friend_id)
);
create index if not exists participants_group_id_idx on public.participants(group_id);
alter table public.groups enable row level security;
alter table public.participants enable row level security;
alter table public.assignments enable row level security;
-- Intentionally no anon/authenticated policies. All data access is through Edge Functions.
