-- Controlled clinic notices. Keep ell_aesthetics_private outside exposed Data API schemas.
create table ell_aesthetics_private.cms_staff (
 staff_id uuid not null, branch text not null check(branch in ('Multan','Karachi','Bahawalpur')),
 access_role text not null check(access_role in ('editor','publisher')), primary key(staff_id,branch)
);
create table ell_aesthetics_private.cms_heads (
 branch text not null check(branch in ('Multan','Karachi','Bahawalpur')), section text not null check(section in ('notice','faq','treatment-summary')),
 state_version integer not null default 0 check(state_version>=0), version integer not null default 0 check(version>=0), published_version integer check(published_version<=version), primary key(branch,section)
);
create table ell_aesthetics_private.cms_revisions (
 branch text not null, section text not null, version integer not null check(version>0),
 template text not null check((section='notice' and template in ('contact-hours','appointment-requests','visit-information')) or (section='faq' and template in ('faq-book','faq-visit')) or (section='treatment-summary' and template in ('laser-consultation','hydrafacial-consultation'))),
 actor uuid not null, created_at timestamptz not null default now(), primary key(branch,section,version), foreign key(branch,section) references ell_aesthetics_private.cms_heads(branch,section)
);
create table ell_aesthetics_private.cms_events (
 id bigint generated always as identity primary key, branch text not null, section text not null, version integer not null,
 action text not null check(action in ('draft','publish','withdraw')), actor uuid not null,
 created_at timestamptz not null default now(),
 foreign key(branch,section,version) references ell_aesthetics_private.cms_revisions(branch,section,version)
);
alter table ell_aesthetics_private.cms_staff enable row level security;
alter table ell_aesthetics_private.cms_heads enable row level security;
alter table ell_aesthetics_private.cms_revisions enable row level security;
alter table ell_aesthetics_private.cms_events enable row level security;
revoke all on ell_aesthetics_private.cms_staff,ell_aesthetics_private.cms_heads,ell_aesthetics_private.cms_revisions,ell_aesthetics_private.cms_events from public,anon,authenticated,service_role,ellas_booking_mail;
insert into ell_aesthetics_private.cms_heads(branch,section) select b,s from (values('Multan'),('Karachi'),('Bahawalpur')) bs(b) cross join (values('notice'),('faq'),('treatment-summary')) ss(s);

create function ell_aesthetics_private.cms_aal2() returns boolean
language sql stable security invoker set search_path='' as $$
 select coalesce(auth.jwt()->>'aal'='aal2',false) and exists(
   select 1 from auth.sessions s where s.user_id=auth.uid()
   and s.id::text=auth.jwt()->>'session_id' and(s.not_after is null or s.not_after>statement_timestamp()))
$$;
create function ell_aesthetics_private.cms_list() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_agg(jsonb_build_object('branch',h.branch,'section',h.section,'role',s.access_role,'version',h.version,
 'publishedVersion',h.published_version,'stateVersion',h.state_version,
 'revisions',(select coalesce(jsonb_agg(to_jsonb(r) order by r.version desc),'[]'::jsonb)
 from (select version,template,created_at from ell_aesthetics_private.cms_revisions where branch=h.branch and section=h.section order by version desc limit 20) r),
 'publishedTemplate',(select template from ell_aesthetics_private.cms_revisions where branch=h.branch and section=h.section and version=h.published_version),'events',(select coalesce(jsonb_agg(to_jsonb(e) order by e.id desc),'[]'::jsonb)
 from(select id,version,action,actor,created_at from ell_aesthetics_private.cms_events where branch=h.branch and section=h.section order by id desc limit 20)e))
 order by h.branch,h.section)
 from ell_aesthetics_private.cms_heads h join ell_aesthetics_private.cms_staff s using(branch)
 where s.staff_id=auth.uid() and ell_aesthetics_private.cms_aal2()
$$;
create function ell_aesthetics_private.cms_change(p_branch text,p_action text,p_expected integer,p_template text,p_section text default 'notice')
returns boolean language plpgsql security definer set search_path='' as $$
declare h ell_aesthetics_private.cms_heads%rowtype; actor uuid:=auth.uid(); access text;
begin
 if not ell_aesthetics_private.cms_aal2() then return false; end if;
 select access_role into access from ell_aesthetics_private.cms_staff where staff_id=actor and branch=p_branch for share;
 if access is null then return false; end if;
 select * into h from ell_aesthetics_private.cms_heads where branch=p_branch and section=p_section for update;
 if not found or p_expected is distinct from h.state_version then return false; end if;
 if p_action='draft' then
  if p_template is null or not ((p_section='notice' and p_template in ('contact-hours','appointment-requests','visit-information')) or (p_section='faq' and p_template in ('faq-book','faq-visit')) or (p_section='treatment-summary' and p_template in ('laser-consultation','hydrafacial-consultation'))) then return false; end if;
  -- A new immutable revision is always made; no overwriting the published version.
  h.version:=h.version+1;
  insert into ell_aesthetics_private.cms_revisions(branch,section,version,template,actor) values(p_branch,p_section,h.version,p_template,actor);
  update ell_aesthetics_private.cms_heads set version=h.version where branch=p_branch and section=p_section;
 elsif p_action='publish' and access='publisher' then
  if h.version=0 or h.published_version=h.version then return false; end if;
  update ell_aesthetics_private.cms_heads set published_version=h.version where branch=p_branch and section=p_section;
 elsif p_action='withdraw' and access='publisher' then
  if h.published_version is null then return false; end if;
  h.version:=h.published_version;
  update ell_aesthetics_private.cms_heads set published_version=null where branch=p_branch and section=p_section;
 else return false;
 end if;
 update ell_aesthetics_private.cms_heads set state_version=state_version+1 where branch=p_branch and section=p_section;
 insert into ell_aesthetics_private.cms_events(branch,section,version,action,actor) values(p_branch,p_section,h.version,p_action,actor);
 return true;
end
$$;
create function ell_aesthetics_private.cms_published() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('branch',h.branch,'section',h.section,'template',r.template) order by h.branch,h.section),'[]'::jsonb)
 from ell_aesthetics_private.cms_heads h join ell_aesthetics_private.cms_revisions r on r.branch=h.branch and r.section=h.section and r.version=h.published_version
$$;
create function public.cms_list() returns jsonb language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.cms_list() $$;
create function public.cms_change(p_branch text,p_action text,p_expected integer,p_template text,p_section text default 'notice') returns boolean language sql security invoker set search_path='' as $$ select ell_aesthetics_private.cms_change(p_branch,p_action,p_expected,p_template,p_section) $$;
create function public.cms_published() returns jsonb language sql stable security invoker set search_path='' as $$ select ell_aesthetics_private.cms_published() $$;
revoke all on function ell_aesthetics_private.cms_aal2(),ell_aesthetics_private.cms_list(),ell_aesthetics_private.cms_change(text,text,integer,text,text),ell_aesthetics_private.cms_published(),public.cms_list(),public.cms_change(text,text,integer,text,text),public.cms_published() from public,anon,authenticated,service_role,ellas_booking_mail;
grant usage on schema ell_aesthetics_private to authenticated,anon;
grant execute on function ell_aesthetics_private.cms_list(),ell_aesthetics_private.cms_change(text,text,integer,text,text),public.cms_list(),public.cms_change(text,text,integer,text,text) to authenticated;
grant execute on function ell_aesthetics_private.cms_published(),public.cms_published() to anon,authenticated;
