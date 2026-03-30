/**
 * 模式变更检测器
 *
 * 功能：
 * - 定期检测页面结构变化
 * - 记录选择器命中率
 * - 生成变更报告
 * - 建议新的选择器
 */

const patternDetector = {

  /**
   * 检测选择器是否仍然有效
   * @param {string} selector - CSS 选择器
   * @param {number} minMatches - 最少匹配数
   */
  testSelector: (selector, minMatches = 1) => {
    try {
      const els = document.querySelectorAll(selector);
      return {
        selector,
        valid: els.length >= minMatches,
        matches: els.length,
        firstMatch: els[0]?.tagName || null,
        sample: els[0]?.textContent?.trim().substring(0, 50) || null
      };
    } catch (e) {
      return {
        selector,
        valid: false,
        error: e.message,
        matches: 0
      };
    }
  },

  /**
   * 测试多个选择器并排序
   * @param {string[]} selectors - 选择器数组
   * @param {number} minMatches - 最少匹配数
   */
  testSelectors: (selectors, minMatches = 1) => {
    const results = selectors.map(sel => patternDetector.testSelector(sel, minMatches));
    return results
      .filter(r => r.valid)
      .sort((a, b) => b.matches - a.matches);
  },

  /**
   * 扫描页面发现新的可用选择器
   * @param {string} tagName - 标签名（可选）
   * @param {number} maxResults - 最大结果数
   */
  discoverSelectors: (tagName = null, maxResults = 20) => {
    const candidates = [];
    const seen = new Set();

    const els = tagName
      ? document.querySelectorAll(tagName)
      : document.querySelectorAll('a, button, h1, h2, h3, span, div');

    els.forEach(el => {
      // 跳过隐藏元素
      if (el.offsetParent === null && el.tagName !== 'A') return;

      // 获取可能有用的属性
      const href = el.getAttribute('href');
      const className = el.getAttribute('class');
      const text = el.textContent?.trim();

      // 发现链接类选择器
      if (href && href.includes('/search_result/')) {
        const sel = `a[href="${href}"]`;
        if (!seen.has(sel)) {
          seen.add(sel);
          candidates.push({
            type: 'link',
            selector: sel,
            href,
            text: text?.substring(0, 30)
          });
        }
      }

      // 发现 class 选择器
      if (className && className.length < 100) {
        const sel = `[class="${className}"]`;
        if (!seen.has(sel) && text) {
          seen.add(sel);
          candidates.push({
            type: 'class',
            selector: sel,
            className,
            text: text?.substring(0, 50)
          });
        }
      }
    });

    return candidates.slice(0, maxResults);
  },

  /**
   * 验证页面签名
   * @param {string[]} signatures - 预期存在的字符串
   */
  validateSignatures: (signatures) => {
    const bodyText = document.body.textContent;
    const results = signatures.map(sig => ({
      signature: sig,
      found: bodyText.includes(sig),
      index: bodyText.indexOf(sig)
    }));

    const valid = results.filter(r => r.found);
    const missing = results.filter(r => !r.found);

    return {
      valid: missing.length === 0,
      validCount: valid.length,
      missingCount: missing.length,
      valid: valid.map(v => v.signature),
      missing: missing.map(v => v.signature)
    };
  },

  /**
   * 生成变更报告
   * @param {object} platformPatterns - 平台模式对象
   * @param {string} pageType - 页面类型
   */
  generateReport: (platformPatterns, pageType = 'searchResult') => {
    const selectors = platformPatterns.selectors?.[pageType] || [];
    const signatures = platformPatterns.signatures?.[pageType] || [];

    const selectorResults = patternDetector.testSelectors(
      Array.isArray(selectors) ? selectors : [selectors],
      1
    );

    const signatureResults = patternDetector.validateSignatures(signatures);

    const discoveries = patternDetector.discoverSelectors(null, 10);

    const recommendations = [];

    // 分析选择器结果
    if (selectorResults.length === 0) {
      recommendations.push({
        level: 'critical',
        message: '所有已知选择器均失效，需要更新选择器',
        action: '检查页面结构变化'
      });
    } else if (selectorResults[0].matches < 5) {
      recommendations.push({
        level: 'warning',
        message: `选择器匹配数较少 (${selectorResults[0].matches})，可能需要优化`
      });
    }

    // 分析签名结果
    if (!signatureResults.valid) {
      recommendations.push({
        level: 'warning',
        message: `页面签名缺失: ${signatureResults.missing.join(', ')}`,
        action: '可能是页面改版'
      });
    }

    // 发现新选择器
    if (discoveries.length > 0) {
      recommendations.push({
        level: 'info',
        message: `发现 ${discoveries.length} 个潜在选择器`,
        discoveries: discoveries.slice(0, 5)
      });
    }

    return {
      timestamp: new Date().toISOString(),
      platform: platformPatterns.version ? 'unknown' : 'unknown',
      pageType,
      selectorResults: {
        total: selectors.length,
        valid: selectorResults.length,
        best: selectorResults[0] || null,
        all: selectorResults
      },
      signatureResults,
      discoveries: discoveries.slice(0, 5),
      recommendations
    };
  },

  /**
   * 快速健康检查
   */
  healthCheck: () => {
    const results = {
      timestamp: new Date().toISOString(),
      url: window.location.href,
      title: document.title,
      selectors: {
        links: document.querySelectorAll('a').length,
        images: document.querySelectorAll('img').length,
        buttons: document.querySelectorAll('button').length
      },
      body: {
        hasContent: document.body.textContent.length > 100,
        textLength: document.body.textContent.length
      },
      status: 'unknown'
    };

    // 判断状态
    const bodyText = document.body.textContent;
    if (bodyText.includes('登录') && bodyText.includes('扫码')) {
      results.status = 'login_required';
    } else if (bodyText.length < 100) {
      results.status = 'empty';
    } else {
      results.status = 'ok';
    }

    return results;
  }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = patternDetector;
}
