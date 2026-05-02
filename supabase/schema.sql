-- ============================================
-- 海龟汤微信小程序 - Supabase 数据库 Schema
-- ============================================

-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========== 用户表 ==========
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  openid TEXT UNIQUE NOT NULL,
  nickname TEXT DEFAULT '侦探新手',
  avatar TEXT DEFAULT '',
  level INTEGER DEFAULT 1,
  exp INTEGER DEFAULT 0,
  coins INTEGER DEFAULT 500,
  diamonds INTEGER DEFAULT 10,
  is_online BOOLEAN DEFAULT false,
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 用户表索引
CREATE INDEX idx_users_openid ON users(openid);
CREATE INDEX idx_users_level ON users(level DESC);

-- ========== 题目表 ==========
CREATE TABLE puzzles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  soup TEXT NOT NULL,           -- 汤面（题目描述）
  answer TEXT NOT NULL,         -- 汤底（真相）
  hints JSONB DEFAULT '[]',    -- 提示列表
  difficulty INTEGER DEFAULT 3 CHECK (difficulty BETWEEN 1 AND 5),
  category TEXT DEFAULT '逻辑推理',
  author_id UUID REFERENCES users(id),
  likes INTEGER DEFAULT 0,
  plays INTEGER DEFAULT 0,
  is_official BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 题目表索引
CREATE INDEX idx_puzzles_category ON puzzles(category);
CREATE INDEX idx_puzzles_difficulty ON puzzles(difficulty);

-- ========== 房间表 ==========
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  host_user_id UUID NOT NULL REFERENCES users(id),
  max_players INTEGER DEFAULT 6 CHECK (max_players BETWEEN 2 AND 10),
  puzzle_id INTEGER REFERENCES puzzles(id),
  is_private BOOLEAN DEFAULT false,
  password TEXT,
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'finished')),
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 房间表索引
CREATE INDEX idx_rooms_status ON rooms(status) WHERE is_deleted = false;

-- ========== 房间玩家表 ==========
CREATE TABLE room_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  is_host BOOLEAN DEFAULT false,
  is_ready BOOLEAN DEFAULT false,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);

-- ========== 游戏记录表 ==========
CREATE TABLE game_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  puzzle_id INTEGER NOT NULL REFERENCES puzzles(id),
  room_id UUID REFERENCES rooms(id),
  is_win BOOLEAN DEFAULT false,
  questions_count INTEGER DEFAULT 0,
  hints_used INTEGER DEFAULT 0,
  duration INTEGER DEFAULT 0,  -- 秒
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 游戏记录索引
CREATE INDEX idx_game_records_user ON game_records(user_id, created_at DESC);

-- ========== 签到记录表 ==========
CREATE TABLE checkin_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  date DATE NOT NULL,
  streak INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- ========== 好友关系表 ==========
CREATE TABLE friendships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  friend_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, friend_id)
);

-- 好友关系索引
CREATE INDEX idx_friendships_user ON friendships(user_id);

-- ========== 题目收藏表 ==========
CREATE TABLE puzzle_favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  puzzle_id INTEGER NOT NULL REFERENCES puzzles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, puzzle_id)
);

-- ========== 每日挑战表 ==========
CREATE TABLE daily_challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE UNIQUE NOT NULL,
  puzzle_id INTEGER NOT NULL REFERENCES puzzles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========== 商城物品表 ==========
CREATE TABLE shop_items (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'avatar_frame',  -- avatar_frame, bubble, title, effect
  price INTEGER NOT NULL,
  currency_type TEXT DEFAULT 'coins' CHECK (currency_type IN ('coins', 'diamonds')),
  icon TEXT,
  preview TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========== 用户物品表 ==========
CREATE TABLE user_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  item_id INTEGER NOT NULL REFERENCES shop_items(id),
  is_equipped BOOLEAN DEFAULT false,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, item_id)
);

-- ========== 数据库函数 ==========

-- 添加用户经验（自动升级）
CREATE OR REPLACE FUNCTION add_user_exp(uid UUID, exp_amount INTEGER)
RETURNS VOID AS $$
DECLARE
  new_exp INTEGER;
  new_level INTEGER;
BEGIN
  UPDATE users SET exp = exp + exp_amount WHERE id = uid
  RETURNING exp INTO new_exp;
  
  -- 每 1000 经验升一级
  new_level := (new_exp / 1000) + 1;
  UPDATE users SET level = new_level WHERE id = uid;
END;
$$ LANGUAGE plpgsql;

-- 添加用户金币
CREATE OR REPLACE FUNCTION add_user_coins(uid UUID, amount INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE users SET coins = coins + amount WHERE id = uid;
END;
$$ LANGUAGE plpgsql;

-- 扣除用户金币
CREATE OR REPLACE FUNCTION deduct_user_coins(uid UUID, amount INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE users SET coins = coins - amount WHERE id = uid;
END;
$$ LANGUAGE plpgsql;

-- 扣除用户钻石
CREATE OR REPLACE FUNCTION deduct_user_diamonds(uid UUID, amount INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE users SET diamonds = diamonds - amount WHERE id = uid;
END;
$$ LANGUAGE plpgsql;

-- 获取胜场排行榜
CREATE OR REPLACE FUNCTION get_wins_leaderplate(limit_count INTEGER DEFAULT 50)
RETURNS TABLE(user_id UUID, nickname TEXT, avatar TEXT, value INTEGER) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id as user_id,
    u.nickname,
    u.avatar,
    COUNT(CASE WHEN gr.is_win THEN 1 END)::INTEGER as value
  FROM users u
  LEFT JOIN game_records gr ON gr.user_id = u.id
  GROUP BY u.id
  ORDER BY value DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- 获取连胜排行榜
CREATE OR REPLACE FUNCTION get_streak_leaderplate(limit_count INTEGER DEFAULT 50)
RETURNS TABLE(user_id UUID, nickname TEXT, avatar TEXT, value INTEGER) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id as user_id,
    u.nickname,
    u.avatar,
    COALESCE(MAX(cr.streak), 0)::INTEGER as value
  FROM users u
  LEFT JOIN checkin_records cr ON cr.user_id = u.id
  GROUP BY u.id
  ORDER BY value DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- ========== RLS 策略 ==========
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_records ENABLE ROW LEVEL SECURITY;

-- 服务端使用 service_role key，绕过 RLS
-- 前端如直接访问，需配置 RLS 策略
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);
