-- ============================================
-- 海龟汤数据库 Schema v2（修复版）
-- 按顺序执行，每步独立
-- ============================================

-- 第1步：启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 第2步：用户表（所有其他表依赖此表）
CREATE TABLE IF NOT EXISTS users (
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

-- 第3步：题目表（不依赖其他表）
CREATE TABLE IF NOT EXISTS puzzles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  soup TEXT NOT NULL,
  answer TEXT NOT NULL,
  hints JSONB DEFAULT '[]',
  difficulty INTEGER DEFAULT 3,
  category TEXT DEFAULT '逻辑推理',
  author_id UUID REFERENCES users(id),
  likes INTEGER DEFAULT 0,
  plays INTEGER DEFAULT 0,
  is_official BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 第4步：房间表
CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  host_user_id UUID NOT NULL REFERENCES users(id),
  max_players INTEGER DEFAULT 6,
  puzzle_id INTEGER REFERENCES puzzles(id),
  is_private BOOLEAN DEFAULT false,
  password TEXT,
  status TEXT DEFAULT 'waiting',
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 第5步：房间玩家表
CREATE TABLE IF NOT EXISTS room_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  is_host BOOLEAN DEFAULT false,
  is_ready BOOLEAN DEFAULT false,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);

-- 第6步：游戏记录表
CREATE TABLE IF NOT EXISTS game_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  puzzle_id INTEGER NOT NULL REFERENCES puzzles(id),
  room_id UUID REFERENCES rooms(id),
  is_win BOOLEAN DEFAULT false,
  questions_count INTEGER DEFAULT 0,
  hints_used INTEGER DEFAULT 0,
  duration INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 第7步：签到记录表
CREATE TABLE IF NOT EXISTS checkin_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  date DATE NOT NULL,
  streak INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- 第8步：好友关系表
CREATE TABLE IF NOT EXISTS friendships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  friend_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, friend_id)
);

-- 第9步：题目收藏表
CREATE TABLE IF NOT EXISTS puzzle_favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  puzzle_id INTEGER NOT NULL REFERENCES puzzles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, puzzle_id)
);

-- 第10步：每日挑战表
CREATE TABLE IF NOT EXISTS daily_challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE UNIQUE NOT NULL,
  puzzle_id INTEGER NOT NULL REFERENCES puzzles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 第11步：商城物品表
CREATE TABLE IF NOT EXISTS shop_items (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'avatar_frame',
  price INTEGER NOT NULL,
  currency_type TEXT DEFAULT 'coins',
  icon TEXT,
  preview TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 第12步：用户物品表
CREATE TABLE IF NOT EXISTS user_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  item_id INTEGER NOT NULL REFERENCES shop_items(id),
  is_equipped BOOLEAN DEFAULT false,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, item_id)
);

