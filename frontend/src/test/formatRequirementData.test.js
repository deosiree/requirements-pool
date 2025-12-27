/**
 * formatRequirementData 函数自动化测试
 * 
 * 测试目标：验证数据转换逻辑的正确性
 * 覆盖场景：添加模式、编辑模式、取消操作的数据格式化
 */

import { formatRequirementData } from '../utils/formatData.js';
import assert from 'assert';

console.log('🧪 开始测试 formatRequirementData 函数...\n');

let passedTests = 0;
let failedTests = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ ${name}`);
    passedTests++;
  } catch (error) {
    console.error(`❌ ${name}`);
    console.error(`   错误: ${error.message}`);
    failedTests++;
  }
}

// ==================== 测试用例 ====================

// 1. 空数据处理
test('空数据应返回默认值', () => {
  const result = formatRequirementData(null, { category: ['功能'], priority: '中' });
  assert.deepStrictEqual(result, { category: ['功能'], priority: '中' });
});

test('空对象应使用默认值（仅对特殊字段）', () => {
  const result = formatRequirementData({}, { category: ['功能'], priority: '中' });
  // formatRequirementData 处理 category、tags、affectedProjects 的特殊转换
  // priority、status、difficulty 等字段在为空时会使用默认值
  assert.deepStrictEqual(result.category, ['功能']);
  assert.strictEqual(result.priority, '中'); // 空对象中没有 priority，使用默认值
});

// 2. category 字段处理
test('category 为数组时保持不变', () => {
  const result = formatRequirementData({ category: ['功能', '性能'] }, {});
  assert.deepStrictEqual(result.category, ['功能', '性能']);
});

test('category 为字符串时转换为数组', () => {
  const result = formatRequirementData({ category: '功能' }, {});
  assert.deepStrictEqual(result.category, ['功能']);
});

test('category 为空时使用默认值', () => {
  const result = formatRequirementData({}, { category: ['功能'] });
  assert.deepStrictEqual(result.category, ['功能']);
});

test('category 为空且无默认值时使用"功能"', () => {
  const result = formatRequirementData({}, {});
  assert.deepStrictEqual(result.category, ['功能']);
});

// 3. tags 字段处理
test('tags 为数组时保持不变', () => {
  const result = formatRequirementData({ tags: ['标签1', '标签2'] }, {});
  assert.deepStrictEqual(result.tags, ['标签1', '标签2']);
});

test('tags 为单个字符串时转换为数组', () => {
  const result = formatRequirementData({ tags: '标签1' }, {});
  assert.deepStrictEqual(result.tags, ['标签1']);
});

test('tags 为逗号分隔字符串时应分割', () => {
  const result = formatRequirementData({ tags: '标签1, 标签2, 标签3' }, {});
  assert.deepStrictEqual(result.tags, ['标签1', '标签2', '标签3']);
});

test('tags 为逗号分隔字符串（含空格）应正确分割并去除空格', () => {
  const result = formatRequirementData({ tags: '标签1 , 标签2 , 标签3' }, {});
  assert.deepStrictEqual(result.tags, ['标签1', '标签2', '标签3']);
});

test('tags 为空时使用默认值', () => {
  const result = formatRequirementData({}, { tags: ['默认标签'] });
  assert.deepStrictEqual(result.tags, ['默认标签']);
});

test('tags 为空且无默认值时返回空数组', () => {
  const result = formatRequirementData({}, {});
  assert.deepStrictEqual(result.tags, []);
});

// 4. affectedProjects 字段处理
test('affectedProjects 为数组时保持不变', () => {
  const result = formatRequirementData({ affectedProjects: ['项目1', '项目2'] }, {});
  assert.deepStrictEqual(result.affectedProjects, ['项目1', '项目2']);
});

test('affectedProjects 为单个字符串时转换为数组', () => {
  const result = formatRequirementData({ affectedProjects: '项目1' }, {});
  assert.deepStrictEqual(result.affectedProjects, ['项目1']);
});

test('affectedProjects 为空时使用默认值', () => {
  const result = formatRequirementData({}, { affectedProjects: ['默认项目'] });
  assert.deepStrictEqual(result.affectedProjects, ['默认项目']);
});

test('affectedProjects 为空且无默认值时返回空数组', () => {
  const result = formatRequirementData({}, {});
  assert.deepStrictEqual(result.affectedProjects, []);
});

// 5. 完整数据转换（模拟后端返回的数据）
test('后端返回的完整需求数据应正确转换', () => {
  const backendData = {
    id: '0001',
    title: '测试需求',
    category: '功能',  // 后端可能返回字符串
    tags: ['标签1', '标签2'],  // 后端可能返回数组
    affectedProjects: '项目1',  // 后端可能返回字符串
    priority: '高',
    status: '待评估',
    description: '测试描述'
  };
  
  const result = formatRequirementData(backendData, {});
  
  assert.strictEqual(result.id, '0001');
  assert.strictEqual(result.title, '测试需求');
  assert.deepStrictEqual(result.category, ['功能']);  // 应转换为数组
  assert.deepStrictEqual(result.tags, ['标签1', '标签2']);  // 保持数组
  assert.deepStrictEqual(result.affectedProjects, ['项目1']);  // 应转换为数组
  assert.strictEqual(result.priority, '高');
  assert.strictEqual(result.status, '待评估');
  assert.strictEqual(result.description, '测试描述');
});

// 6. 添加模式场景（使用默认值）
test('添加模式应正确应用默认值', () => {
  const defaults = {
    category: ['功能'],
    priority: '中',
    difficulty: '中',
    status: '待评估',
    tags: [],
    affectedProjects: []
  };
  
  // 注意：formatRequirementData 只处理 category、tags、affectedProjects 的特殊转换
  // 其他字段需要从 data 中传入，或者使用 Object.assign 合并默认值
  const dataWithDefaults = { ...defaults };
  const result = formatRequirementData(dataWithDefaults, defaults);
  
  assert.deepStrictEqual(result.category, ['功能']);
  assert.strictEqual(result.priority, '中');
  assert.strictEqual(result.difficulty, '中');
  assert.strictEqual(result.status, '待评估');
  assert.deepStrictEqual(result.tags, []);
  assert.deepStrictEqual(result.affectedProjects, []);
});

// 7. 编辑模式场景（转换现有数据）
test('编辑模式应正确转换现有数据', () => {
  const existingData = {
    id: '0001',
    title: '现有需求',
    category: '性能',  // 字符串格式
    tags: '标签1,标签2',  // 逗号分隔字符串
    affectedProjects: '项目A',  // 字符串格式
    priority: '高',
    status: '开发中'
  };
  
  const result = formatRequirementData(existingData, {});
  
  assert.deepStrictEqual(result.category, ['性能']);
  assert.deepStrictEqual(result.tags, ['标签1', '标签2']);
  assert.deepStrictEqual(result.affectedProjects, ['项目A']);
});

// 8. 边界情况
test('tags 为空字符串时应返回空数组', () => {
  // 空字符串 '' 是 falsy，所以会走到 defaultValues.tags || []
  const result = formatRequirementData({ tags: '' }, {});
  assert.deepStrictEqual(result.tags, []); // 空字符串被视为 false，返回默认空数组
});

test('tags 为仅逗号的字符串应返回空数组', () => {
  const result = formatRequirementData({ tags: ',' }, {});
  assert.deepStrictEqual(result.tags, []);
});

test('tags 为多个逗号分隔应正确分割', () => {
  const result = formatRequirementData({ tags: 'a,,b, c ,d' }, {});
  assert.deepStrictEqual(result.tags, ['a', 'b', 'c', 'd']);
});

test('其他字段应保持不变', () => {
  const data = {
    id: '0001',
    title: '测试',
    priority: '高',
    status: '待评估',
    description: '描述',
    notes: '备注',
    customField: '自定义字段'
  };
  
  const result = formatRequirementData(data, {});
  
  assert.strictEqual(result.id, '0001');
  assert.strictEqual(result.title, '测试');
  assert.strictEqual(result.priority, '高');
  assert.strictEqual(result.status, '待评估');
  assert.strictEqual(result.description, '描述');
  assert.strictEqual(result.notes, '备注');
  assert.strictEqual(result.customField, '自定义字段');
});

// 9. 默认值覆盖测试
test('数据应覆盖默认值', () => {
  const defaults = {
    category: ['功能'],
    priority: '中',
    tags: ['默认标签']
  };
  
  const data = {
    category: '性能',
    priority: '高',
    tags: ['新标签']
  };
  
  const result = formatRequirementData(data, defaults);
  
  assert.deepStrictEqual(result.category, ['性能']);  // 数据覆盖默认值
  assert.strictEqual(result.priority, '高');  // 数据覆盖默认值
  assert.deepStrictEqual(result.tags, ['新标签']);  // 数据覆盖默认值
});

// ==================== 测试结果 ====================

console.log('\n📊 测试结果:');
console.log(`✅ 通过: ${passedTests}`);
console.log(`❌ 失败: ${failedTests}`);
console.log(`📈 总计: ${passedTests + failedTests}`);

if (failedTests > 0) {
  console.error('\n❌ 部分测试失败，请检查代码！');
  process.exit(1);
} else {
  console.log('\n🎉 所有测试通过！');
  process.exit(0);
}

