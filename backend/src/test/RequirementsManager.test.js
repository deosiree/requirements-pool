/**
 * RequirementsManager 单元测试
 * 测试数据库和文件存储的不同行为
 */

const path = require('path');
const fs = require('fs-extra');
const RequirementsManager = require('../requirementsManager');
const DatabaseStorageAdapter = require('../storage/DatabaseStorageAdapter');
const FileStorageAdapter = require('../storage/FileStorageAdapter');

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

async function testDatabaseStorageUsesSingleOperations() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_rm_db.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_rm_descriptions');
  
  // 清理
  if (await fs.pathExists(testDbPath)) {
    await fs.remove(testDbPath);
  }
  if (await fs.pathExists(testDescriptionsDir)) {
    await fs.remove(testDescriptionsDir);
  }

  const testConfig = {
    database: {
      path: testDbPath,
      descriptionsDir: testDescriptionsDir,
      tableName: 'requirements'
    }
  };

  // 直接创建使用数据库存储的 RequirementsManager
  const storage = new DatabaseStorageAdapter(testConfig);
  const manager = new RequirementsManager();
  manager.storage = storage; // 替换存储适配器
  await manager.storage.initialize();

    // 测试添加需求 - 应该使用 insert() 方法
    const newReq = await manager.addRequirement({
      title: '测试需求',
      description: '测试描述',
      category: '功能',
      priority: '高'
    });

    assert(newReq.id !== undefined, '应该生成 ID');
    assert(newReq.title === '测试需求', '标题应该匹配');
    assert(newReq.description === '测试描述', '描述应该匹配');

    // 验证数据已保存
    const allReqs = await manager.getAllRequirements();
    assert(allReqs.length === 1, '应该只有 1 条需求');
    assert(allReqs[0].id === newReq.id, 'ID 应该匹配');

    // 测试更新需求 - 应该使用 update() 方法
    const updated = await manager.updateRequirement(newReq.id, {
      title: '更新后的标题',
      status: '进行中'
    });

    assert(updated.title === '更新后的标题', '标题应该已更新');
    assert(updated.status === '进行中', '状态应该已更新');

    // 测试删除需求 - 应该使用 delete() 方法
    const deleted = await manager.deleteRequirement(newReq.id);
    assert(deleted === true, '删除应该返回 true');

    const allReqsAfterDelete = await manager.getAllRequirements();
    assert(allReqsAfterDelete.length === 0, '删除后应该没有需求');

    // 清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
}

async function testFileStorageUsesBulkOperations() {
  // 创建临时测试配置
  const testJsonPath = path.join(__dirname, '../requirements/test_rm_file.json');
  const testJsonDir = path.dirname(testJsonPath);
  
  // 清理
  if (await fs.pathExists(testJsonPath)) {
    await fs.remove(testJsonPath);
  }

  const testConfig = {
    fileStorage: {
      requirementsPath: testJsonPath,
      requirementsDir: testJsonDir
    }
  };

  // 直接创建使用文件存储的 RequirementsManager
  const storage = new FileStorageAdapter(testConfig);
  const manager = new RequirementsManager();
  manager.storage = storage; // 替换存储适配器
  await manager.storage.initialize();

    // 测试添加需求 - 应该使用 loadAll() + saveAll()
    const newReq = await manager.addRequirement({
      title: '文件存储测试',
      description: '文件存储描述',
      category: '功能',
      priority: '中'
    });

    assert(newReq.id !== undefined, '应该生成 ID');
    assert(newReq.title === '文件存储测试', '标题应该匹配');

    // 验证数据已保存
    const allReqs = await manager.getAllRequirements();
    assert(allReqs.length === 1, '应该只有 1 条需求');

    // 测试更新需求 - 应该使用 loadAll() + saveAll()
    const updated = await manager.updateRequirement(newReq.id, {
      title: '更新后的文件存储标题'
    });

    assert(updated.title === '更新后的文件存储标题', '标题应该已更新');

    // 测试删除需求 - 应该使用 loadAll() + saveAll()
    const deleted = await manager.deleteRequirement(newReq.id);
    assert(deleted === true, '删除应该返回 true');

    // 清理
    await fs.remove(testJsonPath);
}

