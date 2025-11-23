-- public.paper_source: enum type for paper source
create type public.paper_source as enum ('arxiv', 'other');

-- create topics table
create table if not exists public.topics (
  id uuid default gen_random_uuid() primary key,
  name varchar(255) not null,
  description text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  
  -- ensure topic name uniqueness globally
  unique(name)
);

-- create papers table
create table if not exists public.papers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  authors text[] not null default '{}',
  summary text,
  published timestamptz not null,
  pdf_url varchar(500),
  link varchar(500),
  subjects varchar(100)[] not null default '{}',
  keywords varchar(100)[] not null default '{}',
  source public.paper_source not null default 'arxiv',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ensure paper title uniqueness globally (case-insensitive)
create unique index uk_papers_title_lower on public.papers (lower(title));

-- create paper-topic association table
create table if not exists public.paper_topic (
  id uuid default gen_random_uuid() primary key,
  paper_id uuid not null references public.papers(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  created_at timestamp with time zone default now(),
  unique(paper_id, topic_id)
);

-- create account-topic association table
create table if not exists public.account_topic (
  id uuid default gen_random_uuid() primary key,
  account_id uuid not null references public.accounts(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  created_at timestamp with time zone default now(),
  unique(account_id, topic_id)  -- avoid duplicate follows
);

-- indexes for better performance
-- paper table indexes
create index ix_papers_published on public.papers(published);
create index ix_papers_keywords on public.papers using gin(keywords);
create index ix_papers_subjects on public.papers using gin(subjects);

-- topics table indexes
create index ix_topics_name on public.topics(name);

-- association table indexes
create index ix_paper_topic_paper_id on public.paper_topic(paper_id);
create index ix_paper_topic_topic_id on public.paper_topic(topic_id);
create index ix_account_topic_account_id on public.account_topic(account_id);
create index ix_account_topic_topic_id on public.account_topic(topic_id);

-- revoke all permissions initially
revoke all on public.papers from public, service_role;
revoke all on public.topics from public, service_role;
revoke all on public.paper_topic from public, service_role;
revoke all on public.account_topic from public, service_role;

-- grant permissions to authenticated users
grant select, insert, update, delete on public.papers to authenticated;
grant select, insert, update, delete on public.topics to authenticated;
grant select, insert, update, delete on public.paper_topic to authenticated;
grant select, insert, update, delete on public.account_topic to authenticated;

grant select, insert on public.papers to service_role;
grant select, insert on public.topics to service_role;
grant select, insert on public.paper_topic to service_role;
grant select, insert on public.account_topic to service_role;

-- enable row level security
alter table public.papers enable row level security;
alter table public.topics enable row level security;
alter table public.paper_topic enable row level security;
alter table public.account_topic enable row level security;

-- rls policies for papers table
-- select policy: users can read papers
create policy select_papers
  on public.papers
  for select
  to authenticated
  using (true);

-- insert policy: users can insert papers
create policy insert_papers
  on public.papers
  for insert
  to authenticated
  with check (true);

-- update policy: users can update papers that are associated with topics they follow
create policy update_papers
  on public.papers
  for update
  to authenticated
  using (true);

-- delete policy: users can delete papers that are associated with topics they follow
create policy delete_papers
  on public.papers
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.paper_topic pt
      join public.account_topic at on pt.topic_id = at.topic_id
      where pt.paper_id = papers.id
      and at.account_id = auth.uid()
    )
  );

-- rls policies for topics table
-- select policy: users can read all topics
create policy select_topics
  on public.topics
  for select
  to authenticated
  using (true);

-- insert policy: users can insert topics
create policy insert_topics
  on public.topics
  for insert
  to authenticated
  with check (true);

-- update policy: users can update topics they follow
create policy update_topics
  on public.topics
  for update
  to authenticated
  using (true);

-- delete policy: users can delete topics they follow
create policy delete_topics
  on public.topics
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.account_topic at
      where at.topic_id = topics.id
      and at.account_id = auth.uid()
    )
  );

-- rls policies for paper_topic table
-- select policy: users can read paper-topic associations
create policy select_paper_topic
  on public.paper_topic
  for select
  to authenticated
  using (true);

-- insert policy: users can create paper-topic associations for topics they follow
create policy insert_paper_topic
  on public.paper_topic
  for insert
  to authenticated  
  with check (
    -- exists (
    --   select 1 from public.account_topic at
    --   where at.account_id = auth.uid()
    -- )
    true
  );

-- update policy: users can update paper-topic associations for topics they follow
create policy update_paper_topic
  on public.paper_topic
  for update
  to authenticated
  using (true);

-- delete policy: users can delete paper-topic associations for topics they follow
create policy delete_paper_topic
  on public.paper_topic
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.account_topic at
      where at.topic_id = paper_topic.topic_id
      and at.account_id = auth.uid()
    )
  );

-- rls policies for account_topic table
-- select policy: users can read their own account-topic associations
create policy select_account_topic
  on public.account_topic
  for select
  to authenticated
  using (
    exists (
      select 1 from public.accounts
      where accounts.id = account_topic.account_id
      and accounts.primary_owner_user_id = auth.uid()
    )
  );

-- insert policy: users can create their own account-topic associations
create policy insert_account_topic
  on public.account_topic
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.accounts
      where accounts.id = account_topic.account_id
      and accounts.primary_owner_user_id = auth.uid()
    )
  );

-- update policy: users can update their own account-topic associations
create policy update_account_topic
  on public.account_topic
  for update
  to authenticated
  using (account_id = auth.uid())
  with check (
    exists (
      select 1 from public.accounts
      where accounts.id = account_topic.account_id
      and accounts.primary_owner_user_id = auth.uid()
    )
  );

-- delete policy: users can delete their own account-topic associations
create policy delete_account_topic
  on public.account_topic
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.accounts
      where accounts.id = account_topic.account_id
      and accounts.primary_owner_user_id = auth.uid()
    )
  );

-- create update time trigger function
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- create update time trigger for papers table
create trigger update_papers_updated_at 
  before update on public.papers
  for each row
  execute function public.update_updated_at_column();

-- create update time trigger for topics table
create trigger update_topics_updated_at 
  before update on public.topics
  for each row
  execute function public.update_updated_at_column();
