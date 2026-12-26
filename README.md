# 咖星图（CafeAtlas）

大连独立精品咖啡 **3D 实景空间指南** —— 基于 `Vue 3 + TypeScript + Three.js + @sparkjsdev/spark` 与 `Python FastAPI` 的前后端分离原型，内置 3D 高斯溅射（3DGS）实景看座、全大连 10 区建筑感星图、3D 城市文化咖啡护照、商家工作台与 1 分钟 3D 锚点打点后台。

> 默认开启 `VITE_USE_MOCK=true` 开箱即用演示模式，无需后端或地图 Key 即可直接运行体验。

---

## 核心功能

- **🗺️ 全大连 10 区建筑感星图（`MapHome`）**：
  - 覆盖中山、西岗、沙河口、甘井子、高新园区、旅顺口、金普新区、普兰店、瓦房店、庄河全部 10 个行政区；
  - 3 级缩放聚合（城区气泡 → 店名胶囊 → 简介与距离卡片），支持多维专业咖啡筛选（风格、人均、插座/Wi-Fi、宠物友好、营业状态、客流）。
- **☕ 门店详情与 3D 实景看座（`ShopDetail`）**：
  - 内置可交互 3D 咖啡馆预览场景 + **真实 3DGS 文件加载**（支持 `.sog` / `.spz` / `.ply` / `.splat` / `.ksplat`）；
  - 3D 空间内挂载金色悬浮交互锚点（靠窗插座、手冲吧台、设备与声场）；
  - 杂志风电子豆单、可视化手绘/实拍菜单（支持 3D 立体翻页与平面放大）、一键生成门店数字名片。
- **📘 大连城市文化咖啡护照（`DiscoverFeed`）**：
  - 定位围栏核验、领取前共创定制封皮颜色 / 大连文化徽章（海浪海鸥 / 201 电车 / 星海灯塔 / 南山银杏）/ 烫金边框纹样，签发后生成唯一编号与「首次抵达大连」纪念戳；
  - 3D 仿真翻页书本与贴纸图鉴墙。
- **🏪 B 端商家工作台（`#/merchant`）**：
  - 实时客流状态同步、可爱手绘菜单 AI 生成与实拍上传、当季豆单在售/售罄管理。
- **✦ 内部 1 分钟 3D 打点后台（`#/admin`） & 极简验片台（`#/splat-lab`）**：
  - 焦点辅助球可视化拾取 3D 锚点坐标与推荐机位；
  - 纯净验片台支持拖拽 `.sog/.spz/.ply`、切换深炭/中灰/浅米背景查雾、一键翻转与 `WASD`/方向垫室内漫步。
- **🎨 主题与移动端适配**：
  - 参考「晨曦柔米」日间主题与「谧夜曙光」暗夜主题一键切换；
  - PWA `manifest.json`、安全区 `env(safe-area-inset-*)` 适配、Hash 路由与防回弹手势。

---

## 目录结构

```text
cafeatlas/
├── frontend/                   # Vue 3 + TypeScript + Vite + Three.js + @sparkjsdev/spark
│   ├── public/
│   │   ├── manifest.json
│   │   └── splat-inspector.html   # 免安装单文件 3DGS 质检验收器
│   └── src/
│       ├── adapters/              # 地图适配器（星图底图 / 高德地图）
│       ├── api/                   # 前端接口层（支持 Mock / 真实 FastAPI 切换）
│       ├── components/
│       │   ├── SplatViewer/       # Three.js + Spark 3DGS 核心渲染与漫步控制器
│       │   ├── HotspotLayer/      # 3D -> 2D 投影悬浮锚点层
│       │   ├── CoffeePassport/    # 3D 咖啡护照本与预留消费核验组件
│       │   ├── VisualMenu/        # 3D 立体菜单卡片
│       │   ├── MenuDrawer/        # 杂志风电子豆单抽屉
│       │   ├── ShareCard/         # 门店数字名片生成弹窗
│       │   ├── MapFilter/         # 咖啡多维筛选抽屉
│       │   └── WechatShell/       # 小程序导航胶囊、TabBar、登录与定位弹窗
│       ├── pages/                 # MapHome / ShopDetail / DiscoverFeed / CollectionView / ProfileView / AdminEditor / SplatLab / merchant/MerchantHub
│       ├── stores/                # 全局响应式状态与本地持久化
│       └── utils/                 # 3D 场景构建、Splat 本地缓存、贴纸生成、地理围栏
├── backend/                    # Python FastAPI + Pydantic + SQLAlchemy + PostGIS DDL
│   └── app/
│       ├── api/v1/                # auth / shops / merchant / admin / analytics
│       ├── core/                  # config / security (JWT) / cache
│       ├── db/                    # init.sql (PostGIS DDL) / models / session
│       ├── schemas/               # Pydantic 数据契约
│       └── services/              # OSS 存储与 OCR/VLM 薄适配器层
├── docs/                       # 3DGS 实景采集与渲染攻关技术文档 + 单文件验片器
├── tools/                      # Google Colab 3DGS 视频训练 Notebook
├── nginx/                      # Nginx 反向代理配置
└── docker-compose.yml          # 容器编排配置
```

---

## 快速启动（Windows PowerShell / 跨平台）

### 1. 启动前端（开箱即用演示模式）

```powershell
cd frontend
npm install
npm run dev
```

启动后访问：
- 电脑端主页面：`http://localhost:5173/#/`
- 1 分钟 3D 打点后台：`http://localhost:5173/#/admin`
- 极简 3DGS 验片台：`http://localhost:5173/#/splat-lab`
- 免安装单文件验片器：`http://localhost:5173/splat-inspector.html`
- 手机局域网直连：访问终端输出的 `http://<本机局域网IP>:5173/#/`

### 2. 生产构建检查

```powershell
cd frontend
npm run build
```

### 3. 启动后端（可选）

将 `.env.example` 复制为 `.env` 并按需填写配置：

```powershell
docker compose up -d
```

或在本地 Python 环境中直接启动 FastAPI：

```powershell
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

> 前端切换 `VITE_USE_MOCK=false` 并配置 `VITE_API_BASE_URL` 即可直连后端 API。

---

## 3DGS 视频训练（Google Colab）

仓库 `tools/` 目录提供 `CafeAtlas_3DGS_v22_Crisp.ipynb` 与 `CafeAtlas_Video_to_3DGS_Colab.ipynb`，支持在 Colab L4/T4 GPU 上对室内视频自动执行：
- iPhone HDR 自动色调映射与双层去模糊抽帧；
- COLMAP 全视角闭环 / 序列对齐；
- `gsplat` 3DGS 训练导出 `.ply`，再通过 [SuperSplat](https://superspl.at/editor) 压缩导出 `.sog` / `.spz` 供前端流畅加载。

详细采集与验收标准见 [`docs/3DGS实景采集与渲染攻关技术文档_v1.0.md`](docs/3DGS实景采集与渲染攻关技术文档_v1.0.md)。

---

## License

MIT
