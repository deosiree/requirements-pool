/**
 * updateOptions 工具函数自动化测试
 * 
 * 测试目标：验证选项增量更新逻辑的正确性
 */

import { 
  updateSingleOption, 
  updateOptionsFromArray, 
  updateOptionsFromRequirement 
} from '../utils/updateOptions.js';
import assert from 'assert';

console.log('🧪 开始测试 updateOptions 工具函数...\n');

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

// ==================== updateSingleOption 测试 ====================

test('updateSingleOption: 空值应返回原数组', () => {
  const options = [{ label: '选项1', value: '选项1' }];
  const result = updateSingleOption(options, null);
  assert.deepStrictEqual(result, options);
});

test('updateSingleOption: 已存在的值应返回原数组', () => {
  const options = [{ label: '功能', value: '功能' }];
  const result = updateSingleOption(options, '功能');
  assert.deepStrictEqual(result, options);
});

test('updateSingleOption: 新值应添加到数组', () => {
  const options = [{ label: '功能', value: '功能' }];
  const result = updateSingleOption(options, '性能');
  assert.deepStrictEqual(result, [
    { label: '功能', value: '功能' },
    { label: '性能', value: '性能' }
  ]);
});

test('updateSingleOption: 自定义标签', () => {
  const options = [];
  const result = updateSingleOption(options, '功能', '功能模块');
  assert.deepStrictEqual(result, [
    { label: '功能模块', value: '功能' }
  ]);
});

// ==================== updateOptionsFromArray 测试 ====================

test('updateOptionsFromArray: 空值应返回原数组', () => {
  const options = [{ label: '标签1', value: '标签1' }];
  const result = updateOptionsFromArray(options, null);
  assert.deepStrictEqual(result, options);
});

test('updateOptionsFromArray: 空数组应返回原数组', () => {
  const options = [{ label: '标签1', value: '标签1' }];
  const result = updateOptionsFromArray(options, []);
  assert.deepStrictEqual(result, options);
});

test('updateOptionsFromArray: 单个字符串应转换为数组并添加', () => {
  const options = [];
  const result = updateOptionsFromArray(options, '标签1');
  assert.deepStrictEqual(result, [
    { label: '标签1', value: '标签1' }
  ]);
});

test('updateOptionsFromArray: 数组应批量添加', () => {
  const options = [{ label: '标签1', value: '标签1' }];
  const result = updateOptionsFromArray(options, ['标签2', '标签3']);
  assert.deepStrictEqual(result, [
    { label: '标签1', value: '标签1' },
    { label: '标签2', value: '标签2' },
    { label: '标签3', value: '标签3' }
  ]);
});

test('updateOptionsFromArray: 已存在的值不应重复添加', () => {
  const options = [{ label: '标签1', value: '标签1' }];
  const result = updateOptionsFromArray(options, ['标签1', '标签2']);
  assert.deepStrictEqual(result, [
    { label: '标签1', value: '标签1' },
    { label: '标签2', value: '标签2' }
  ]);
});

test('updateOptionsFromArray: 过滤空值', () => {
  const options = [];
  const result = updateOptionsFromArray(options, ['标签1', '', null, '标签2']);
  assert.deepStrictEqual(result, [
    { label: '标签1', value: '标签1' },
    { label: '标签2', value: '标签2' }
  ]);
});

// ==================== updateOptionsFromRequirement 测试 ====================

test('updateOptionsFromRequirement: 完整需求数据应更新所有选项', () => {
  const currentOptions = {
    categoryOptions: [{ label: '功能', value: '功能' }],
    tagOptions: [{ label: '标签1', value: '标签1' }],
    projectOptions: [{ label: '项目A', value: '项目A' }]
  };
  
  const requirement = {
    category: '性能',
    tags: ['标签2', '标签3'],
    affectedProjects: ['项目B', '项目C']
  };
  
  const result = updateOptionsFromRequirement(requirement, currentOptions);
  
  assert.deepStrictEqual(result.categoryOptions, [
    { label: '功能', value: '功能' },
    { label: '性能', value: '性能' }
  ]);
  
  assert.deepStrictEqual(result.tagOptions, [
    { label: '标签1', value: '标签1' },
    { label: '标签2', value: '标签2' },
    { label: '标签3', value: '标签3' }
  ]);
  
  assert.deepStrictEqual(result.projectOptions, [
    { label: '项目A', value: '项目A' },
    { label: '项目B', value: '项目B' },
    { label: '项目C', value: '项目C' }
  ]);
});

