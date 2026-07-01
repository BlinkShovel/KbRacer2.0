# 键盘车神教圈速榜 2.0 - 项目规划文档

## 一、项目概述

### 1.1 项目背景

「键盘车神教圈速榜」是一个以赛道圈速数据为核心的汽车性能评测数据平台，由知名车评人「教主」维护。当前 1.0 版本（https://kbracer.github.io/）为纯静态网站，所有赛道、车型、圈速数据以本地 JSON 文件存储，需手动编辑 JSON 并重新部署来更新数据。

随着数据量增长和维护需求提升，1.0 版本面临以下痛点：

- **数据维护成本高**：每次新增或修改数据需手动编辑 JSON 文件、提交代码、重新部署
- **无后台管理**：无法通过可视化界面管理数据，不支持多人协作
- **表头结构写死**：不同赛道的表格列固定在前端代码中，扩展不灵活
- **缺乏数据分析**：无数据统计和可视化功能

### 1.2 项目目标

构建一个 2.0 版本的全栈 Web 应用，实现：

1. **后台管理系统**：通过可视化界面管理赛道、车型、圈速数据，告别手动编辑 JSON
2. **动态表头**：每个赛道可自定义表格字段（字段名、类型、排序、是否必填等），灵活扩展
3. **多用户协作**：支持多人登录后台管理数据
4. **数据统计分析**：圈速排名趋势、车型对比等数据可视化
5. **数据迁移**：支持批量导入现有 1.0 版 JSON 数据到数据库
6. **现代化 UI**：重新设计更现代化的用户界面

### 1.3 项目性质

个人/业余项目，按 MVP（最小可行产品）方式迭代开发。

---

## 二、1.0 版本现状分析

### 2.1 页面结构

1.0 版为单页面应用，包含以下区域：

| 区域 | 内容 |
|------|------|
| 页面标题 | 键盘车神教锐思圈速榜 |
| 赛道切换 Tab | 锐思圈速榜 / 易车金港圈速榜 / 大V榜 |
| 搜索功能 | 按车型名称搜索 |
| 筛选器 | 级别（所有/MPV/跑车）、子分类（轿车A00-A/B/C级、SUV小型-大型）、原厂/改装、油/电、国产/合资/进口 |
| 数据表格 | 展示圈速排行数据 |
| 说明书 | 改装程度说明、气温影响、轮胎磨损、尾速说明、动态起步说明 |

### 2.2 表头字段

**锐思圈速榜 / 易车金港圈速榜：**

| 排名 | 车型 | 售价 | 马力(Ps) | 圈速 | 轮胎 | 气温(℃) | 动力总成 | 尾速 | 0-100 | 改装程度 | 链接 |

**大V榜：**

| 排名 | 车型 | 车手 | 圈速 | 马力(Ps) | 轮胎 | 气温(℃) | 动力总成 | 尾速 | 0-100 | 是否改装 | 链接 |

> 关键差异：大V榜多了「车手」字段，「改装程度」变为「是否改装」

### 2.3 筛选维度

- **级别**：所有 / MPV / 跑车
- **轿车子类**：A00级 / A0级 / A级 / B级 / C级
- **SUV子类**：小型 / 紧凑型 / 中型 / 中大型 / 大型
- **改装**：原厂 / 改装
- **动力**：油 / 电
- **产地**：国产 / 合资 / 进口

### 2.4 说明书内容

- **改装程度**：-1（低规格轮胎/额外负重）、0（原厂/换胎刹车心情件）、1（轻度改装）、2（中度改装）、3（赛化改装）
- **气温影响**：最佳10-25℃，高温影响自吸和小马力涡轮车，低温影响热熔胎
- **轮胎磨损**：部分测试车轮胎有磨损/年份过久，影响圈速
- **尾速说明**：赛道最高速度，受动力和弯道性能影响
- **动态起步**：采用 Hot lap（飞行圈）方式，非静止起步

---

## 三、技术架构

### 3.1 技术选型

| 层级 | 技术方案 | 说明 |
|------|---------|------|
| 前端框架 | Vue 3 (Composition API) + JavaScript | 渐进式框架，生态成熟 |
| 构建工具 | Vite | 极速开发体验，HMR 快 |
| UI 组件库 | Element Plus | Vue3 生态最成熟的组件库，表格/表单组件丰富 |
| 状态管理 | Pinia | Vue3 官方推荐，轻量简洁 |
| 路由 | Vue Router 4 | 官方路由方案 |
| HTTP 客户端 | Axios | 功能全面的请求库 |
| 后端框架 | Express.js | 轻量灵活，上手快，适合中小项目 |
| 数据库 | MongoDB 7.x | Schema-less 天然适配动态表头需求 |
| ODM | Mongoose | 提供 Schema 校验、插件支持（如分页） |
| 认证 | JWT (jsonwebtoken) | 无状态认证，适合前后端分离 |
| 文件上传 | Multer | Express 生态成熟的文件上传中间件 |
| 部署 | VPS (Ubuntu) + Nginx + PM2 | 稳定可靠，成本可控 |

