---
name: xiaohongshu-search
description: 小红书搜索与竞品分析 Skill，搜索用户/关键词，获取竞品账号数据、笔记列表、笔记详情、评论采集。用于竞品分析、热点追踪、内容调研。
---

# 小红书搜索与竞品分析框架

## 平台关键特征

⚠️ **搜索需要登录**：小红书搜索结果页需要登录才能查看（与抖音相反！）
⚠️ **用户主页 URL 格式**：`https://www.xiaohongshu.com/user/profile/{userId}`
⚠️ **笔记详情 URL 格式**：`https://www.xiaohongshu.com/discovery/item/{noteId}`
⚠️ **数字在标签前面**：提取时用 `findBefore` 模式（与其他平台相反）
⚠️ **登录检测**：每次操作前都需要检测登录状态

---

## 统一提取器（推荐）

### 使用方式

```javascript
// 搜索结果提取
evaluate_script(() => xhsExtractor.searchResults())

// 用户主页提取
evaluate_script(() => xhsExtractor.userProfile())

// 笔记详情提取
evaluate_script(() => xhsExtractor.noteDetail())

// 登录状态检测
evaluate_script(() => xhsExtractor.isLoggedIn())

// DOM 验证（提取前检查）
evaluate_script(() => xhsExtractor.validateDOM('a[href*="/search_result/"]'))
```

### 返回格式示例

```javascript
// searchResults()
{
  status: 'success',
  method: 'dom',
  count: 10,
  results: [
    { noteId: 'abc123', title: '...', author: '用户名', likes: 1234, collects: 567 }
  ]
}

// userProfile()
{
  status: 'success',
  data: {
    userId: 'abc123',
    nickname: '用户名',
    xhsId: '123456',
    fans: 1175,
    likes: 11000,
    notes: [{ noteId: '...', title: '...' }]
  }
}

// noteDetail()
{
  status: 'success',
  data: {
    noteId: 'abc123',
    title: '标题',
    author: '作者',
    likes: '1890',
    collects: '500',
    tags: ['#标签1', '#标签2']
  }
}
```

### 降级机制

当 DOM 提取失败时，提取器会自动降级到 `leaves` 模式：

```javascript
{
  status: 'partial',
  method: 'leaves',
  count: 5,
  titles: ['标题1', '标题2'],
  raw: ['叶子节点原始文本']
}
```

---

## 功能矩阵

| 功能模块 | 场景 | 优先级 |
|---------|------|--------|
| 关键词搜索 | 按关键词搜索笔记/用户 | P0 |
| 用户搜索 | 搜索特定账号 | P0 |
| 用户主页 | 账号基础数据 + 笔记列表 | P0 |
| 笔记详情 | 浏览/点赞/收藏/评论数据 | P0 |
| 评论采集 | 热评/最新评论样本 | P1 |
| 竞品对比 | 多账号数据对比 | P1 |

## 核心原则

**1. 搜索优先**：先用关键词/用户搜索获取内容列表
**2. 限制数量**：单次采集最多 20 条，避免性能问题
**3. 登录检测**：进入需要登录的页面时检测状态
**4. findBefore**：小红书数字在标签前面，必须向前查找

## 搜索入口

| 类型 | URL 格式 |
|------|----------|
| 关键词搜索 | `https://www.xiaohongshu.com/search_result?keyword={关键词}&type=51` |
| 用户搜索 | `https://www.xiaohongshu.com/search_result?keyword={用户名}&type=51` |
| 用户主页 | `https://www.xiaohongshu.com/user/profile/{userId}` |
| 笔记详情 | `https://www.xiaohongshu.com/discovery/item/{noteId}` |

**简化搜索入口**：也可以直接在首页搜索框输入关键词。

## 操作流程

### 搜索用户/关键词（提取器版）
```
1. navigate_page(patterns.urls.xhs.search('关键词'))
2. wait_for("搜索结果")
3. evaluate_script(() => xhsExtractor.searchResults())
4. 检查 status：success → 完成，partial → 使用 raw 调试
```

### 进入用户主页（提取器版）
```
1. navigate_page("https://www.xiaohongshu.com/user/profile/{userId}")
2. wait_for("关注")
3. evaluate_script(() => xhsExtractor.userProfile())
4. 检查 data.fans 验证数据完整性
```

### 笔记详情分析（提取器版）
```
1. navigate_page("https://www.xiaohongshu.com/discovery/item/{noteId}")
2. wait_for("赞")
3. evaluate_script(() => xhsExtractor.noteDetail())
4. 检查 status === 'success'
```

## 输出格式

### 竞品账号概览
```
账号：[名称] | 粉丝：[数] | 获赞与收藏：[数]
简介：[简介文字]
近期笔记：[数]条 | 平均浏览：[数]
```

### 内容列表
```
【关键词】搜索结果 TOP[N]：
1. [标题...] | [作者] | 浏览[数] 赞[数] 藏[数]
```

### 笔记详情
```
【笔记详情】
作者：[名称] @[小红书号]
浏览：[数] | 点赞：[数] | 收藏：[数] | 评论：[数]
发布时间：[日期]
标签：[#标签1 #标签2]
```

### 评论样本
```
评论样本（[总数]条，高赞优先）：
- [用户]: [内容] 👍[数]
```

## 登录状态检测

```javascript
// 推荐：使用提取器
evaluate_script(() => xhsExtractor.isLoggedIn())

// 返回：{ isLoggedIn: true/false, isLoginPage: true/false, url: '...' }
```

### 登录失效处理

```
检测到登录失效
    ↓
1. take_screenshot() - 截图给用户
2. 提示："小红书登录已失效，请扫码重新登录"
3. 等待用户回复"已登录"
4. 继续操作
```

## 常用操作

| 操作 | 命令 |
|------|------|
| 等待加载 | `wait_for("文本")` |
| 滚动加载 | `evaluate_script(() => window.scrollTo(0, document.body.scrollHeight))` |
| 点击用户 | `click("text=用户名称")` |
| 点击笔记 | `click("text=笔记标题")` |
| 切换Tab | `click("text=综合/最新/最热")` |

---

## 旧版操作（保留参考）

### 搜索用户/关键词（原始版）
```
1. navigate_page("https://www.xiaohongshu.com")
2. take_snapshot() 找到搜索框
3. fill(搜索框, "关键词")
4. click("搜索按钮")
5. wait_for("搜索结果")  // 等待搜索结果加载
6. evaluate_script 提取内容列表
```

### 进入用户主页（原始版）
```
1. 点击目标用户进入主页
2. wait_for("关注" 或 "粉丝")     // 等待主页数据加载
3. evaluate_script 提取账号数据
4. 滚动加载近期笔记列表
```

### 笔记详情分析（原始版）
```
1. 点击目标笔记进入详情页
2. wait_for("点赞" 或 "收藏")     // 等待数据加载
3. evaluate_script 提取笔记数据 + 作者信息
4. 下滑加载评论
```
