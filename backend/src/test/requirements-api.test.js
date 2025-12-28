/**
 * 需求API测试
 * 测试描述项的懒加载API
 */

const path = require('path');
const fs = require('fs-extra');
const RequirementsManager = require('../requirementsManager');

// 使用临时测试数据库和目录
const TEST_DB_PATH = path.join(__dirname, '../requirements/test_api_requirements.db');
const TEST_DESCRIPTIONS_DIR = path.join(__dirname, '../requirements/test_api_descriptions');

const testConfig = {
  database: {
    path: TEST_DB_PATH,
    descriptionsDir: TEST_DESCRIPTIONS_DIR,
    tableName: 'requirements'
  }
};

// 需要从config获取，这里简化处理
process.env.NODE_ENV = 'test';

let manager;

// 清理测试环境
async function cleanup() {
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

async function testGetDescriptionContent() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: [
      {
        id: 'desc_001',
        title: '描述项 1',
        filePath: 'req_001-desc_001.md',
        content: '# 测试内容\n\n这是测试描述项内容'
      }
    ]
  });

  // 测试获取描述项内容
  const content = await manager.getDescriptionContent(requirement.id, 'desc_001');
  assert(content !== null, '应该能获取描述项内容');
  assert(content.id === 'desc_001', 'ID应该匹配');
  assert(content.title === '描述项 1', '标题应该匹配');
  assert(content.content === '# 测试内容\n\n这是测试描述项内容', '内容应该匹配');
}

async function testGetDescriptionContentNotFound() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: [
      {
        id: 'desc_001',
        title: '描述项 1',
        filePath: 'req_001-desc_001.md',
        content: '测试内容'
      }
    ]
  });

  // 测试获取不存在的描述项
  try {
    await manager.getDescriptionContent(requirement.id, 'non-existent');
    assert(false, '应该抛出错误');
  } catch (error) {
    assert(error.message.includes('不存在'), '应该返回描述项不存在的错误');
  }
}

async function testUpdateDescriptionContent() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: [
      {
        id: 'desc_001',
        title: '描述项 1',
        filePath: 'req_001-desc_001.md',
        content: '原始内容'
      }
    ]
  });

  // 更新描述项内容
  const updated = await manager.updateDescriptionContent(requirement.id, 'desc_001', '更新后的内容');
  assert(updated.content === '更新后的内容', '内容应该已更新');

  // 验证文件内容已更新
  const content = await manager.getDescriptionContent(requirement.id, 'desc_001');
  assert(content.content === '更新后的内容', '文件内容应该已更新');
}

async function testCreateDescriptionItem() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: []
  });

  // 新增描述项
  const newItem = await manager.createDescriptionItem(requirement.id, '新描述项', '新内容');
  assert(newItem !== null, '应该能创建描述项');
  assert(newItem.title === '新描述项', '标题应该匹配');
  assert(newItem.content === '新内容', '内容应该匹配');

  // 验证需求已更新
  const updatedReq = await manager.getRequirementById(requirement.id);
  assert(updatedReq.descriptionItems.length === 1, '应该有1个描述项');
  assert(updatedReq.descriptionItems[0].id === newItem.id, '描述项ID应该匹配');
}

async function testDeleteDescriptionItem() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求（至少2个描述项）
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: [
      {
        id: 'desc_001',
        title: '描述项 1',
        filePath: 'req_001-desc_001.md',
        content: '内容 1'
      },
      {
        id: 'desc_002',
        title: '描述项 2',
        filePath: 'req_001-desc_002.md',
        content: '内容 2'
      }
    ]
  });

  // 删除描述项
  await manager.deleteDescriptionItem(requirement.id, 'desc_001');

  // 验证描述项已删除
  const updatedReq = await manager.getRequirementById(requirement.id);
  assert(updatedReq.descriptionItems.length === 1, '应该只剩下1个描述项');
  assert(updatedReq.descriptionItems[0].id === 'desc_002', '应该保留desc_002');

  // 验证文件已删除
  try {
    await manager.getDescriptionContent(requirement.id, 'desc_001');
    assert(false, '应该抛出错误');
  } catch (error) {
    assert(error.message.includes('不存在'), '描述项应该不存在');
  }
}

async function testDeleteLastDescriptionItem() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求（只有1个描述项）
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: [
      {
        id: 'desc_001',
        title: '描述项 1',
        filePath: 'req_001-desc_001.md',
        content: '内容 1'
      }
    ]
  });

  // 尝试删除最后一个描述项（应该失败）
  try {
    await manager.deleteDescriptionItem(requirement.id, 'desc_001');
    assert(false, '应该抛出错误');
  } catch (error) {
    assert(error.message.includes('至少需要保留一个描述项'), '应该返回至少保留一个描述项的错误');
  }
}