### 3.2 架构设计

```
┌──────────────────────────────────────────────────┐
│                   用户浏览器                       │
└──────────────────┬───────────────────────────────┘
                   │ HTTP
┌──────────────────▼───────────────────────────────┐
│                   Nginx 反向代理                    │
│   / → Vue3 静态资源 (dist/)                        │
│   /api → Express 服务 (PM2, port:3000)             │
│   /uploads → 静态文件 (图片)                        │
└──────────────────┬───────────────────────────────┘
                   │
        ┌──────────┴──────────┐
        ▼                     ▼
┌───────────────┐   ┌─────────────────┐
│ Vue3 前端 SPA  │   │ Express 后端 API │
│               │   │                 │
│ - 用户端展示   │   │ - RESTful API   │
│ - 管理后台     │   │ - JWT 鉴权      │
│               │   │ - 文件上传      │
└───────────────┘   └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │   MongoDB 7.x   │
                    │                 │
                    │ - tracks        │
                    │ - column_configs│
                    │ - lap_records   │
                    │ - users         │
                    │ - operation_logs│
                    └─────────────────┘
```

### 3.3 代码组织（Monorepo）

```
kbracer-2.0/
├── client/                       # Vue3 前端项目
│   ├── src/
│   │   ├── views/                # 页面组件
│   │   │   ├── public/           # 用户端展示页
│   │   │   │   ├── TrackDetail.vue   # 首页（赛道详情，el-tabs切换）
│   │   │   │   └── CarDetail.vue     # 车型详情（跨赛道对比）
│   │   │   └── admin/            # 后台管理页
│   │   │       ├── Login.vue         # 登录页
│   │   │       ├── Dashboard.vue     # 仪表盘
│   │   │       ├── Tracks.vue        # 赛道管理
│   │   │       ├── ColumnConfig.vue  # 表头配置
│   │   │       ├── Records.vue       # 圈速记录管理
│   │   │       ├── Import.vue        # 数据导入
│   │   │       ├── Images.vue        # 图片管理
│   │   │       ├── Users.vue         # 用户管理
│   │   │       ├── Stats.vue         # 数据统计
│   │   │       ├── Logs.vue          # 操作日志
│   │   │       └── Profile.vue       # 个人设置
│   │   ├── components/           # 公共组件
│   │   │   ├── public/               # 用户端组件
│   │   │   │   ├── LapTable.vue          # 圈速表格(动态列)
│   │   │   │   ├── FilterBar.vue         # 筛选栏
│   │   │   │   ├── LapTimeDisplay.vue    # 圈速格式化
│   │   │   │   └── RankBadge.vue         # 排名徽章
│   │   │   ├── admin/                # 管理端组件
│   │   │   │   ├── ColumnConfigEditor.vue # 表头配置编辑器
│   │   │   │   ├── RecordForm.vue        # 记录表单
│   │   │   │   ├── RecordBatchOps.vue    # 批量操作工具栏
│   │   │   │   ├── ImportPreview.vue     # JSON导入预览
│   │   │   │   ├── ImageUploader.vue     # 图片上传
│   │   │   │   └── StatsChart.vue        # 统计图表
│   │   │   └── common/               # 通用组件
│   │   │       ├── ConfirmDialog.vue     # 确认弹窗
│   │   │       ├── SearchInput.vue       # 搜索输入框
│   │   │       └── PageHeader.vue        # 页面头部
│   │   ├── composables/          # 组合式函数
│   │   │   ├── useTable.js           # 表格通用逻辑
│   │   │   ├── useAuth.js            # 认证逻辑
│   │   │   └── usePagination.js      # 分页逻辑
│   │   ├── stores/               # Pinia 状态管理
│   │   │   ├── user.js               # 用户状态
│   │   │   ├── track.js              # 赛道状态
│   │   │   └── app.js                # 应用全局状态
│   │   ├── router/               # 路由配置
│   │   │   └── index.js
│   │   ├── api/                  # API 请求封装
│   │   │   ├── request.js            # Axios 实例 + 拦截器
│   │   │   ├── auth.js               # 认证 API
│   │   │   ├── track.js              # 赛道 API
│   │   │   ├── record.js             # 记录 API
│   │   │   ├── column.js             # 表头 API
│   │   │   ├── upload.js             # 上传 API
│   │   │   ├── stats.js              # 统计 API
│   │   │   └── user.js               # 用户管理 API
│   │   ├── assets/               # 静态资源
│   │   ├── utils/                # 工具函数
│   │   │   ├── format.js             # 格式化工具
│   │   │   └── validate.js           # 校验工具
│   │   ├── App.vue
│   │   └── main.js
│   ├── public/
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── server/                       # Express 后端项目
│   ├── src/
│   │   ├── controllers/          # 控制器层
│   │   │   ├── authController.js     # 认证
│   │   │   ├── trackController.js    # 赛道
│   │   │   ├── recordController.js   # 圈速记录
│   │   │   ├── columnController.js   # 表头配置
│   │   │   ├── uploadController.js   # 文件上传
│   │   │   ├── statsController.js    # 数据统计
│   │   │   └── userController.js     # 用户管理
│   │   ├── models/               # Mongoose 数据模型
│   │   │   ├── Track.js
│   │   │   ├── ColumnConfig.js
│   │   │   ├── LapRecord.js
│   │   │   ├── User.js
│   │   │   └── OperationLog.js
│   │   ├── routes/               # 路由定义
│   │   │   ├── index.js              # 路由汇总
│   │   │   ├── auth.js
│   │   │   ├── tracks.js
│   │   │   ├── records.js
│   │   │   ├── columns.js
│   │   │   ├── upload.js
│   │   │   ├── stats.js
│   │   │   └── users.js
│   │   ├── middleware/           # 中间件
│   │   │   ├── auth.js               # JWT 鉴权
│   │   │   ├── upload.js             # 文件上传配置
│   │   │   ├── errorHandler.js       # 全局错误处理
│   │   │   └── logger.js            # 请求日志
│   │   ├── services/             # 业务逻辑层
│   │   │   ├── trackService.js
│   │   │   ├── recordService.js
│   │   │   ├── columnService.js
│   │   │   ├── statsService.js
│   │   │   └── importService.js
│   │   ├── utils/                # 工具函数
│   │   │   ├── response.js           # 统一响应格式
│   │   │   ├── pagination.js         # 分页工具
│   │   │   └── crypto.js            # 加密工具
│   │   ├── config/               # 配置
│   │   │   ├── database.js           # MongoDB 连接
│   │   │   └── index.js             # 环境配置
│   │   └── scripts/              # 脚本
│   │       └── seed.js               # 初始化种子数据
│   ├── uploads/                  # 上传文件目录
│   ├── app.js                    # Express 入口
│   ├── .env.example              # 环境变量示例
│   └── package.json
│
├── nginx.conf                    # Nginx 配置示例
├── docker-compose.yml            # 可选 Docker 部署
├── .gitignore
└── package.json                  # 根 package.json (workspace 脚本)
```

