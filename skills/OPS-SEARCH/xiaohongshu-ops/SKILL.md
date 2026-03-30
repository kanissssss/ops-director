---
name: xiaohongshu-ops
description: 小红书运营数据采集 Skill，自动抓取账号数据、笔记分析、评论采集、粉丝数据分析。使用当用户需要分析小红书账号、采集评论内容、获取粉丝数据时。
---

# 小红书运营 Skill v1.0

## 快速开始

```javascript
// Node.js 环境
const xhsOps = require('./skills/OPS-SEARCH/xiaohongshu-ops');

// 运行工作流
const result = await xhsOps.runWorkflow('accountOverview');
console.log(xhsOps.runAndFormat('accountOverview'));

// 运行单个动作
const notes = await xhsOps.run('noteList', { limit: 10 });

// 列出所有可用动作
console.log(xhsOps.listActions());

// 列出所有工作流
console.log(xhsOps.listWorkflows());
```

## 项目结构

```
xiaohongshu-ops/
├── index.js           # Skill 入口
├── extractor.js       # 提取器（用于浏览器 evaluate）
├── workflows.js       # 预定义工作流
├── templates.js       # 输出模板
├── actions/
│   ├── index.js       # Actions 导出
│   ├── base.js        # Action 基类
│   ├── checkLogin.js  # 登录检测
│   ├── accountOverview.js  # 账号概览
│   ├── noteList.js    # 笔记列表
│   ├── noteDetail.js  # 笔记详情
│   ├── fanAnalysis.js # 粉丝分析
│   ├── dataOverview.js # 数据看板
│   └── commentAnalysis.js # 评论分析
└── SKILL.md           # 本文档
```

## 可用动作

| 动作 | 功能 | 页面 |
|------|------|------|
| `checkLogin` | 登录状态检测 | 任意 |
| `accountOverview` | 账号基础数据 | creator.xiaohongshu.com/new/home |
| `noteList` | 笔记列表 | creator.xiaohongshu.com/new/note-manager |
| `noteDetail` | 单条笔记详情 | 需要笔记 ID |
| `fanAnalysis` | 粉丝画像分析 | 创作者后台-粉丝 |
| `dataOverview` | 数据看板 | creator.xiaohongshu.com/new/data-overview |
| `commentAnalysis` | 评论采集分析 | 笔记详情页 |

## 可用工作流

### 1. accountOverview - 账号概览
采集账号基础信息 + 今日数据 + 最新笔记列表。

```javascript
const result = await xhsOps.runWorkflow('accountOverview');
// 输出：账号昵称、粉丝、笔记数、获赞、最新笔记 TOP5
```

### 2. noteAnalysis - 笔记分析
完整笔记分析：列表采集 → 数据看板 → TOP 笔记识别。

```javascript
const result = await xhsOps.runWorkflow('noteAnalysis', { noteLimit: 20 });
// 输出：TOP 笔记排行、综合得分、数据概览
```

### 3. fanAnalysis - 粉丝分析
粉丝画像 + 增长数据 + 活跃时间分析。

```javascript
const result = await xhsOps.runWorkflow('fanAnalysis');
// 输出：性别分布、年龄分布、地区分布、活跃时间
```

### 4. contentReport - 内容分析报告
生成完整的内容分析报告。

```javascript
const result = await xhsOps.runWorkflow('contentReport');
// 输出：基础信息、统计数据、TOP 笔记、周期数据
```

## 提取器使用

在 OpenClaw 浏览器环境中，可以直接调用提取器：

```javascript
// 获取笔记列表
openclaw browser evaluate --fn "() => JSON.stringify(xhsExtractor.noteList(10))"

// 获取账号数据
openclaw browser evaluate --fn "() => JSON.stringify(xhsExtractor.accountData())"

// 检查登录状态
openclaw browser evaluate --fn "() => JSON.stringify(xhsExtractor.isLoggedIn())"

// 验证页面类型
openclaw browser evaluate --fn "() => JSON.stringify(xhsExtractor.validatePage('noteManager'))"
```

## 提取器方法

| 方法 | 参数 | 返回 |
|------|------|------|
| `noteList(limit)` | 限制数量，默认 10 | `{ status, method, count, results }` |
| `accountData()` | 无 | `{ status, data: { fans, follows, likes, notes, xhsId, nickname } }` |
| `isLoggedIn()` | 无 | `{ isLoggedIn, isLoginPage, currentUrl }` |
| `detectPageType()` | 无 | 页面类型字符串 |
| `validatePage(type)` | 期望的页面类型 | `{ valid, current, expected }` |

## 输出模板

```javascript
const Templates = require('./templates');

// 账号概览
console.log(Templates.accountOverview(accountData));

// 笔记列表
console.log(Templates.noteList(notes, { limit: 10 }));

// 数据报告
console.log(Templates.dataReport(reportData));

// TOP 笔记
console.log(Templates.topNotes(topNotes, 'views'));

// 粉丝画像
console.log(Templates.fanProfile(fanData));
```

## 平台关键特征

⚠️ **数字在标签前面**：如 "3.8万" → "粉丝数"，使用 `findAfter` 模式

⚠️ **数值和单位可能分离**：如 "30.4" + "万" 是两个独立节点，需拼接

⚠️ **必须用叶子节点提取**：避免父节点 textContent 造成文本重复

## Pipeline 集成

Pipeline 引擎可以通过以下方式调用 xiaohongshu-ops：

```javascript
const pipeline = new SkillPipeline({
  name: 'xhs-analysis',
  steps: [
    {
      name: 'check-login',
      action: 'xiaohongshu-ops.checkLogin',
      output: 'loginStatus'
    },
    {
      name: 'get-account',
      action: 'xiaohongshu-ops.accountOverview',
      output: 'accountData',
      when: '{{loginStatus.isLoggedIn}}'
    },
    {
      name: 'get-notes',
      action: 'xiaohongshu-ops.noteList',
      output: 'notes',
      inputMapping: [{ from: 'accountData.userId', to: 'userId' }]
    }
  ]
});

const result = await pipeline.run({});
```

## 错误处理

动作返回的错误格式：

```javascript
{
  status: 'error',
  action: 'noteList',
  timestamp: 1234567890,
  error: {
    message: '无法获取笔记列表',
    code: 'NOTE_LIST_FAILED'
  }
}
```

需要登录时返回：

```javascript
{
  status: 'partial',
  action: 'checkLogin',
  requiresLogin: true,
  loginUrl: 'https://creator.xiaohongshu.com',
  warning: '需要登录'
}
```

## 下一步

- 查看 [reference.md](reference.md) 了解页面结构细节
- 查看 [actions/](actions/) 目录了解各动作实现
- 查看 [workflows.js](workflows.js) 了解工作流定义
