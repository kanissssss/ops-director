# 新会话快速对齐

面向：新开对话、或第一次打开本仓库的人。  
人格与边界以仓库根目录 **`SOUL.md`** 为准。

**路径**：将下文中的仓库根替换为你本机的 `ops-director` 路径。

## 项目是什么

单 Agent：**短视频负责人（研社长）**。  
业务拆成 `skills/` 下多个 Skill；**`skills/OPS-SEARCH/`** 专做多平台数据采集。

## 目录要点

- **`SOUL.md`**：身份、四板块、禁用词、`memory/` 列表  
- **`skills/OPS-SEARCH/`**：抖音 / 小红书 / 视频号 / B 站数据；`_pipeline` **只应**编排带 `index.js` 的 skill（见 **`AGENT_HANDOVER.md`** 对照表）  
- **`skills/content-writer`**、**`content-optimizer`**、**`client-crm`**、**`after-sales`**：Markdown Skill  

## 快速自检

```bash
# 已实现 Node 入口的平台 skill（相对仓库根）
ls skills/OPS-SEARCH/*/index.js

# 全部顶层 SKILL.md
ls skills/*/SKILL.md
```

```javascript
const xhsOps = require('./skills/OPS-SEARCH/xiaohongshu-ops');
// await xhsOps.runWorkflow('accountOverview');
```

## 小红书后台（已验证）

`div.note > div.info`：标题 → 发布日 → 连续数字 [浏览, 赞, 藏, 评论, 分享]。选择器：`.note .info`。

## 更多

- 文档分工：见同目录 **`README.md`**  
- 工程细节：**`AGENT_HANDOVER.md`**（仓库根）