---

## 四、数据库设计（MongoDB Collections）

### 4.1 tracks（赛道集合）

存储赛道基本信息。

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| _id | ObjectId | ✓ | 自动生成 |
| name | String | ✓ | 赛道名称，如"锐思赛道" |
| slug | String | ✓ | URL 标识，如"ruisi"（唯一） |
| location | String | | 地点，如"北京锐思赛车场" |
| length | Number | | 赛道长度(米) |
| description | String | | 赛道描述/说明 |
| coverImage | String | | 赛道封面图路径 |
| sortOrder | Number | ✓ | 排序权重，默认0 |
| isActive | Boolean | ✓ | 是否启用，默认true |
| createdAt | Date | ✓ | 创建时间 |
| updatedAt | Date | ✓ | 更新时间 |

**索引：**
- `{ slug: 1 }` — unique
- `{ sortOrder: 1 }`

### 4.2 column_configs（动态表头配置集合）

每个赛道对应一条表头配置，定义该赛道表格的列和筛选器。

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| _id | ObjectId | ✓ | 自动生成 |
| trackId | ObjectId | ✓ | 关联赛道（ref: tracks），唯一 |
| fields | Array | ✓ | 表格列配置数组 |
| filters | Array | | 筛选器配置数组 |
| updatedAt | Date | ✓ | 更新时间 |

**fields 数组内每项的结构：**

| 属性 | 类型 | 说明 |
|------|------|------|
| key | String | 字段标识，如"carName"、"price"、"horsepower" |
| label | String | 显示名称，如"车型"、"售价"、"马力(Ps)" |
| type | String | 字段类型：text / number / image / link / tag / rating |
| width | Number | 列宽(px)，0为自适应 |
| sortable | Boolean | 是否可排序 |
| filterable | Boolean | 是否参与筛选 |
| required | Boolean | 录入时是否必填 |
| isVisible | Boolean | 是否在前端展示 |
| sortOrder | Number | 列的排列顺序 |
| options | Array | 下拉选项 [{label, value}]，用于 tag/select 类型 |
| unit | String | 单位，如"Ps"、"℃"、"秒" |

**filters 数组内每项的结构：**

| 属性 | 类型 | 说明 |
|------|------|------|
| key | String | 筛选项标识 |
| label | String | 筛选项显示名 |
| type | String | select / range |
| fieldKey | String | 关联的数据字段key |
| options | Array | 选项值 [{label, value}] |

**索引：**
- `{ trackId: 1 }` — unique

### 4.3 lap_records（圈速记录集合）

