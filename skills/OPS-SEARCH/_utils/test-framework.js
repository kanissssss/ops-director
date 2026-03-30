/**
 * Skill 测试框架 v1.0
 *
 * 功能：
 * - Smoke Test（冒烟测试）
 * - 提取器验证
 * - 回归测试
 * - 测试报告生成
 */

const TestFramework = {
  // 测试结果收集
  results: [],

  // 通过/失败计数
  passed: 0,
  failed: 0,

  /**
   * 执行测试
   */
  test: function(name, fn) {
    const startTime = Date.now();
    try {
      const result = fn();
      const duration = Date.now() - startTime;

      if (result === true || (result && result.pass)) {
        this.passed++;
        this.results.push({
          name,
          status: 'pass',
          duration,
          timestamp: new Date().toISOString()
        });
        console.log(`✓ ${name} (${duration}ms)`);
        return { pass: true, duration };
      } else {
        this.failed++;
        this.results.push({
          name,
          status: 'fail',
          duration,
          error: result?.error || 'Test returned false',
          timestamp: new Date().toISOString()
        });
        console.log(`✗ ${name} (${duration}ms) - ${result?.error || 'Failed'}`);
        return { pass: false, duration, error: result?.error };
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      this.failed++;
      this.results.push({
        name,
        status: 'error',
        duration,
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
      });
      console.log(`✗ ${name} (${duration}ms) - Error: ${error.message}`);
      return { pass: false, duration, error: error.message };
    }
  },

  /**
   * 异步测试
   */
  asyncTest: async function(name, fn) {
    const startTime = Date.now();
    try {
      const result = await fn();
      const duration = Date.now() - startTime;

      if (result === true || (result && result.pass)) {
        this.passed++;
        this.results.push({
          name,
          status: 'pass',
          duration,
          timestamp: new Date().toISOString()
        });
        console.log(`✓ ${name} (${duration}ms)`);
        return { pass: true, duration };
      } else {
        this.failed++;
        this.results.push({
          name,
          status: 'fail',
          duration,
          error: result?.error || 'Test returned false',
          timestamp: new Date().toISOString()
        });
        console.log(`✗ ${name} (${duration}ms) - ${result?.error || 'Failed'}`);
        return { pass: false, duration, error: result?.error };
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      this.failed++;
      this.results.push({
        name,
        status: 'error',
        duration,
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
      });
      console.log(`✗ ${name} (${duration}ms) - Error: ${error.message}`);
      return { pass: false, duration, error: error.message };
    }
  },

  /**
   * 生成报告
   */
  report: function() {
    const total = this.passed + this.failed;
    const passRate = total > 0 ? ((this.passed / total) * 100).toFixed(1) : 0;

    const report = {
      summary: {
        total,
        passed: this.passed,
        failed: this.failed,
        passRate: `${passRate}%`,
        timestamp: new Date().toISOString()
      },
      results: this.results
    };

    console.log('\n========== Test Report ==========');
    console.log(`Total: ${total} | Passed: ${this.passed} | Failed: ${this.failed}`);
    console.log(`Pass Rate: ${passRate}%`);
    console.log('================================\n');

    return report;
  },

  /**
   * 重置
   */
  reset: function() {
    this.results = [];
    this.passed = 0;
    this.failed = 0;
  }
};

/**
 * 提取器测试套件
 */
const ExtractorTestSuite = {
  /**
   * 测试小红书提取器
   */
  testXiaohongshu: function(extractor) {
    console.log('\n--- Testing Xiaohongshu Extractor ---');

    const results = [];

    // Test getLeaves
    results.push(TestFramework.test('XHS: getLeaves returns array', () => {
      const leaves = extractor.getLeaves();
      return Array.isArray(leaves) && leaves.length > 0;
    }));

    // Test findBefore
    results.push(TestFramework.test('XHS: findBefore is function', () => {
      return typeof extractor.findBefore === 'function';
    }));

    // Test searchResults returns structure
    results.push(TestFramework.test('XHS: searchResults returns object', () => {
      const result = extractor.searchResults(5);
      return typeof result === 'object' && ['success', 'partial'].includes(result.status);
    }));

    // Test userProfile returns structure
    results.push(TestFramework.test('XHS: userProfile returns object', () => {
      const result = extractor.userProfile();
      return typeof result === 'object' && ['success', 'partial'].includes(result.status);
    }));

    // Test isLoggedIn returns structure
    results.push(TestFramework.test('XHS: isLoggedIn returns object', () => {
      const result = extractor.isLoggedIn();
      return typeof result === 'object' &&
             'isLoggedIn' in result &&
             'isLoginPage' in result;
    }));

    // Test validateDOM
    results.push(TestFramework.test('XHS: validateDOM works', () => {
      const result = extractor.validateDOM('body');
      return result.exists === true;
    }));

    return results;
  },

  /**
   * 测试抖音提取器
   */
  testDouyin: function(extractor) {
    console.log('\n--- Testing Douyin Extractor ---');

    const results = [];

    // Test getLeaves
    results.push(TestFramework.test('DY: getLeaves returns array', () => {
      const leaves = extractor.getLeaves();
      return Array.isArray(leaves) && leaves.length > 0;
    }));

    // Test extractNumbers
    results.push(TestFramework.test('DY: extractNumbers is function', () => {
      return typeof extractor.extractNumbers === 'function';
    }));

    // Test searchResults returns structure
    results.push(TestFramework.test('DY: searchResults returns object', () => {
      const result = extractor.searchResults(5);
      return typeof result === 'object' && ['success', 'partial'].includes(result.status);
    }));

    // Test isLoggedIn returns structure
    results.push(TestFramework.test('DY: isLoggedIn returns object', () => {
      const result = extractor.isLoggedIn();
      return typeof result === 'object' &&
             'isLoggedIn' in result &&
             'isLoginPage' in result;
    }));

    // Test validateDOM
    results.push(TestFramework.test('DY: validateDOM works', () => {
      const result = extractor.validateDOM('body');
      return result.exists === true;
    }));

    return results;
  }
};

/**
 * Pipeline 测试套件
 */
const PipelineTestSuite = {
  testPipelineEngine: function(PipelineEngine) {
    console.log('\n--- Testing Pipeline Engine ---');

    const results = [];

    // Test basic pipeline
    results.push(TestFramework.asyncTest('Pipeline: basic execution', async () => {
      const pipeline = new PipelineEngine({
        name: 'test',
        steps: [
          {
            name: 'step1',
            action: () => ({ status: 'success', outputs: { value: 'test' } })
          }
        ]
      });

      const result = await pipeline.run({});
      return result.status === 'success' && result.steps.success === 1;
    }));

    // Test state passing
    results.push(TestFramework.asyncTest('Pipeline: state passing', async () => {
      const pipeline = new PipelineEngine({
        name: 'test',
        steps: [
          {
            name: 'step1',
            action: () => ({ status: 'success', outputs: { fromStep1: 'data' } })
          },
          {
            name: 'step2',
            action: (ctx) => {
              return { status: 'success', outputs: { received: ctx.fromStep1 } };
            }
          }
        ]
      });

      const result = await pipeline.run({});
      return result.finalState.fromStep1 === 'data' && result.finalState.received === 'data';
    }));

    // Test error handling
    results.push(TestFramework.asyncTest('Pipeline: error handling', async () => {
      const pipeline = new PipelineEngine({
        name: 'test',
        steps: [
          {
            name: 'failStep',
            action: () => { throw new Error('Expected error'); }
          }
        ]
      });

      const result = await pipeline.run({});
      return result.errors.length > 0;
    }));

    return results;
  }
};

/**
 * 快速测试命令生成器
 */
const TestGenerator = {
  /**
   * 生成提取器测试代码
   */
  generateExtractorTest: function(platform, url) {
    const testCode = `
// Test ${platform} at ${url}
const test_${platform} = async () => {
  console.log('Testing ${platform} at ${url}');

  // Navigate
  await page.goto('${url}');
  await page.waitForLoadState('networkidle');

  // Test extractors
  const results = await page.evaluate(() => {
    return {
      ${platform}Extractor: typeof ${platform}Extractor !== 'undefined',
      searchResults: typeof ${platform}Extractor?.searchResults === 'function',
      userProfile: typeof ${platform}Extractor?.userProfile === 'function',
      isLoggedIn: typeof ${platform}Extractor?.isLoggedIn === 'function'
    };
  });

  console.log('Results:', results);
  return results;
};
`;
    return testCode;
  },

  /**
   * 生成 Smoke Test 脚本
   */
  generateSmokeTestScript: function() {
    return `#!/bin/bash
# Skill Smoke Test Script
# Usage: bash smoke-test.sh

echo "Running Skill Smoke Tests..."
echo "=============================="

# Test each platform
echo ""
echo "Testing Xiaohongshu..."
openclaw browser open "https://www.xiaohongshu.com/search_result?keyword=test"
# Add verification steps...

echo ""
echo "Testing Douyin..."
openclaw browser open "https://www.douyin.com/search/test"
# Add verification steps...

echo ""
echo "=============================="
echo "Smoke Tests Complete"
`;
  }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TestFramework,
    ExtractorTestSuite,
    PipelineTestSuite,
    TestGenerator
  };
}
