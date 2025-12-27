/**
 * DatabaseStorageAdapter 单元测试
 * 测试单条操作方法：insert/update/delete/loadAll
 */

const path = require('path');
const fs = require('fs-extra');
const config = require('../config');
const DatabaseStorageAdapter = require('../storage/DatabaseStorageAdapter');

// 使用临时测试数据库和目录
const TEST_DB_PATH = path.join(__dirname, '../requirements/test_requirements.db');
const TEST_DESCRIPTIONS_DIR = path.join(__dirname, '../requirements/test_descriptions');

const testConfig = {
  database: {
    path: TEST_DB_PATH,
    descriptionsDir: TEST_DESCRIPTIONS_DIR,
    tableName: 'requirements'
  }
};

let adapter;

// 清理测试环境
async function cleanup() {
  if (adapter) {
    adapter.close();
  }
  if (await fs.pathExists(TEST_DB_PATH)) {
    await fs.remove(TEST_DB_PATH);
  }
  if (await fs.pathExists(TEST_DESCRIPTIONS_DIR)) {
    await fs.remove(TEST_DESCRIPTIONS_DIR);
  }
}

// 测试工具函数
function assert(condition, message) {
  if (!condition) {
    throw new Error(`断言失败: ${message}`);
  }
}

async function runTest(name, testFn) {
  try {
    await testFn();
    console.log(`✅ ${name}`);
    return true;
  } catch (error) {
    console.error(`❌ ${name}: ${error.message}`);
    console.error(error.stack);
    return false;
  }
}

// ==================== 测试用例 ====================

async function testInsert() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  const requirement = {
    id: 'test-001',
    title: '测试需求',
    description: '# 测试内容\n\n这是测试描述',
    category: '功能',
    priority: '高',
    status: '待评估',
    difficulty: '中',
    tags: ['测试'],
    impact: {},
    affectedProjects: [],
    dependencies: [],
    createdAt: '2024-01-01 12:00:00',
    updatedAt: '2024-01-01 12:00:00',
    notes: ''
  };

  const inserted = await adapter.insert(requirement);

  // 验证返回对象
  assert(inserted.id === 'test-001', 'ID 应该匹配');
  assert(inserted.title === '测试需求', '标题应该匹配');
  assert(inserted.description === '# 测试内容\n\n这是测试描述', '描述应该匹配');

  // 验证数据库记录
  const dbReq = await adapter.queryById('test-001');
  assert(dbReq !== null, '数据库应该存在记录');
  assert(dbReq.title === '测试需求', '数据库标题应该匹配');

  // 验证 Markdown 文件
  const mdContent = await adapter.readDescription('test-001');
  assert(mdContent === '# 测试内容\n\n这是测试描述', 'Markdown 文件内容应该匹配');
}

async function testUpdate() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 先插入一条记录
  const requirement = {
    id: 'test-002',
    title: '原始标题',
    description: '原始描述',
    category: '功能',
    priority: '中',
    status: '待评估',
    difficulty: '中',
    tags: [],
    impact: {},
    affectedProjects: [],
    dependencies: [],
    createdAt: '2024-01-01 12:00:00',
    updatedAt: '2024-01-01 12:00:00',
    notes: ''
  };
  await adapter.insert(requirement);

  // 更新记录
  const updated = await adapter.update('test-002', {
    title: '更新后的标题',
    description: '更新后的描述',
    status: '进行中'
  });

  // 验证更新结果
  assert(updated.title === '更新后的标题', '标题应该已更新');
  assert(updated.description === '更新后的描述', '描述应该已更新');
  assert(updated.status === '进行中', '状态应该已更新');

  // 验证数据库
  const dbReq = await adapter.queryById('test-002');
  assert(dbReq.title === '更新后的标题', '数据库标题应该已更新');

  // 验证文件
  const mdContent = await adapter.readDescription('test-002');
  assert(mdContent === '更新后的描述', 'Markdown 文件应该已更新');
}