核心数据表，存储每条圈速记录。

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| _id | ObjectId | ✓ | 自动生成 |
| trackId | ObjectId | ✓ | 关联赛道（ref: tracks） |
| rank | Number | | 自动计算，按圈速排序 |
| carName | String | ✓ | 车型名称 |
| price | Number | | 售价(万元) |
| horsepower | Number | | 马力(Ps) |
| lapTime | String | | 自动生成，由 lapTimeSeconds 换算得出，如"1:15.23" |
| lapTimeSeconds | Number | ✓ | 圈速(秒)，用于排序和换算，如75.23 |
| tire | String | | 轮胎型号 |
| temperature | Number | | 气温(℃) |
| powertrain | String | | 动力总成 |
| topSpeed | Number | | 尾速(km/h) |
| acceleration0100 | Number | | 0-100加速(秒) |
| modLevel | Number | | 改装程度(-1/0/1/2/3) |
| link | String | | 视频/文章链接 |
| driver | String | | 车手（部分赛道使用） |
| carImage | String | | 车型图片路径 |
| carCategory | String | | 轿车/SUV/MPV/跑车 |
| carSubCategory | String | | A00/A0/A/B/C 或 小型/紧凑型/中型... |
| isMod | String | | 原厂/改装 |
| fuelType | String | | 油/电 |
| origin | String | | 国产/合资/进口 |
| isPublished | Boolean | ✓ | 是否已发布，默认true |
| note | String | | 备注 |
| createdBy | ObjectId | | 创建人（ref: users） |
| updatedBy | ObjectId | | 最后修改人（ref: users） |
| createdAt | Date | ✓ | 创建时间 |
| updatedAt | Date | ✓ | 更新时间 |

> **lapTime 换算规则：** 由 lapTimeSeconds 自动生成，公式为 `Math.floor(seconds/60) + ':' + (seconds % 60).toFixed(2)`，如 75.23 → "1:15.23"。创建/编辑记录时无需传入 lapTime，后端根据 lapTimeSeconds 自动计算。

**索引：**
- `{ trackId: 1, lapTimeSeconds: 1 }` — 按赛道+圈速排序
- `{ trackId: 1, carName: 1 }` — 按赛道+车型搜索
- `{ carName: 1 }` — 跨赛道车型查询

### 4.4 users（用户集合）

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| _id | ObjectId | ✓ | 自动生成 |
| username | String | ✓ | 用户名（唯一） |
| password | String | ✓ | 密码（bcrypt 哈希） |
| nickname | String | | 昵称 |
| avatar | String | | 头像路径 |
| isActive | Boolean | ✓ | 是否启用，默认true |
| lastLoginAt | Date | | 最后登录时间 |
| createdAt | Date | ✓ | 创建时间 |
| updatedAt | Date | ✓ | 更新时间 |

**索引：**
- `{ username: 1 }` — unique

### 4.5 operation_logs（操作日志集合）

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| _id | ObjectId | ✓ | 自动生成 |
| userId | ObjectId | ✓ | 操作人（ref: users） |
| action | String | ✓ | 操作类型：create / update / delete / import / export / login |
| targetType | String | ✓ | 操作对象：track / lap_record / column_config / user |
| targetId | ObjectId | | 操作对象ID |
| detail | Object | | 操作详情（变更前后数据快照等） |
| ip | String | | 操作IP地址 |
| createdAt | Date | ✓ | 操作时间 |

**索引：**
- `{ userId: 1, createdAt: -1 }`
- `{ targetType: 1, targetId: 1 }`

### 4.6 ER 关系图

```
┌─────────────┐       1:1        ┌────────────────┐
│   tracks    │◄────────────────►│ column_configs  │
│             │                  │                 │
│ name        │                  │ fields[]        │
│ slug        │                  │ filters[]       │
│ location    │                  └────────────────┘
│ ...         │
└──────┬──────┘
       │ 1:N
       ▼
┌─────────────┐                  ┌────────────────┐
│ lap_records │   N:1 (created)  │     users      │
│             │◄────────────────►│                 │
│ trackId     │                  │ username        │
│ carName     │                  │ password        │
│ lapTime     │                  │ ...             │
│ rank        │                  │ ...             │
│ ...         │                  └────────────────┘
└─────────────┘                         │
                                        │ 1:N
                                        ▼
                               ┌────────────────┐
                               │ operation_logs  │
                               │                 │
                               │ userId          │
                               │ action          │
                               │ targetType      │
                               │ ...             │
                               └────────────────┘
```

---

## 五、API 接口设计

### 5.1 通用规范

**请求格式：** JSON（Content-Type: application/json）

**统一响应格式：**
```json
{
  "code": 200,
  "message": "success",
  "data": { ... }
}
```

**错误响应格式：**
```json
{
  "code": 401,
  "message": "用户名或密码错误",
  "data": null
}
```

**分页参数（GET 请求 Query）：**
| 参数 | 类型 | 说明 |
|------|------|------|
| page | Number | 页码，默认1 |
| pageSize | Number | 每页条数，默认20 |

**分页响应格式：**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [...],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 156,
      "totalPages": 8
    }
  }
}
```

**认证方式：** Bearer Token（在请求头中携带 `Authorization: Bearer <token>`）

### 5.2 认证模块 /api/auth

| 方法 | 路径 | 认证 | 说明 |
|------|------|:----:|------|
| POST | /api/auth/login | ✗ | 用户登录 |
| POST | /api/auth/logout | ✓ | 退出登录 |
| GET  | /api/auth/profile | ✓ | 获取当前用户信息 |
| PUT  | /api/auth/password | ✓ | 修改密码 |

**POST /api/auth/login**

请求体：
```json
{
  "username": "admin",
  "password": "123456"
}
```

响应：
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOi...",
    "user": {
      "_id": "xxx",
      "username": "admin",
      "nickname": "管理员",
      "avatar": null
    }
  }
}
```