async function testGetAllRequirementsDoesNotLoadDescription() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_rm_db2.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_rm_descriptions2');
  
  // 清理
  if (await fs.pathExists(testDbPath)) {
    await fs.remove(testDbPath);
  }
  if (await fs.pathExists(testDescriptionsDir)) {
    await fs.remove(testDescriptionsDir);
  }

  const testConfig = {
    database: {
      path: testDbPath,
      descriptionsDir: testDescriptionsDir,
      tableName: 'requirements'
    }
  };

  // 直接创建使用数据库存储的 RequirementsManager
  const storage = new DatabaseStorageAdapter(testConfig);
  const manager = new RequirementsManager();
  manager.storage = storage; // 替换存储适配器
  await manager.storage.initialize();

    // 添加几条需求，包含 description
    await manager.addRequirement({
      title: '需求1',
      description: '这是一个很长的描述内容，用于测试列表查询时不读取文件',
      category: '功能',
      priority: '高'
    });

    await manager.addRequirement({
      title: '需求2',
      description: '另一个很长的描述内容',
      category: '功能',
      priority: '中'
    });

    // 测试 getAllRequirements() - 应该不读取 description
    const allReqs = await manager.getAllRequirements();
    assert(allReqs.length === 2, '应该返回 2 条需求');
    
    // 验证 description 为空（因为未读取）
    assert(allReqs[0].description === '', 'description 应该为空字符串（未读取文件）');
    assert(allReqs[1].description === '', 'description 应该为空字符串（未读取文件）');

    // 但是通过 getRequirementById() 应该能读取到 description
    const detail = await manager.getRequirementById(allReqs[0].id);
    assert(detail.description !== '', '详情查询应该读取 description');

    // 清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
}

// ==================== 批量删除测试 ====================

async function testBatchDeleteRequirementsDatabaseStorage() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_batch_delete_db.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_batch_delete_descriptions');
  
  // 清理
  if (await fs.pathExists(testDbPath)) {
    await fs.remove(testDbPath);
  }
  if (await fs.pathExists(testDescriptionsDir)) {
    await fs.remove(testDescriptionsDir);
  }

  const testConfig = {
    database: {
      path: testDbPath,
      descriptionsDir: testDescriptionsDir,
      tableName: 'requirements'
    }
  };

  const storage = new DatabaseStorageAdapter(testConfig);
  const manager = new RequirementsManager();
  manager.storage = storage;
  await manager.storage.initialize();

  // 创建多个测试需求
  const req1 = await manager.addRequirement({ title: '需求1', category: '功能' });
  const req2 = await manager.addRequirement({ title: '需求2', category: '功能' });
  const req3 = await manager.addRequirement({ title: '需求3', category: '功能' });

  // 批量删除部分需求
  const result = await manager.deleteRequirements([req1.id, req3.id]);

  assert(result.deletedCount === 2, '应该删除2条需求');
  assert(result.failedIds.length === 0, '不应该有失败的ID');
  assert(result.totalRequested === 2, '请求总数应该是2');

  // 验证删除成功，其他需求保留
  const allReqs = await manager.getAllRequirements();
  assert(allReqs.length === 1, '应该只剩下1条需求');
  assert(allReqs[0].id === req2.id, '应该保留req2');

  // 清理
  manager.storage.close();
  await fs.remove(testDbPath);
  await fs.remove(testDescriptionsDir);
}

async function testBatchDeleteRequirementsFileStorage() {
  // 创建临时测试配置
  const testJsonPath = path.join(__dirname, '../requirements/test_batch_delete_file.json');
  const testJsonDir = path.dirname(testJsonPath);
  
  // 清理
  if (await fs.pathExists(testJsonPath)) {
    await fs.remove(testJsonPath);
  }

  const testConfig = {
    fileStorage: {
      requirementsPath: testJsonPath,
      requirementsDir: testJsonDir
    }
  };

  const storage = new FileStorageAdapter(testConfig);
  const manager = new RequirementsManager();
  manager.storage = storage;
  await manager.storage.initialize();

  // 创建多个测试需求
  const req1 = await manager.addRequirement({ title: '需求1', category: '功能' });
  const req2 = await manager.addRequirement({ title: '需求2', category: '功能' });
  const req3 = await manager.addRequirement({ title: '需求3', category: '功能' });

  // 批量删除部分需求
  const result = await manager.deleteRequirements([req1.id, req3.id]);

  assert(result.deletedCount === 2, '应该删除2条需求');
  assert(result.failedIds.length === 0, '不应该有失败的ID');
  assert(result.totalRequested === 2, '请求总数应该是2');

  // 验证删除成功，其他需求保留
  const allReqs = await manager.getAllRequirements();
  assert(allReqs.length === 1, '应该只剩下1条需求');
  assert(allReqs[0].id === req2.id, '应该保留req2');

  // 清理
  await fs.remove(testJsonPath);
}