async function testUpdateWithoutDescription() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 先插入一条记录
  const requirement = {
    id: 'test-003',
    title: '原始标题',
    description: '原始描述',
    category: '功能',
    priority: '中',
    status: '待评估',
    difficulty: '中',
    tags: [],
    impact: {},
    affectedProjects: [],
    dependencies: [],
    createdAt: '2024-01-01 12:00:00',
    updatedAt: '2024-01-01 12:00:00',
    notes: ''
  };
  await adapter.insert(requirement);

  // 更新但不改变 description
  const updated = await adapter.update('test-003', {
    title: '更新后的标题',
    status: '进行中'
    // 不包含 description
  });

  // 验证 description 未改变
  const mdContent = await adapter.readDescription('test-003');
  assert(mdContent === '原始描述', 'Markdown 文件不应该改变（因为 description 未在更新中）');
}

async function testDelete() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 先插入一条记录
  const requirement = {
    id: 'test-004',
    title: '待删除的需求',
    description: '待删除的描述',
    category: '功能',
    priority: '中',
    status: '待评估',
    difficulty: '中',
    tags: [],
    impact: {},
    affectedProjects: [],
    dependencies: [],
    createdAt: '2024-01-01 12:00:00',
    updatedAt: '2024-01-01 12:00:00',
    notes: ''
  };
  await adapter.insert(requirement);

  // 删除记录
  const result = await adapter.delete('test-004');
  assert(result === true, '删除应该返回 true');

  // 验证数据库记录已删除
  const dbReq = await adapter.queryById('test-004');
  assert(dbReq === null, '数据库记录应该已删除');

  // 验证文件已删除（尝试读取应该返回空字符串）
  const mdContent = await adapter.readDescription('test-004');
  assert(mdContent === '', 'Markdown 文件应该已删除');
}

async function testLoadAllWithoutDescription() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 插入多条记录
  const requirements = [
    {
      id: 'test-005',
      title: '需求1',
      description: '描述1',
      category: '功能',
      priority: '高',
      status: '待评估',
      difficulty: '中',
      tags: [],
      impact: {},
      affectedProjects: [],
      dependencies: [],
      createdAt: '2024-01-01 12:00:00',
      updatedAt: '2024-01-01 12:00:00',
      notes: ''
    },
    {
      id: 'test-006',
      title: '需求2',
      description: '描述2',
      category: '功能',
      priority: '中',
      status: '待评估',
      difficulty: '中',
      tags: [],
      impact: {},
      affectedProjects: [],
      dependencies: [],
      createdAt: '2024-01-01 12:01:00',
      updatedAt: '2024-01-01 12:01:00',
      notes: ''
    }
  ];

  for (const req of requirements) {
    await adapter.insert(req);
  }

  // 测试不读取 description
  const data = await adapter.loadAll(false);
  assert(data.requirements.length === 2, '应该返回 2 条记录');
  assert(data.requirements[0].description === '', 'description 应该为空字符串');
  assert(data.requirements[1].description === '', 'description 应该为空字符串');
  assert(data.requirements[0].title === '需求2', '应该按创建时间倒序排列');
}

async function testLoadAllWithDescription() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 先插入测试数据
  const requirements = [
    {
      id: 'test-005',
      title: '需求1',
      description: '描述1',
      category: '功能',
      priority: '高',
      status: '待评估',
      difficulty: '中',
      tags: [],
      impact: {},
      affectedProjects: [],
      dependencies: [],
      createdAt: '2024-01-01 12:00:00',
      updatedAt: '2024-01-01 12:00:00',
      notes: ''
    },
    {
      id: 'test-006',
      title: '需求2',
      description: '描述2',
      category: '功能',
      priority: '中',
      status: '待评估',
      difficulty: '中',
      tags: [],
      impact: {},
      affectedProjects: [],
      dependencies: [],
      createdAt: '2024-01-01 12:01:00',
      updatedAt: '2024-01-01 12:01:00',
      notes: ''
    }
  ];

  for (const req of requirements) {
    await adapter.insert(req);
  }

  // 测试读取 description
  const data = await adapter.loadAll(true);
  assert(data.requirements.length === 2, '应该返回 2 条记录');
  const req1 = data.requirements.find(r => r.id === 'test-005');
  const req2 = data.requirements.find(r => r.id === 'test-006');
  assert(req1 !== undefined, '应该能找到 test-005');
  assert(req2 !== undefined, '应该能找到 test-006');
  assert(req1.description === '描述1', '应该读取 description');
  assert(req2.description === '描述2', '应该读取 description');
}