**PUT /api/auth/password**

请求体：
```json
{
  "oldPassword": "123456",
  "newPassword": "654321"
}
```

### 5.3 赛道模块 /api/tracks

| 方法 | 路径 | 认证 | 说明 |
|------|------|:----:|------|
| GET    | /api/tracks | ✗ | 获取赛道列表（公开，支持分页/搜索） |
| GET    | /api/tracks/:id | ✗ | 获取赛道详情 |
| GET    | /api/tracks/slug/:slug | ✗ | 按slug获取赛道 |
| POST   | /api/tracks | ✓ | 创建赛道 |
| PUT    | /api/tracks/:id | ✓ | 更新赛道 |
| DELETE | /api/tracks/:id | ✓ | 删除赛道 |
| PUT    | /api/tracks/:id/sort | ✓ | 更新排序 |

**POST /api/tracks**

请求体：
```json
{
  "name": "锐思赛道",
  "slug": "ruisi",
  "location": "北京锐思赛车场",
  "length": 2060,
  "description": "北京锐思赛车场...",
  "coverImage": "/uploads/track-ruisi.jpg",
  "sortOrder": 1,
  "isActive": true
}
```

**GET /api/tracks Query 参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| page | Number | 页码 |
| pageSize | Number | 每页条数 |
| keyword | String | 搜索关键词（匹配name/location） |
| isActive | Boolean | 筛选启用状态 |

### 5.4 表头配置模块 /api/columns

| 方法 | 路径 | 认证 | 说明 |
|------|------|:----:|------|
| GET | /api/columns/track/:trackId | ✗ | 获取某赛道的表头配置 |
| PUT | /api/columns/track/:trackId | ✓ | 更新表头配置 |
| POST | /api/columns/track/:trackId/reset | ✓ | 重置为默认表头 |

**PUT /api/columns/track/:trackId**

请求体：
```json
{
  "fields": [
    {
      "key": "rank",
      "label": "排名",
      "type": "number",
      "width": 80,
      "sortable": true,
      "filterable": false,
      "required": true,
      "isVisible": true,
      "sortOrder": 1,
      "options": [],
      "unit": ""
    },
    {
      "key": "carName",
      "label": "车型",
      "type": "text",
      "width": 200,
      "sortable": false,
      "filterable": true,
      "required": true,
      "isVisible": true,
      "sortOrder": 2,
      "options": [],
      "unit": ""
    }
  ],
  "filters": [
    {
      "key": "carCategory",
      "label": "级别",
      "type": "select",
      "fieldKey": "carCategory",
      "options": [
        { "label": "轿车", "value": "轿车" },
        { "label": "SUV", "value": "SUV" },
        { "label": "MPV", "value": "MPV" },
        { "label": "跑车", "value": "跑车" }
      ]
    }
  ]
}
```

### 5.5 圈速记录模块 /api/records

| 方法 | 路径 | 认证 | 说明 |
|------|------|:----:|------|
| GET    | /api/records | ✗ | 获取记录列表（分页/筛选/排序） |
| GET    | /api/records/:id | ✗ | 获取单条记录 |
| POST   | /api/records | ✓ | 创建记录 |
| PUT    | /api/records/:id | ✓ | 更新记录 |
| DELETE | /api/records/:id | ✓ | 删除记录 |
| POST   | /api/records/batch | ✓ | 批量创建 |
| PUT    | /api/records/batch | ✓ | 批量更新 |
| DELETE | /api/records/batch | ✓ | 批量删除 |
| POST   | /api/records/import | ✓ | JSON导入 |
| GET    | /api/records/export/:trackId | ✓ | 导出为JSON |

**GET /api/records Query 参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| trackId | String | 赛道ID（必填） |
| page | Number | 页码 |
| pageSize | Number | 每页条数 |
| keyword | String | 搜索关键词（匹配carName） |
| sortBy | String | 排序字段，默认"lapTimeSeconds" |
| sortOrder | String | asc / desc，默认"asc" |
| carCategory | String | 筛选车型分类 |
| carSubCategory | String | 筛选车型子分类 |
| isMod | String | 筛选原厂/改装 |
| fuelType | String | 筛选油/电 |
| origin | String | 筛选产地 |
| minLapTime | Number | 圈速下限(秒) |
| maxLapTime | Number | 圈速上限(秒) |
| isPublished | Boolean | 筛选发布状态（后台用） |

**POST /api/records**