-- 第13步：索引
CREATE INDEX IF NOT EXISTS idx_users_openid ON users(openid);
CREATE INDEX IF NOT EXISTS idx_users_level ON users(level DESC);
CREATE INDEX IF NOT EXISTS idx_puzzles_category ON puzzles(category);
CREATE INDEX IF NOT EXISTS idx_puzzles_difficulty ON puzzles(difficulty);
CREATE INDEX IF NOT EXISTS idx_game_records_user ON game_records(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_friendships_user ON friendships(user_id);

-- 第14步：数据库函数
CREATE OR REPLACE FUNCTION add_user_exp(uid UUID, exp_amount INTEGER) RETURNS VOID AS $$
DECLARE new_exp INTEGER; new_level INTEGER;
BEGIN
  UPDATE users SET exp = exp + exp_amount WHERE id = uid RETURNING exp INTO new_exp;
  new_level := (new_exp / 1000) + 1;
  UPDATE users SET level = new_level WHERE id = uid;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION add_user_coins(uid UUID, amount INTEGER) RETURNS VOID AS $$
BEGIN UPDATE users SET coins = coins + amount WHERE id = uid; END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION deduct_user_coins(uid UUID, amount INTEGER) RETURNS VOID AS $$
BEGIN UPDATE users SET coins = coins - amount WHERE id = uid; END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION deduct_user_diamonds(uid UUID, amount INTEGER) RETURNS VOID AS $$
BEGIN UPDATE users SET diamonds = diamonds - amount WHERE id = uid; END;
$$ LANGUAGE plpgsql;

-- 第15步：种子题目数据
INSERT INTO puzzles (title, soup, answer, hints, difficulty, category, is_official) VALUES
('午夜电梯', '一个女人住在30楼。每天早上她乘电梯到1楼上班，晚上回来时，如果电梯里有人或外面下雨，她会乘电梯直达30楼；否则，她会乘电梯到10楼，然后走楼梯上去。为什么？', '她是个侏儒（身材矮小），够不到30楼的按钮，但能够到10楼的。当电梯里有人时，可以请人帮忙按30楼；下雨天外面有人时，也可以请人帮忙。', '["她的身高有问题","她能够到10楼的按钮","有人的时候不需要自己按"]', 3, '逻辑推理', true),
('消失的乘客', '一辆公交车上，司机看到一位乘客在座位上睡着了。到站后，乘客下车了。但司机回头一看，那个座位上又坐着另一个一模一样的人。为什么？', '下车的乘客是双胞胎中的一个，另一个在下一站上车坐在了同一个座位。', '["不是同一个人","有双胞胎","座位是空的"]', 4, '悬疑惊悚', true),
('神秘来信', '小明收到一封信，打开后发现是白纸。他立刻报了警。为什么？', '信封上有邮票和地址，但信纸是空白的。这意味着有人用隐形墨水写了威胁信，小明用紫外线灯照射后看到了威胁内容。', '["信封有信息","信纸不是真的空白","威胁内容"]', 3, '都市传说', true),
('最后的晚餐', '五个人围坐在桌前吃晚餐。吃完后，其中一个人死了。其他人安然无恙。为什么？', '食物中被下了慢性毒药，但只有死者吃了特定的食物（比如海鲜过敏），其他人没有吃那道菜。', '["不是所有人都吃了一样的东西","有毒","特定食物"]', 5, '推理剧情', true),
('深夜便利店', '凌晨3点，一个男人走进便利店买了一瓶水。店员看了他一眼，立刻报了警。为什么？', '新闻上刚报道了一起银行抢劫案，监控截图中的劫匪和这个男人长得一模一样。店员认出了他。', '["新闻报道","长相","店员认出来了"]', 2, '日常推理', true),
('跳楼的男人', '一个男人站在楼顶准备跳楼。突然，他转身走了，还面带微笑。发生了什么？', '他原本想跳楼，但站在楼顶时看到了对面楼的大字报："跳楼者罚款500元"。他觉得太贵了，不值得。', '["他改变了主意","看到了什么","罚款"]', 2, '逻辑推理', true),
('绳子上的猫', '一根绳子上绑着一只猫。绳子的另一端绑在天花板上。猫离地面2米。地面上有一把剪刀。谁死了？', '没有人死。猫可以用爪子抓住绳子，不会掉下来。剪刀在地上，猫够不到。', '["不是人","猫能自救","绳子长度"]', 3, '逻辑推理', true),
('火车上的谋杀', '一个人在火车上被杀了。侦探发现死者的手机上有一条未发送的短信："我错了，原谅我。"谁杀了他？', '死者的妻子。那条短信是死者发给妻子的，妻子读到后依然选择了报复。', '["短信给谁","感情纠纷","预谋"]', 4, '悬疑惊悚', true),
('图书馆的书', '图书馆里有一本书，每年只有一个人借阅。为什么？', '那是一本诅咒书，传说读过的人都会遭遇不幸。所以每年只有不信邪的人才会借。', '["传说","诅咒","不信邪"]', 3, '都市传说', true),
('生日蛋糕', '小红的生日蛋糕上有5根蜡烛。她吹灭了所有蜡烛后，蛋糕上还有火。为什么？', '蛋糕上装饰了食用花卉，那些"蜡烛"其实是干冰做的装饰，吹灭的是真正的蜡烛。', '["不是所有火都是蜡烛","装饰","干冰"]', 3, '逻辑推理', true)
ON CONFLICT DO NOTHING;