async function testQueryMethodsWithoutDescription() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 插入测试数据
  await adapter.insert({
    id: 'test-007',
    title: '高优先级需求',
    description: '高优先级描述',
    category: '功能',
    priority: '高',
    status: '待评估',
    difficulty: '中',
    tags: [],
    impact: {},
    affectedProjects: [],
    dependencies: [],
    createdAt: '2024-01-01 12:00:00',
    updatedAt: '2024-01-01 12:00:00',
    notes: ''
  });

  // 测试 queryByPriority 不读取 description
  const results = await adapter.queryByPriority('高', false);
  assert(results.length >= 1, '应该至少返回 1 条记录');
  const found = results.find(r => r.id === 'test-007');
  if (found) {
    assert(found.description === '', 'description 应该为空字符串（未读取）');
    assert(found.priority === '高', '优先级应该匹配');
  }
}

async function testQueryById() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 插入测试数据
  const requirement = {
    id: 'test-008',
    title: 'queryById 测试需求',
    description: '这是 queryById 测试的描述内容',
    category: '功能',
    priority: '中',
    status: '待评估',
    difficulty: '中',
    tags: ['测试'],
    impact: {},
    affectedProjects: [],
    dependencies: [],
    createdAt: '2024-01-01 12:00:00',
    updatedAt: '2024-01-01 12:00:00',
    notes: '测试备注'
  };
  await adapter.insert(requirement);

  // 测试 queryById - 应该总是读取 description
  const result = await adapter.queryById('test-008');
  assert(result !== null, '应该能查询到需求');
  assert(result.id === 'test-008', 'ID 应该匹配');
  assert(result.title === 'queryById 测试需求', '标题应该匹配');
  assert(result.description === '这是 queryById 测试的描述内容', 'description 应该已读取');
  assert(result.category === '功能', '分类应该匹配');
  assert(result.priority === '中', '优先级应该匹配');
  assert(result.notes === '测试备注', '备注应该匹配');

  // 测试查询不存在的 ID
  const notFound = await adapter.queryById('non-existent-id');
  assert(notFound === null, '不存在的 ID 应该返回 null');
}

// ==================== 主测试函数 ====================

async function runAllTests() {
  console.log('\n🧪 开始 DatabaseStorageAdapter 单元测试\n');

  let passed = 0;
  let failed = 0;

  // 每次测试前清理
  await cleanup();

  // 运行测试
  if (await runTest('insert() 插入新需求并创建 Markdown 文件', testInsert)) passed++; else failed++;
  await cleanup();

  if (await runTest('update() 更新需求并更新 Markdown 文件', testUpdate)) passed++; else failed++;
  await cleanup();

  if (await runTest('update() description 未变化时不更新文件', testUpdateWithoutDescription)) passed++; else failed++;
  await cleanup();

  if (await runTest('delete() 删除需求和文件', testDelete)) passed++; else failed++;
  await cleanup();

  if (await runTest('loadAll(false) 不读取 description', testLoadAllWithoutDescription)) passed++; else failed++;
  await cleanup();

  if (await runTest('loadAll(true) 读取 description', testLoadAllWithDescription)) passed++; else failed++;
  await cleanup();

  if (await runTest('条件查询方法不读取 description', testQueryMethodsWithoutDescription)) passed++; else failed++;
  await cleanup();

  if (await runTest('queryById() 使用通用方法查询并读取 description', testQueryById)) passed++; else failed++;
  await cleanup();

  // 最终清理
  await cleanup();

  console.log(`\n📊 测试结果: ${passed} 通过, ${failed} 失败\n`);

  if (failed === 0) {
    console.log('🎉 所有测试通过！');
    process.exit(0);
  } else {
    console.log('❌ 部分测试失败');
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('❌ 测试执行失败:', error);
    process.exit(1);
  });
}

module.exports = { runAllTests };

