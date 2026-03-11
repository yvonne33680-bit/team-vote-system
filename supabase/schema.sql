-- 公司团建投票系统 - Supabase 数据库建表 SQL

-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 用户表 (与 Supabase Auth 关联，id 为 auth.users.id)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar TEXT,
  wechat_id TEXT UNIQUE,
  password_hash TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 团建活动表
CREATE TABLE IF NOT EXISTS public.activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  creator_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 投票表 (每个用户对每个活动只能投一票)
CREATE TABLE IF NOT EXISTS public.votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, activity_id)
);

-- 评论表
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 系统设置表
CREATE TABLE IF NOT EXISTS public.settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT UNIQUE NOT NULL,
  value JSONB
);

-- 创建管理员: 需在 Supabase Dashboard > Authentication > Users 中手动创建
-- Email: admin@company.com, Password: admin123
-- 然后在 SQL Editor 执行: UPDATE users SET is_admin = true WHERE id = '<admin-user-id>';

-- 启用 Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- users 策略
CREATE POLICY "Users are viewable by everyone" ON public.users
  FOR SELECT USING (true);

CREATE POLICY "Users can update own row" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own row" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- activities 策略
CREATE POLICY "Activities are viewable by everyone" ON public.activities
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create activities" ON public.activities
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update own activities" ON public.activities
  FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "Creators and admins can delete activities" ON public.activities
  FOR DELETE USING (
    auth.uid() = creator_id OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true)
  );

-- votes 策略
CREATE POLICY "Votes are viewable by everyone" ON public.votes
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can vote" ON public.votes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own votes" ON public.votes
  FOR DELETE USING (auth.uid() = user_id);

-- comments 策略
CREATE POLICY "Comments are viewable by everyone" ON public.comments
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can comment" ON public.comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Commenters and admins can delete comments" ON public.comments
  FOR DELETE USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true)
  );

-- settings 策略
CREATE POLICY "Settings viewable by everyone" ON public.settings
  FOR SELECT USING (true);

CREATE POLICY "Only admins can modify settings" ON public.settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true)
  );

-- 创建投票数量视图
CREATE OR REPLACE VIEW public.activity_vote_counts AS
SELECT 
  a.id,
  a.title,
  a.description,
  a.creator_id,
  a.created_at,
  COALESCE(v.vote_count, 0)::int AS vote_count
FROM public.activities a
LEFT JOIN (
  SELECT activity_id, COUNT(*) AS vote_count
  FROM public.votes
  GROUP BY activity_id
) v ON a.id = v.activity_id
ORDER BY vote_count DESC;

-- 插入默认设置 (投票截止时间，null 表示不限制)
INSERT INTO public.settings (key, value) VALUES ('vote_deadline', NULL)
ON CONFLICT (key) DO NOTHING;

-- 创建索引加速查询
CREATE INDEX IF NOT EXISTS idx_activities_creator ON public.activities(creator_id);
CREATE INDEX IF NOT EXISTS idx_activities_created ON public.activities(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_votes_user ON public.votes(user_id);
CREATE INDEX IF NOT EXISTS idx_votes_activity ON public.votes(activity_id);
CREATE INDEX IF NOT EXISTS idx_comments_activity ON public.comments(activity_id);
