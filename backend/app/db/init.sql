-- ==========================================================
-- 「咖星图（CafeAtlas）」核心数据表 DDL（PostgreSQL 15+ / PostGIS）
-- 严格遵循技术架构文档第 7 章规范
-- ==========================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. 门店主表
CREATE TABLE IF NOT EXISTS shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    address VARCHAR(255) NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    business_hours VARCHAR(100),
    tags JSONB DEFAULT '[]'::jsonb,           -- ["有插座", "安静办公", "精品手冲"]
    poster_url TEXT NOT NULL,                 -- 50KB 封面占位图
    splat_url TEXT NOT NULL,                  -- CDN .sog/.spz 地址（带内容哈希）
    splat_size_kb INT DEFAULT 0,              -- 文件体积监控
    camera_config JSONB NOT NULL,             -- 初始机位、边界围栏、快捷视角胶囊
    menu_theme VARCHAR(32) DEFAULT 'warm_oak',
    status SMALLINT DEFAULT 1,                -- 0:草稿 1:上线 2:闭店
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shops_location ON shops USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_shops_status ON shops (status);

-- 2. 3D 空间交互锚点表
CREATE TABLE IF NOT EXISTS hotspots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL,                -- 'outlet' | 'menu' | 'seat' | 'equipment'
    title VARCHAR(64) NOT NULL,
    detail TEXT,
    pos_x REAL NOT NULL,
    pos_y REAL NOT NULL,
    pos_z REAL NOT NULL,
    cam_pos JSONB,                            -- 推荐观察机位 [x, y, z]
    sort_order INT DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_hotspots_shop ON hotspots (shop_id);

-- 3. 电子菜单明细表
CREATE TABLE IF NOT EXISTS menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    price NUMERIC(6, 2) NOT NULL,
    meta_json JSONB DEFAULT '{}'::jsonb,      -- 产区/处理法/风味/推荐标识
    is_available BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_menu_items_shop ON menu_items (shop_id);

-- 4. 轻量行为埋点表
CREATE TABLE IF NOT EXISTS analytics_events (
    id BIGSERIAL PRIMARY KEY,
    event_name VARCHAR(64) NOT NULL,          -- splat_loaded | stay_duration | hotspot_click | nav_click
    shop_id UUID,
    session_id VARCHAR(64),
    payload JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_event_name ON analytics_events (event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_shop_id ON analytics_events (shop_id);

-- ==========================================================
-- 初始演示种子数据（3 家风格各异的独立精品咖啡馆）
-- ==========================================================
INSERT INTO shops (
    id, name, address, location, business_hours, tags, poster_url, splat_url, splat_size_kb, camera_config, menu_theme, status
) VALUES
(
    '550e8400-e29b-41d4-a716-446655440001',
    '木屿手冲馆 · Oak & Drip',
    '徐汇区安福路 188 弄 6 号 1 层',
    ST_GeogFromText('SRID=4326;POINT(121.4418 31.2135)'),
    '08:30 - 20:00',
    '["精品手冲", "有插座", "暖木日光", "单品豆单"]'::jsonb,
    '/posters/oak-drip.webp',
    'builtin://warm_oak',
    6420,
    '{"initialPos":[3.8,2.1,4.6],"target":[0,1.0,0],"maxDistance":8.5,"minDistance":1.4,"minPolarAngle":0.45,"maxPolarAngle":1.52,"presets":[{"id":"overview","label":"全景入户","pos":[3.8,2.1,4.6],"target":[0,1.0,0]},{"id":"bar","label":"手冲吧台","pos":[-0.4,1.65,2.2],"target":[-1.2,1.05,-1.1]},{"id":"window","label":"阳光窗位","pos":[1.8,1.55,1.9],"target":[2.7,0.85,-0.5]}]}'::jsonb,
    'warm_oak',
    1
),
(
    '550e8400-e29b-41d4-a716-446655440002',
    '白昼画室 · Daylight Studio',
    '静安区富民路 89 号 2 层落地窗空间',
    ST_GeogFromText('SRID=4326;POINT(121.4526 31.2212)'),
    '08:00 - 22:00',
    '["安静办公", "有插座", "落地窗", "高速Wi-Fi"]'::jsonb,
    '/posters/daylight-studio.webp',
    'builtin://daylight_studio',
    7180,
    '{"initialPos":[4.2,2.2,4.4],"target":[0,1.0,0],"maxDistance":9.0,"minDistance":1.5,"minPolarAngle":0.45,"maxPolarAngle":1.52,"presets":[{"id":"overview","label":"全览空间","pos":[4.2,2.2,4.4],"target":[0,1.0,0]},{"id":"desk","label":"长桌工位","pos":[1.5,1.6,2.8],"target":[1.8,0.85,0.2]},{"id":"bar","label":"意式吧台","pos":[-1.6,1.65,2.3],"target":[-1.4,1.05,-1.2]}]}'::jsonb,
    'daylight_studio',
    1
),
(
    '550e8400-e29b-41d4-a716-446655440003',
    '琥珀巷弄 · Amber Vinyl Bar',
    '黄浦区南昌路 245 弄复古洋房天井',
    ST_GeogFromText('SRID=4326;POINT(121.4642 31.2168)'),
    '10:00 - 23:30',
    '["创意特调", "复古黑胶", "精品手冲", "微醺夜咖"]'::jsonb,
    '/posters/amber-vinyl.webp',
    'builtin://midnight_vinyl',
    6890,
    '{"initialPos":[3.6,1.95,4.2],"target":[0,0.95,0],"maxDistance":8.0,"minDistance":1.3,"minPolarAngle":0.45,"maxPolarAngle":1.52,"presets":[{"id":"overview","label":"入店氛围","pos":[3.6,1.95,4.2],"target":[0,0.95,0]},{"id":"bar","label":"特调主吧","pos":[0.1,1.55,2.0],"target":[-1.1,1.05,-1.1]},{"id":"lounge","label":"黑胶沙发","pos":[-1.4,1.45,2.5],"target":[2.1,0.75,0.8]}]}'::jsonb,
    'midnight_vinyl',
    1
)
ON CONFLICT (id) DO NOTHING;