请求体：
```json
{
  "trackId": "赛道ID",
  "carName": "保时捷911 Carrera S",
  "price": 149.8,
  "horsepower": 450,
  "lapTimeSeconds": 68.52,
  "tire": "米其林 Pilot Sport Cup 2",
  "temperature": 18,
  "powertrain": "3.0T H6 + 8PDK",
  "topSpeed": 163,
  "acceleration0100": 3.5,
  "modLevel": 0,
  "link": "https://...",
  "carCategory": "跑车",
  "isMod": "原厂",
  "fuelType": "油",
  "origin": "进口",
  "isPublished": true
}
```

**POST /api/records/import**

请求体（multipart/form-data）：
| 参数 | 类型 | 说明 |
|------|------|------|
| file | File | JSON 文件 |
| trackId | String | 目标赛道ID |

### 5.6 数据统计模块 /api/stats

| 方法 | 路径 | 认证 | 说明 |
|------|------|:----:|------|
| GET | /api/stats/overview | ✓ | 总览数据（赛道数/车型数/记录数等） |
| GET | /api/stats/ranking/:trackId | ✗ | 某赛道圈速排名（支持 Top N） |
| GET | /api/stats/compare | ✗ | 多赛道/多车型对比数据 |
| GET | /api/stats/distribution | ✓ | 圈速分布/马力分布等聚合统计 |

**GET /api/stats/compare Query 参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| ids | String | 逗号分隔的记录ID列表 |

**GET /api/stats/overview**

