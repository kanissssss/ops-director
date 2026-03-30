---
name: douyin-ops
description: 抖音运营数据采集 Skill，自动抓取账号数据、视频分析、竞品研究和热点追踪。使用当用户需要分析抖音账号、追踪热点话题、采集评论内容、获取竞品数据时。
---

# 抖音运营框架

## 平台关键特征

⚠️ **"播放量"出现3次**：需用 `[role="tabpanel"]` 隔离数据中心数据
⚠️ **MCN机构和抖音号是合并文本**：如"抖音号：dylgrvr9whoy"，需用字符串解析
⚠️ **关注/粉丝/获赞无独立标签**：三个数字连续排列，顺序固定

---

## 统一提取器（推荐）

### 使用方式

```javascript
// 创作者账号数据提取
evaluate_script(() => dyExtractor.creatorAccount())

// 视频列表提取
evaluate_script(() => dyExtractor.videoList())

// 数据中心提取（已隔离播放量）
evaluate_script(() => dyExtractor.dataCenter())

// 搜索结果提取
evaluate_script(() => dyExtractor.searchResults())

// 登录状态检测
evaluate_script(() => dyExtractor.isLoggedIn())
```

### 返回格式示例

```javascript
// creatorAccount()
{
  status: 'success',
  data: {
    douyinId: 'dylgrvr9whoy',
    mcn: 'xxx',
    following: 1234,
    fans: 56789,
    likes: 1234567
  }
}

// dataCenter() - 重要：自动隔离 [role="tabpanel"]
{
  status: 'success',
  panel: '[role="tabpanel"]',
  data: {
    play: 123456,
    like: 7890,
    comment: 1234,
    share: 567
  }
}

// videoList()
{
  status: 'success',
  count: 10,
  videos: [
    { title: '...', play: 1234, like: 567, comment: 89 }
  ]
}
```

### 特殊处理

```javascript
// "播放量"出现3次，必须隔离
const panel = document.querySelector('[role="tabpanel"]');
const text = panel.innerText; // 只在隔离区域内提取

// MCN和抖音号合并文本解析
const douyinId = text.match(/抖音号[：:]\s*(\w+)/)?.[1];

// 三个数字连续排列，根据大小判断
const nums = extractNumbers(10);
const following = nums.find(n => n < 10000);  // 关注数较小
const fans = nums.find(n => n >= 100 && n < 10000000);  // 粉丝数中等
const likes = nums.filter(n => n >= 10000).sort((a,b)=>b-a)[0];  // 获赞数最大
```

---

## 功能矩阵

| 功能模块 | 场景 | 优先级 |
|---------|------|--------|
| 账号数据 | 首页概览、基础信息 | P0 |
| 视频管理 | 视频列表、单条视频详情 | P0 |
| 互动管理 | 评论采集、粉丝互动 | P0 |
| 数据中心 | 播放数据、粉丝画像 | P1 |
| 竞品分析 | 竞品账号、热门内容 | P2 |

## 核心原则

**1. 优先使用 evaluate_script 直接提取数据**
**2. 通过文本匹配定位，而非固定索引**
**3. 限制采集数量，避免 token 浪费**
**4. 结构化输出，便于分析**
**5. 优雅处理登录中断**

## 快速导航

| 诉求 | URL | 等待文案 |
|------|-----|----------|
| 抖音创作者 | `https://creator.douyin.com` | 视页面而定 |
| 抖音搜索竞品 | `https://www.douyin.com/search/{关键词}` | `视频` |
| 抖音数据中心 | `https://creator.douyin.com/data` | `数据概览` |

详见 [reference.md](reference.md)

## 输出格式

### 账号概览
```
账号：[名称] | 粉丝：[数] | 获赞：[数]
昨日：播放[数] | 点赞[数] | 评论[数]
```

### 视频列表
```
近期视频 TOP[N]：
1. [标题...] | 播放[数] 赞[数] 评[数]
```

### 评论采集
```
评论样本（[总数]条）
- [用户]: [内容]
```

## 登录状态检测

```javascript
// 推荐：使用提取器
evaluate_script(() => dyExtractor.isLoggedIn())

// 返回：{ isLoggedIn: true/false, isLoginPage: true/false, url: '...' }
```

### 登录失效处理流程

```
检测到登录失效
    ↓
1. take_screenshot() - 截图给用户
    ↓
2. 提示："登录状态已失效，请扫码重新登录"
    ↓
3. 等待用户回复"已登录"
    ↓
4. 继续操作
```

## 常用操作

| 操作 | 命令 |
|------|------|
| 等待加载 | `wait_for("文本")` |
| 滚动加载 | `evaluate_script(() => window.scrollTo(0, document.body.scrollHeight))` |
| 点击按钮 | `click("text=按钮文字")` |
| 获取标题 | `evaluate_script(() => document.title)` |
| 检测登录 | `evaluate_script(() => dyExtractor.isLoggedIn())` |
