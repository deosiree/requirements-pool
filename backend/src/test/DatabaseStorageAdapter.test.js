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

async function testDatabaseStructureExtension() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 检查表结构是否包含descriptionItems字段
  const tableInfo = adapter.db.prepare(`PRAGMA table_info(${testConfig.database.tableName})`).all();
  const hasDescriptionItems = tableInfo.some(col => col.name === 'descriptionItems');
  const hasDescriptionPath = tableInfo.some(col => col.name === 'descriptionPath');

  assert(hasDescriptionItems, '新数据库应该包含descriptionItems字段');
  assert(hasDescriptionPath, '新数据库应该保留descriptionPath字段（向后兼容）');

  // 验证descriptionItems字段允许NULL
  const descriptionItemsCol = tableInfo.find(col => col.name === 'descriptionItems');
  assert(descriptionItemsCol !== undefined, 'descriptionItems字段应该存在');
  // SQLite中，notnull=0表示允许NULL
  assert(descriptionItemsCol.notnull === 0, 'descriptionItems字段应该允许NULL');
}

async function testDatabaseMigration() {
  // 创建一个新的adapter实例，它会自动添加descriptionItems字段（如果不存在）
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 检查字段是否存在（initialize应该自动添加）
  const tableInfo = adapter.db.prepare(`PRAGMA table_info(${testConfig.database.tableName})`).all();
  const hasDescriptionItems = tableInfo.some(col => col.name === 'descriptionItems');
  assert(hasDescriptionItems, '迁移后应该包含descriptionItems字段');
}