响应：
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "trackCount": 3,
    "recordCount": 256,
    "carCount": 180,
    "latestRecord": { "carName": "...", "trackName": "...", "createdAt": "..." },
    "recentImports": 2
  }
}
```

**GET /api/stats/ranking/:trackId Query 参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| top | Number | 返回前N名，默认10 |
| category | String | 按分类筛选 |

### 5.7 用户管理模块 /api/users

| 方法 | 路径 | 认证 | 说明 |
|------|------|:----:|------|
| GET    | /api/users | ✓ | 用户列表 |
| POST   | /api/users | ✓ | 创建用户 |
| PUT    | /api/users/:id | ✓ | 更新用户 |
| DELETE | /api/users/:id | ✓ | 删除用户 |

### 5.8 文件上传模块 /api/upload

| 方法 | 路径 | 认证 | 说明 |
|------|------|:----:|------|
| POST   | /api/upload/image | ✓ | 上传单张图片（返回URL） |
| POST   | /api/upload/batch | ✓ | 批量上传（最多10张） |
| GET    | /api/upload/list | ✓ | 已上传图片列表（分页） |
| DELETE | /api/upload/:filename | ✓ | 删除图片 |

**POST /api/upload/image**

请求（multipart/form-data）：
| 参数 | 类型 | 说明 |
|------|------|------|
| file | File | 图片文件（jpg/png/webp，最大5MB） |
| category | String | 分类：track / car / avatar |

响应：
```json
{
  "code": 200,
  "message": "上传成功",
  "data": {
    "filename": "1717845600-abc.jpg",
    "url": "/uploads/1717845600-abc.jpg",
    "size": 102400,
    "category": "car"
  }
}
```

---

## 六、前端页面设计

### 6.1 用户端页面（公开访问，无需登录）

#### 首页 `/`（赛道详情，Tab 切换模式）

- **核心页面**，首页即赛道详情页，采用 Element Plus `el-tabs` 组件切换不同赛道（Tab 切换不改变 URL，纯组件内状态切换）
- Tab 栏：展示所有已启用赛道的 Tab 标签，点击切换赛道数据源
- 赛道基本信息：名称、地点、长度
- 筛选栏：根据 column_configs.filters 动态渲染筛选器（下拉框、搜索框）
- 数据表格：根据 column_configs.fields 动态渲染表格列
  - 支持点击表头排序
  - 支持分页
  - 支持"固定行"功能：每行左侧有固定图标按钮（📌），点击后该行置顶显示（高亮背景区分），可同时固定多行用于对比，再次点击取消固定
  - 特殊字段渲染：排名徽章、圈速格式化、链接跳转、图片缩略图
- 顶部导航"说明"按钮：点击弹出 Dialog 弹窗展示圈速榜说明书（改装程度、气温、轮胎磨损、尾速、动态起步等说明），非独立页面
- **移动端响应式适配**：表格在移动端支持横向滚动或卡片化展示

#### 车型详情页 `/car/:recordId`

- 展示单车型在所有赛道的圈速记录
- 跨赛道圈速对比视图

### 6.2 管理端页面（需登录）

#### 登录页 `/admin/login`

- 用户名 + 密码登录表单
- JWT 认证（有效期 7 天，无 refresh token）

#### 仪表盘 `/admin`

- 数据概览卡片（赛道数、车型数、记录数、今日新增）
- 最近操作记录
- 快捷操作入口

#### 赛道管理 `/admin/tracks`

- 赛道列表（表格形式），支持搜索
- 创建/编辑赛道弹窗
- 启用/禁用、排序调整、删除操作
- 每条赛道可跳转至「表头配置」页

#### 表头配置 `/admin/tracks/:id/columns`

- 可视化编辑该赛道的表格列配置
- 支持：新增列、删除列、拖拽排序、编辑列属性（名称/类型/宽度/是否可排序/是否必填等）
- 筛选器配置区
- 实时预览效果
- 重置为默认配置

#### 圈速记录管理 `/admin/records`

- 记录列表（表格形式），支持按赛道/关键词/分类筛选
- 创建/编辑记录弹窗（动态表单，根据当前赛道的表头配置生成字段）
- 批量操作：批量删除
- 发布/取消发布

#### 数据导入 `/admin/records/import`

- 选择目标赛道
- 上传 JSON 文件
- 数据预览表格（后端固定字段映射，无需手动映射）
- 确认导入

#### 图片管理 `/admin/images`

- 画廊视图展示已上传图片
- 支持拖拽上传、批量上传
- 按分类筛选（赛道/车型/头像）
- 删除图片

#### 用户管理 `/admin/users`

- 用户列表
- 创建/编辑/删除账号
- 启用/禁用

#### 数据统计 `/admin/stats`

- 总览数据
- 圈速排名图表
- 数据分布图（圈速分布、马力分布、价格分布等）
- 车型对比图表

#### 操作日志 `/admin/logs`

- 操作日志列表（时间、操作人、操作类型、操作对象、详情）
- 支持按时间/操作人/类型筛选

#### 个人设置 `/admin/profile`

- 修改昵称、头像
- 修改密码

### 6.3 管理端布局结构

```
┌─────────────────────────────────────────────────┐
│  顶部导航栏: Logo + 面包屑 + 用户头像/退出         │
├──────────┬──────────────────────────────────────┤
│          │                                      │
│  侧边栏   │           内容区域                     │
│          │                                      │
│  仪表盘   │   ┌─────────────────────────────┐    │
│  赛道管理 │   │                             │    │
│  记录管理 │   │     根据路由渲染的页面组件      │    │
│  数据导入 │   │                             │    │
│  图片管理 │   │                             │    │
│  数据统计 │   │                             │    │
│  用户管理 │   │                             │    │
│  操作日志 │   └─────────────────────────────┘    │
│          │                                      │
├──────────┴──────────────────────────────────────┤
│  底部: 版权信息 + 版本号                           │
└─────────────────────────────────────────────────┘
```

### 6.4 路由守卫

- 未登录访问 `/admin` 路由 → 跳转登录页
- Token 过期 → 清除本地 Token 并跳转登录页
- 登录成功后跳转至之前访问的页面

---

## 七、团队角色配置

### 7.1 完整版（5-6人）

| # | 角色 | 人数 | 核心职责 |
|---|------|:----:|---------|
| 1 | 产品经理 | 1 | 需求文档、功能优先级、验收标准 |
| 2 | UI/UX 设计师 | 1 | 页面布局、交互原型、设计规范 |
| 3 | 前端开发工程师(用户端) | 1 | 用户端展示页（赛道详情、圈速表格、筛选、统计图表） |
| 4 | 前端开发工程师(管理端) | 1 | 管理后台页面（CRUD、表头配置、数据导入） |
| 5 | 后端开发工程师 | 1 | API开发、数据库设计、鉴权、文件上传、统计 |
| 6 | 测试/运维（可兼任） | 1 | 接口测试、功能验收、VPS部署 |

### 7.2 精简版（2-3人，推荐）

| 人员 | 职责 |
|------|------|
| 全栈主力 | 前后端核心开发，Express + Vue3 全栈实现 |
| 前端辅助 | 配合开发管理端页面，处理 UI 细节 |
| PM/设计 | 兼职做需求、原型、测试、部署 |

---

## 八、分阶段实施计划

### Phase 1：项目初始化与基础架构（第1周）

| 任务 | 内容 | 产出 |
|------|------|------|
| 项目初始化 | 创建 Monorepo 结构，配置 package.json 脚本 | 可运行的空项目骨架 |
| 后端框架搭建 | Express 服务、路由注册、中间件链（CORS、日志、错误处理） | 可响应请求的 API 服务 |
| 数据库连接 | MongoDB 连接配置、5个 Mongoose 模型定义、索引创建 | 数据模型就绪 |
| 认证系统 | JWT 签发/验证中间件、用户 CRUD API、登录接口 | 可登录获取 Token |
| 前端初始化 | Vue3 + Vite 项目、路由配置、Pinia、Axios 封装 | 可运行的前端骨架 |
| 管理端布局 | 侧边栏 + 顶栏 + 内容区布局组件 | 管理端框架 |
| 登录页面 | 管理端登录页、Token 存储、路由守卫 | 可登录进入管理后台 |

**里程碑：能登录后台看到管理页面**

### Phase 2：核心 CRUD 功能（第2周）

| 任务 | 内容 | 产出 |
|------|------|------|
| 赛道管理 | 赛道 CRUD API + 管理端赛道列表页 + 创建/编辑弹窗 | 赛道可增删改查 |
| 记录管理 | 圈速记录 CRUD API + 管理端表格页（分页/搜索/筛选） | 记录可增删改查 |
| 记录表单 | 创建/编辑记录弹窗（动态字段） | 表单可录入数据 |
| 批量操作 | 批量删除 | 批量功能可用 |
| 图片上传 | multer 配置 + 上传 API + 管理端图片管理页 | 图片可上传/管理 |

**里程碑：能在后台手动录入赛道和圈速数据**

### Phase 3：动态表头与前端展示（第3周）

| 任务 | 内容 | 产出 |
|------|------|------|
| 表头配置 API | 获取/更新/重置 column_configs | 表头数据可配置 |
| 表头配置页面 | 管理端可视化编辑器（字段增删、拖拽排序、属性编辑） | 可视化配置表头 |
| 用户端首页 | 首页赛道详情（el-tabs 切换 + 说明 Dialog + 行固定） | 首页展示可用 |
| 用户端赛道详情 | 动态表格渲染 + 筛选器 + 搜索 + 排序 + 分页 + 行固定 + 移动端适配 | 核心展示页可用 |
| 用户端车型详情 | 跨赛道圈速对比 | 车型详情页可用 |

**里程碑：前端展示页面完全可用，表头可动态配置**

### Phase 4：数据导入与统计（第4周）

| 任务 | 内容 | 产出 |
|------|------|------|
| JSON 导入 | 解析1.0版 JSON + 固定字段映射 + 预览 + 确认导入 | 1.0 数据可迁移 |
| JSON 导出 | 按赛道导出为 JSON | 数据可导出 |
| 统计 API | 总览/排名/对比/分布等聚合查询 | 统计数据接口 |
| 统计仪表盘 | 管理端图表 Dashboard | 数据可视化 |
| 操作日志 | 自动记录操作日志 + 管理端查看页 | 操作可追溯 |

**里程碑：1.0 数据完整迁移到 2.0，统计功能可用**

### Phase 5：测试、优化与部署（第5周）

| 任务 | 内容 | 产出 |
|------|------|------|
| 功能测试 | 全流程回归测试 + Bug 修复 | 功能稳定 |
| 性能优化 | 前端懒加载/虚拟滚动、后端索引/缓存 | 性能达标 |
| UI 打磨 | 响应式适配、动画过渡、交互细节 | 体验优化 |
| VPS 部署 | Nginx 配置 + PM2 + MongoDB 安装 + 域名 + SSL | 线上可用 |
| 上线验收 | 端到端功能测试 + 数据验证 | 项目交付 |

**里程碑：项目上线**

---

## 九、部署架构

### 9.1 服务器要求

| 项目 | 最低配置 | 推荐配置 |
|------|---------|---------|
| CPU | 1核 | 2核 |
| 内存 | 1GB | 2GB |
| 硬盘 | 20GB | 40GB SSD |
| 系统 | Ubuntu 20.04 | Ubuntu 22.04 |
| 带宽 | 1Mbps | 3Mbps |

### 9.2 软件环境

| 软件 | 版本 | 用途 |
|------|------|------|
| Node.js | 18.x LTS | 后端运行环境 |
| MongoDB | 7.x | 数据库 |
| Nginx | 1.24+ | 反向代理 + 静态资源服务 |
| PM2 | 5.x | Node 进程管理 |

### 9.3 Nginx 配置示例

```nginx
server {
    listen 80;
    server_name kbracer.com;

    # 前端静态资源
    location / {
        root /var/www/kbracer-2.0/client/dist;
        index index.html;
        try_files $uri $uri/ /index.html;  # SPA 路由支持
    }

    # API 反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # 上传文件静态服务
    location /uploads/ {
        alias /var/www/kbracer-2.0/server/uploads/;
    }
}
```

### 9.4 PM2 启动

```bash
pm2 start server/app.js --name kbracer-api --env production
pm2 save
pm2 startup
```

### 9.5 环境变量清单

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| MONGODB_URI | MongoDB 连接字符串 | mongodb://localhost:27017/kbracer |
| JWT_SECRET | JWT 签名密钥 | your-secret-key |
| JWT_EXPIRES_IN | JWT 有效期 | 7d |
| PORT | 服务监听端口 | 3000 |
| UPLOAD_DIR | 上传文件存储目录 | ./uploads |
| UPLOAD_MAX_SIZE | 上传文件最大字节数 | 5242880 |

### 9.6 错误码规范

| 错误码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 400 | 参数错误（请求体校验失败、缺参等） |
| 401 | 未认证（未登录或 Token 过期） |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 十、验证方式

| 验证类型 | 方法 | 覆盖范围 |
|---------|------|---------|
| 后端接口测试 | Postman / Thunder Client 逐个测试 API | 所有 API 接口 |
| 前端功能测试 | 浏览器手动测试各页面交互 | 所有前端页面 |
| 数据迁移测试 | 导入1.0版 JSON 数据，对比数据完整性 | 数据导入功能 |
| 认证测试 | 验证未登录访问拦截、Token 过期处理、登录/退出流程 | 认证与路由守卫 |
| 性能测试 | 大数据量下的表格加载速度、API 响应时间 | 性能瓶颈 |
| 部署测试 | VPS 上完整部署后端到端功能测试 | 部署配置 |
