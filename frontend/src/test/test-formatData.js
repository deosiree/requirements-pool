
import { formatSubmitData } from '../utils/formatData.js';
import assert from 'assert';

console.log('🧪 开始测试 formatData 工具函数...');

try {
  // 测试用例 1: 正常分类字符串
  console.log('Test Case 1: Normal category string');
  const result1 = formatSubmitData({ category: '功能' });
  assert.strictEqual(result1.category, '功能');
  console.log('✅ Passed');

  // 测试用例 2: 分类为数组（应取第一个）
  console.log('Test Case 2: Category as array');
  const result2 = formatSubmitData({ category: ['Bug'] });
  assert.strictEqual(result2.category, 'Bug');
  console.log('✅ Passed');

  // 测试用例 3: 分类为空数组（应为 undefined）
  console.log('Test Case 3: Category as empty array');
  const result3 = formatSubmitData({ category: [] });
  assert.strictEqual(result3.category, undefined);
  console.log('✅ Passed');

  // 测试用例 4: 影响项目自动添加到标签
  console.log('Test Case 4: Affected projects auto-added to tags');
  const result4 = formatSubmitData({
    affectedProjects: ['ProjectA'],
    tags: ['Tag1']
  });
  assert.deepStrictEqual(result4.tags, ['Tag1', 'ProjectA']);
  console.log('✅ Passed');

  // 测试用例 5: 影响项目已存在于标签，不重复添加
  console.log('Test Case 5: No duplicate tags');
  const result5 = formatSubmitData({
    affectedProjects: ['ProjectA'],
    tags: ['ProjectA', 'Tag1']
  });
  assert.deepStrictEqual(result5.tags, ['ProjectA', 'Tag1']);
  console.log('✅ Passed');

  console.log('🎉 所有测试通过！');
} catch (error) {
  console.error('❌ 测试失败:', error);
  process.exit(1);
}
