-- Cocorodeids database. Run once in Supabase: SQL Editor > paste > Run.
-- Tables live in the "private" schema, which the public API does not expose.
-- The website can only call the functions at the end of this file.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.staff (email text primary key check (email = lower(email)));

create table private.requests (
  id bigint generated always as identity primary key,
  ref text unique not null,
  name text not null check (length(name) between 1 and 100),
  email text not null check (length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and email = lower(email)),
  country text not null check (country in ('us','uk','nl')),
  doc text not null check (doc in ('driving-licence','national-id','other-id')),
  help text not null check (help in ('new','renewal','replacement','preparation','status')),
  notes text not null default '' check (length(notes) <= 2000),
  stage text not null default 'received' check (stage in ('received','review','preparing','ready','submitted','completed','closed')),
  created timestamptz not null default now()
);
create index on private.requests (email, created);

create table private.updates (
  id bigint generated always as identity primary key,
  request_id bigint not null references private.requests on delete cascade,
  stage text not null,
  message text not null check (length(message) between 1 and 1000),
  created timestamptz not null default now()
);
create index on private.updates (request_id);

create table private.reviews (
  request_id bigint primary key references private.requests on delete cascade,
  display text not null check (length(display) between 1 and 60),
  body text not null check (length(body) between 10 and 600),
  approved boolean not null default false,
  created timestamptz not null default now()
);

alter table private.staff enable row level security;
alter table private.requests enable row level security;
alter table private.updates enable row level security;
alter table private.reviews enable row level security;

-- The signed-in person's email, taken from their verified Supabase session.
create function private.me() returns text language plpgsql stable set search_path = '' as $$
declare e text := lower(auth.jwt() ->> 'email');
begin
  if coalesce(e, '') = '' then raise exception 'Please sign in.'; end if;
  return e;
end $$;

create function private.is_staff() returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from private.staff where email = private.me());
$$;

-- Anyone: send a request.
create function public.submit_request(name text, email text, country text, doc text, help text, notes text, ack boolean)
returns text language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare
  mail text := lower(trim(email)); who text := trim(name); new_ref text; new_id bigint;
begin
  if ack is not true then raise exception 'Please confirm that you understand Cocorodeids is not a government agency.'; end if;
  if coalesce(who, '') = '' then raise exception 'Please enter your name.'; end if;
  if coalesce(mail, '') !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Please enter a valid email address.'; end if;
  if (select count(*) from private.requests r where r.email = mail and r.created > now() - interval '1 hour') >= 5 then
    raise exception 'You have sent several requests already. Please try again in an hour.';
  end if;
  new_ref := 'CR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into private.requests (ref, name, email, country, doc, help, notes)
    values (new_ref, who, mail, country, doc, help, coalesce(trim(notes), '')) returning id into new_id;
  insert into private.updates (request_id, stage, message) values (new_id, 'received', 'We have received your request.');
  return new_ref;
end $$;

-- Anyone: reviews that staff have approved.
create function public.public_reviews() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (
    select v.display, v.body, r.country, r.doc from private.reviews v join private.requests r on r.id = v.request_id
    where v.approved order by v.created desc limit 6) t;
$$;

-- Signed in: your own requests, or every request for staff.
create function public.portal() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare mail text := private.me(); staff boolean := private.is_staff();
begin
  return jsonb_build_object('email', mail, 'staff', staff, 'requests', (
    select coalesce(jsonb_agg(x.j order by x.id desc), '[]') from (
      select r.id, to_jsonb(r) - 'id' || jsonb_build_object(
        'updates', (select coalesce(jsonb_agg(jsonb_build_object('stage', u.stage, 'message', u.message, 'created', u.created) order by u.id desc), '[]') from private.updates u where u.request_id = r.id),
        'review', (select jsonb_build_object('display', v.display, 'body', v.body, 'approved', v.approved) from private.reviews v where v.request_id = r.id)) as j
      from private.requests r where staff or r.email = mail order by r.id desc limit 200) x));
end $$;

-- Signed in: review your own completed request, once.
create function public.add_review(ref text, display text, body text) returns void language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare rid bigint; mail text := private.me();
begin
  select r.id into rid from private.requests r where r.ref = ref and r.email = mail and r.stage = 'completed';
  if rid is null then raise exception 'You can leave a review once your request is completed.'; end if;
  if exists (select 1 from private.reviews v where v.request_id = rid) then raise exception 'You have already reviewed this request.'; end if;
  insert into private.reviews (request_id, display, body) values (rid, trim(display), trim(body));
end $$;

-- Staff: move a request on, with a message to the customer.
create function public.staff_update(ref text, stage text, message text) returns void language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare rid bigint;
begin
  if not private.is_staff() then raise exception 'Staff only.'; end if;
  update private.requests r set stage = staff_update.stage where r.ref = staff_update.ref returning r.id into rid;
  if rid is null then raise exception 'Request not found.'; end if;
  insert into private.updates (request_id, stage, message) values (rid, stage, trim(message));
end $$;

-- Staff: publish or remove a review.
create function public.staff_review(ref text, approved boolean) returns void language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
begin
  if not private.is_staff() then raise exception 'Staff only.'; end if;
  update private.reviews v set approved = staff_review.approved from private.requests r where r.id = v.request_id and r.ref = staff_review.ref;
end $$;

revoke all on all tables in schema private from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.submit_request, public.public_reviews, public.portal, public.add_review, public.staff_update, public.staff_review from public, anon, authenticated;
grant execute on function public.submit_request, public.public_reviews to anon, authenticated;
grant execute on function public.portal, public.add_review, public.staff_update, public.staff_review to authenticated;