async function testBatchDeleteEmptyArray() {
  const manager = new RequirementsManager();
  await manager.storage.initialize();

  // 测试空数组
  const result = await manager.deleteRequirements([]);

  assert(result.deletedCount === 0, '删除数量应该是0');
  assert(result.failedIds.length === 0, '失败ID数量应该是0');
  assert(result.totalRequested === 0, '请求总数应该是0');
}

async function testBatchDeleteNonExistentIds() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_batch_delete_nonexistent.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_batch_delete_nonexistent_descriptions');
  
  // 清理
  if (await fs.pathExists(testDbPath)) {
    await fs.remove(testDbPath);
  }
  if (await fs.pathExists(testDescriptionsDir)) {
    await fs.remove(testDescriptionsDir);
  }

  const testConfig = {
    database: {
      path: testDbPath,
      descriptionsDir: testDescriptionsDir,
      tableName: 'requirements'
    }
  };

  const storage = new DatabaseStorageAdapter(testConfig);
  const manager = new RequirementsManager();
  manager.storage = storage;
  await manager.storage.initialize();

  // 创建一个测试需求
  const req1 = await manager.addRequirement({ title: '需求1', category: '功能' });

  // 批量删除：包含存在的ID和不存在的ID
  const result = await manager.deleteRequirements([req1.id, 'non-existent-id-1', 'non-existent-id-2']);

  assert(result.deletedCount === 1, '应该删除1条需求');
  assert(result.failedIds.length === 2, '应该有2个失败的ID');
  assert(result.totalRequested === 3, '请求总数应该是3');

  // 验证存在的需求已删除
  const allReqs = await manager.getAllRequirements();
  assert(allReqs.length === 0, '应该没有需求了');

  // 清理
  manager.storage.close();
  await fs.remove(testDbPath);
  await fs.remove(testDescriptionsDir);
}

async function testBatchDeleteAllRequirements() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_batch_delete_all.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_batch_delete_all_descriptions');
  
  // 清理
  if (await fs.pathExists(testDbPath)) {
    await fs.remove(testDbPath);
  }
  if (await fs.pathExists(testDescriptionsDir)) {
    await fs.remove(testDescriptionsDir);
  }

  const testConfig = {
    database: {
      path: testDbPath,
      descriptionsDir: testDescriptionsDir,
      tableName: 'requirements'
    }
  };

  const storage = new DatabaseStorageAdapter(testConfig);
  const manager = new RequirementsManager();
  manager.storage = storage;
  await manager.storage.initialize();

  // 创建多个测试需求
  const req1 = await manager.addRequirement({ title: '需求1', category: '功能' });
  const req2 = await manager.addRequirement({ title: '需求2', category: '功能' });
  const req3 = await manager.addRequirement({ title: '需求3', category: '功能' });

  // 批量删除所有需求
  const result = await manager.deleteRequirements([req1.id, req2.id, req3.id]);

  assert(result.deletedCount === 3, '应该删除3条需求');
  assert(result.failedIds.length === 0, '不应该有失败的ID');
  assert(result.totalRequested === 3, '请求总数应该是3');

  // 验证所有需求已删除
  const allReqs = await manager.getAllRequirements();
  assert(allReqs.length === 0, '应该没有需求了');

  // 清理
  manager.storage.close();
  await fs.remove(testDbPath);
  await fs.remove(testDescriptionsDir);
}

// ==================== 主测试函数 ====================

async function runAllTests() {
  console.log('\n🧪 开始 RequirementsManager 单元测试\n');

  let passed = 0;
  let failed = 0;

  // 运行测试
  if (await runTest('数据库存储使用单条操作（insert/update/delete）', testDatabaseStorageUsesSingleOperations)) passed++; else failed++;
  
  if (await runTest('文件存储使用全量操作（loadAll/saveAll）', testFileStorageUsesBulkOperations)) passed++; else failed++;
  
  if (await runTest('getAllRequirements() 数据库存储不读取 description', testGetAllRequirementsDoesNotLoadDescription)) passed++; else failed++;

  // 批量删除测试
  if (await runTest('批量删除需求（数据库存储）', testBatchDeleteRequirementsDatabaseStorage)) passed++; else failed++;
  if (await runTest('批量删除需求（文件存储）', testBatchDeleteRequirementsFileStorage)) passed++; else failed++;
  if (await runTest('批量删除空数组', testBatchDeleteEmptyArray)) passed++; else failed++;
  if (await runTest('批量删除不存在的ID', testBatchDeleteNonExistentIds)) passed++; else failed++;
  if (await runTest('批量删除所有需求', testBatchDeleteAllRequirements)) passed++; else failed++;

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