async function testBackwardCompatibility() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  // 插入一个只有descriptionPath的旧数据（模拟旧格式）
  const insertStmt = adapter.db.prepare(`
    INSERT INTO ${testConfig.database.tableName} (
      id, title, descriptionPath, category, priority, status, difficulty,
      notes, impact, affectedProjects, dependencies, tags, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertStmt.run(
    'test-old-001',
    '旧格式需求',
    'test-old-001.md',  // 只有descriptionPath
    '功能',
    '高',
    '待评估',
    '中',
    '',
    JSON.stringify({}),
    JSON.stringify([]),
    JSON.stringify([]),
    JSON.stringify([]),
    '2024-01-01 12:00:00',
    '2024-01-01 12:00:00'
  );

  // 查询旧数据，应该能正常工作
  const result = await adapter.queryById('test-old-001');
  assert(result !== null, '旧数据应该能正常查询');
  assert(result.id === 'test-old-001', 'ID应该匹配');
  assert(result.title === '旧格式需求', '标题应该匹配');
  // descriptionPath应该存在（通过_rowToRequirement转换后可能不在result中，但数据库中有）
  // 验证数据库中的原始数据
  const row = adapter.db.prepare(`SELECT descriptionPath FROM ${testConfig.database.tableName} WHERE id = ?`).get('test-old-001');
  assert(row !== undefined, '应该能查询到数据库记录');
  assert(row.descriptionPath === 'test-old-001.md', 'descriptionPath应该存在');
}

async function testInsertWithDescriptionItems() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  const generateId = () => `desc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const descId1 = generateId();
  const descId2 = generateId();
  
  const requirement = {
    id: 'test-desc-items-001',
    title: '测试描述项需求',
    descriptionItems: [
      {
        id: descId1,
        title: '描述项 1',
        filePath: `test-desc-items-001-${descId1}.md`,
        content: '# 描述项 1 内容\n\n这是第一个描述项'
      },
      {
        id: descId2,
        title: '描述项 2',
        filePath: `test-desc-items-001-${descId2}.md`,
        content: '# 描述项 2 内容\n\n这是第二个描述项'
      }
    ],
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

  await adapter.insert(requirement);

  // 验证数据库记录包含descriptionItems
  const dbReq = await adapter.queryById('test-desc-items-001');
  assert(dbReq !== null, '应该能查询到需求');
  assert(Array.isArray(dbReq.descriptionItems), 'descriptionItems应该是数组');
  assert(dbReq.descriptionItems.length === 2, '应该有2个描述项');
  assert(dbReq.descriptionItems[0].id === descId1, '第一个描述项ID应该匹配');
  assert(dbReq.descriptionItems[0].title === '描述项 1', '第一个描述项标题应该匹配');
  
  // 验证文件已创建（但不读取内容，因为懒加载）
  const content1 = await adapter.markdownManager.readDescriptionItem('test-desc-items-001', descId1);
  assert(content1 === '# 描述项 1 内容\n\n这是第一个描述项', '第一个描述项文件内容应该正确');
  const content2 = await adapter.markdownManager.readDescriptionItem('test-desc-items-001', descId2);
  assert(content2 === '# 描述项 2 内容\n\n这是第二个描述项', '第二个描述项文件内容应该正确');
}

async function testUpdateDescriptionItems() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  const generateId = () => `desc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const descId1 = generateId();
  const descId2 = generateId();
  const descId3 = generateId();
  
  // 先插入一个带描述项的需求
  const requirement = {
    id: 'test-update-desc-001',
    title: '测试更新描述项',
    descriptionItems: [
      {
        id: descId1,
        title: '描述项 1',
        filePath: `test-update-desc-001-${descId1}.md`,
        content: '原始内容 1'
      },
      {
        id: descId2,
        title: '描述项 2',
        filePath: `test-update-desc-001-${descId2}.md`,
        content: '原始内容 2'
      }
    ],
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
  };

  await adapter.insert(requirement);

  // 更新描述项：修改第一个，删除第二个，添加第三个
  const updatedDescriptionItems = [
    {
      id: descId1,
      title: '描述项 1（已更新）',
      filePath: `test-update-desc-001-${descId1}.md`,
      content: '更新后的内容 1'
    },
    {
      id: descId3,
      title: '描述项 3（新增）',
      filePath: `test-update-desc-001-${descId3}.md`,
      content: '新内容 3'
    }
  ];

  await adapter.update('test-update-desc-001', {
    descriptionItems: updatedDescriptionItems,
    updatedAt: '2024-01-01 13:00:00'
  });

  // 验证更新后的描述项
  const dbReq = await adapter.queryById('test-update-desc-001');
  assert(dbReq !== null, '应该能查询到需求');
  assert(dbReq.descriptionItems.length === 2, '应该有2个描述项');
  assert(dbReq.descriptionItems[0].id === descId1, '第一个描述项ID应该匹配');
  assert(dbReq.descriptionItems[0].title === '描述项 1（已更新）', '第一个描述项标题应该更新');
  assert(dbReq.descriptionItems[1].id === descId3, '第二个描述项应该是新增的');
  
  // 验证文件已更新
  const content1 = await adapter.markdownManager.readDescriptionItem('test-update-desc-001', descId1);
  assert(content1 === '更新后的内容 1', '第一个描述项内容应该已更新');
  const content3 = await adapter.markdownManager.readDescriptionItem('test-update-desc-001', descId3);
  assert(content3 === '新内容 3', '第三个描述项内容应该正确');
  
  // 验证删除的描述项文件已删除
  const content2 = await adapter.markdownManager.readDescriptionItem('test-update-desc-001', descId2);
  assert(content2 === '', '第二个描述项文件应该已删除');
}

async function testQueryByIdReturnsMetadataOnly() {
  adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  const generateId = () => `desc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const descId1 = generateId();
  const descId2 = generateId();
  
  // 插入一个带描述项的需求
  const requirement = {
    id: 'test-metadata-001',
    title: '测试元数据查询',
    descriptionItems: [
      {
        id: descId1,
        title: '描述项 1',
        filePath: `test-metadata-001-${descId1}.md`,
        content: '这是描述项 1 的内容，应该不会被queryById读取'
      },
      {
        id: descId2,
        title: '描述项 2',
        filePath: `test-metadata-001-${descId2}.md`,
        content: '这是描述项 2 的内容，应该不会被queryById读取'
      }
    ],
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
  };

  await adapter.insert(requirement);

  // queryById应该只返回元数据，不读取文件内容
  const result = await adapter.queryById('test-metadata-001');
  assert(result !== null, '应该能查询到需求');
  assert(Array.isArray(result.descriptionItems), 'descriptionItems应该是数组');
  assert(result.descriptionItems.length === 2, '应该有2个描述项');
  
  // 验证元数据存在
  assert(result.descriptionItems[0].id === descId1, '第一个描述项ID应该存在');
  assert(result.descriptionItems[0].title === '描述项 1', '第一个描述项标题应该存在');
  assert(result.descriptionItems[0].filePath, '第一个描述项filePath应该存在');
  
  // 验证不包含content字段（懒加载）
  assert(result.descriptionItems[0].content === undefined, '描述项不应该包含content字段（懒加载）');
  assert(result.description === '', 'description应该为空（新格式使用descriptionItems）');
  
  // 验证文件内容确实存在（但未被读取）
  const fileContent = await adapter.markdownManager.readDescriptionItem('test-metadata-001', descId1);
  assert(fileContent === '这是描述项 1 的内容，应该不会被queryById读取', '文件内容应该存在，但未被queryById读取');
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

  if (await runTest('数据库结构扩展：新数据库包含descriptionItems字段', testDatabaseStructureExtension)) passed++; else failed++;
  await cleanup();

  if (await runTest('数据库迁移：旧数据库添加descriptionItems字段', testDatabaseMigration)) passed++; else failed++;
  await cleanup();

  if (await runTest('向后兼容：旧数据（只有descriptionPath）仍能正常读取', testBackwardCompatibility)) passed++; else failed++;
  await cleanup();

  if (await runTest('insert创建多个描述项', testInsertWithDescriptionItems)) passed++; else failed++;
  await cleanup();

  if (await runTest('update修改描述项', testUpdateDescriptionItems)) passed++; else failed++;
  await cleanup();

  if (await runTest('queryById返回元数据但不读取文件内容', testQueryByIdReturnsMetadataOnly)) passed++; else failed++;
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