test('updateOptionsFromRequirement: 已存在的值不应重复', () => {
  const currentOptions = {
    categoryOptions: [{ label: '功能', value: '功能' }],
    tagOptions: [{ label: '标签1', value: '标签1' }],
    projectOptions: [{ label: '项目A', value: '项目A' }]
  };
  
  const requirement = {
    category: '功能',  // 已存在
    tags: ['标签1'],  // 已存在
    affectedProjects: ['项目A']  // 已存在
  };
  
  const result = updateOptionsFromRequirement(requirement, currentOptions);
  
  // 所有选项应保持不变
  assert.deepStrictEqual(result.categoryOptions, currentOptions.categoryOptions);
  assert.deepStrictEqual(result.tagOptions, currentOptions.tagOptions);
  assert.deepStrictEqual(result.projectOptions, currentOptions.projectOptions);
});

test('updateOptionsFromRequirement: 空值应保持原选项不变', () => {
  const currentOptions = {
    categoryOptions: [{ label: '功能', value: '功能' }],
    tagOptions: [],
    projectOptions: []
  };
  
  const requirement = {
    category: null,
    tags: null,
    affectedProjects: null
  };
  
  const result = updateOptionsFromRequirement(requirement, currentOptions);
  
  assert.deepStrictEqual(result.categoryOptions, currentOptions.categoryOptions);
  assert.deepStrictEqual(result.tagOptions, currentOptions.tagOptions);
  assert.deepStrictEqual(result.projectOptions, currentOptions.projectOptions);
});

test('updateOptionsFromRequirement: 部分字段为空', () => {
  const currentOptions = {
    categoryOptions: [],
    tagOptions: [],
    projectOptions: []
  };
  
  const requirement = {
    category: '功能',
    tags: null,  // 空值
    affectedProjects: ['项目A']
  };
  
  const result = updateOptionsFromRequirement(requirement, currentOptions);
  
  assert.deepStrictEqual(result.categoryOptions, [
    { label: '功能', value: '功能' }
  ]);
  assert.deepStrictEqual(result.tagOptions, []);  // 保持为空
  assert.deepStrictEqual(result.projectOptions, [
    { label: '项目A', value: '项目A' }
  ]);
});

// ==================== 实际使用场景测试 ====================

test('实际场景: 保存新需求后更新选项', () => {
  // 模拟保存需求后的场景
  const currentOptions = {
    categoryOptions: [{ label: '功能', value: '功能' }],
    tagOptions: [{ label: '前端', value: '前端' }],
    projectOptions: [{ label: '项目A', value: '项目A' }]
  };
  
  const savedRequirement = {
    category: '性能',  // 新分类
    tags: ['前端', '优化'],  // 混合：一个已存在，一个新标签
    affectedProjects: ['项目A', '项目B']  // 混合：一个已存在，一个新项目
  };
  
  const result = updateOptionsFromRequirement(savedRequirement, currentOptions);
  
  // 验证结果
  assert.strictEqual(result.categoryOptions.length, 2);
  assert.strictEqual(result.tagOptions.length, 2);  // 只添加 '优化'
  assert.strictEqual(result.projectOptions.length, 2);  // 只添加 '项目B'
  
  // 验证新值已添加
  assert(result.categoryOptions.some(opt => opt.value === '性能'));
  assert(result.tagOptions.some(opt => opt.value === '优化'));
  assert(result.projectOptions.some(opt => opt.value === '项目B'));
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