async function testUpdateDescriptionMetadata() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: [
      {
        id: 'desc_001',
        title: '原始标题',
        filePath: 'req_001-desc_001.md',
        content: '这是描述项内容'
      }
    ]
  });

  // 更新描述项元数据（只更新标题）
  const updated = await manager.updateDescriptionMetadata(requirement.id, 'desc_001', '更新后的标题');
  assert(updated.title === '更新后的标题', '标题应该已更新');
  assert(updated.content === undefined, '不应该包含content字段');

  // 验证需求已更新
  const updatedReq = await manager.getRequirementById(requirement.id);
  assert(updatedReq.descriptionItems[0].title === '更新后的标题', '需求的描述项标题应该已更新');

  // 验证文件内容未改变
  const content = await manager.getDescriptionContent(requirement.id, 'desc_001');
  assert(content.content === '这是描述项内容', '文件内容不应该改变');
}

async function testUpdateDescriptionContentReusesMetadata() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: [
      {
        id: 'desc_001',
        title: '描述项 1',
        filePath: 'req_001-desc_001.md',
        content: '原始内容'
      }
    ]
  });

  // 更新描述项内容（应该复用updateDescriptionMetadata的验证逻辑）
  const updated = await manager.updateDescriptionContent(requirement.id, 'desc_001', '更新后的内容');
  assert(updated.content === '更新后的内容', '内容应该已更新');
  assert(updated.title === '描述项 1', '标题应该保持不变');

  // 验证文件内容已更新
  const content = await manager.getDescriptionContent(requirement.id, 'desc_001');
  assert(content.content === '更新后的内容', '文件内容应该已更新');
}

async function testGetDescriptionMetadata() {
  await cleanup();
  manager = new RequirementsManager();
  await manager.storage.initialize();

  // 创建测试需求
  const requirement = await manager.addRequirement({
    title: '测试需求',
    descriptionItems: [
      {
        id: 'desc_001',
        title: '描述项 1',
        filePath: 'req_001-desc_001.md',
        content: '# 测试内容\n\n这是测试描述项内容'
      }
    ]
  });

  // 测试获取描述项元数据（不读取内容）
  const metadata = await manager.getDescriptionMetadata(requirement.id, 'desc_001');
  assert(metadata !== null, '应该能获取描述项元数据');
  assert(metadata.id === 'desc_001', 'ID应该匹配');
  assert(metadata.title === '描述项 1', '标题应该匹配');
  assert(metadata.filePath === 'req_001-desc_001.md', 'filePath应该匹配');
  assert(metadata.content === undefined, '不应该包含content字段');

  // 更新描述项标题
  await manager.updateRequirement(requirement.id, {
    descriptionItems: [
      {
        id: 'desc_001',
        title: '更新后的标题',
        filePath: 'req_001-desc_001.md'
      }
    ]
  });

  // 再次获取元数据，应该看到更新后的标题
  const updatedMetadata = await manager.getDescriptionMetadata(requirement.id, 'desc_001');
  assert(updatedMetadata.title === '更新后的标题', '标题应该已更新');
  assert(updatedMetadata.content === undefined, '仍然不应该包含content字段');
}

// ==================== 运行所有测试 ====================

async function runAllTests() {
  console.log('开始运行需求API测试...\n');

  const tests = [
    ['GET描述项内容', testGetDescriptionContent],
    ['GET不存在的描述项', testGetDescriptionContentNotFound],
    ['GET描述项元数据（不读取内容）', testGetDescriptionMetadata],
    ['PUT更新描述项元数据', testUpdateDescriptionMetadata],
    ['PUT更新描述项内容（复用元数据验证）', testUpdateDescriptionContentReusesMetadata],
    ['PUT更新描述项内容', testUpdateDescriptionContent],
    ['POST新增描述项', testCreateDescriptionItem],
    ['DELETE删除描述项', testDeleteDescriptionItem],
    ['DELETE删除最后一个描述项（边界情况）', testDeleteLastDescriptionItem]
  ];

  let passed = 0;
  let failed = 0;

  for (const [name, testFn] of tests) {
    const result = await runTest(name, testFn);
    if (result) {
      passed++;
    } else {
      failed++;
    }
    // 每个测试后清理
    await cleanup();
  }

  console.log(`\n测试完成: ${passed} 通过, ${failed} 失败`);

  // 最终清理
  await cleanup();

  if (failed > 0) {
    process.exit(1);
  }
}

// 如果直接运行此文件，执行测试
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('测试运行失败:', error);
    process.exit(1);
  });
}

module.exports = { runAllTests };

