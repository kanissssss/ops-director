# Skill：OPS-SEARCH（多平台数据采集）

**只做一件事**：在抖音、小红书、视频号、B 站等页面**采集结构化数据**（后台或公开检索），供复盘、对标与报告使用。  
文案、客户、售后等见 **`skills/content-writer`** 等目录；人格与边界见根目录 **`SOUL.md`**。

## 何时启用

- 要拉取**账号 / 作品 / 笔记 / 搜索 / 公开主页**等可采集数据时。

## 路由（先平台，再 ops / search）

| 场景 | 子目录 |
|------|--------|
| 抖音创作者后台 | `douyin-ops` |
| 抖音公开搜索 | `douyin-search`（策略见内 `SKILL.md`） |
| 小红书后台 | `xiaohongshu-ops` |
| 小红书搜索/主页/笔记 | `xiaohongshu-search` |
| 视频号 | `weishi-ops` |
| B 站 | `bili-ops` / `bili-search` |

**共享实现**：`_extractors`、`_patterns`、`_pipeline`、`_utils`（勿复制到各平台目录）。

## 输出

- 遵守各子目录约定；多平台对比时**分平台**写清数据来源与时间。  
- 不编造未采到的字段；登录失败按 **`AGENTS.md`** 处理。

## 约束

- `*-ops` 需登录与合规使用；条数与性能见 **`TOOLS.md`**。
