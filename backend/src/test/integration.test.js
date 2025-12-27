/**
 * 集成测试
 * 测试完整的 CRUD 流程和 API 端点
 */

const path = require('path');
const fs = require('fs-extra');
const http = require('http');
const RequirementsManager = require('../requirementsManager');
const DatabaseStorageAdapter = require('../storage/DatabaseStorageAdapter');

const BASE_URL = 'http://localhost:3000';
const API_BASE = `${BASE_URL}/api/requirements`;

// 测试工具函数
function assert(condition, message) {
  if (!condition) {
    throw new Error(`断言失败: ${message}`);
  }
}

function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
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

async function testCompleteCRUD() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_integration.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_integration_descriptions');
  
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

  try {
    // 1. 创建需求
    const req1 = await manager.addRequirement({
      title: '集成测试需求1',
      description: '这是第一个测试需求',
      category: '功能',
      priority: '高',
      status: '待评估'
    });

    assert(req1.id !== undefined, '应该生成 ID');
    assert(req1.title === '集成测试需求1', '标题应该匹配');

    // 2. 查询所有需求
    const allReqs = await manager.getAllRequirements();
    assert(allReqs.length === 1, '应该只有 1 条需求');
    assert(allReqs[0].id === req1.id, 'ID 应该匹配');

    // 3. 根据 ID 查询
    const detail = await manager.getRequirementById(req1.id);
    assert(detail !== null, '应该能查询到需求');
    assert(detail.title === '集成测试需求1', '标题应该匹配');
    assert(detail.description === '这是第一个测试需求', '描述应该匹配');

    // 4. 更新需求
    const updated = await manager.updateRequirement(req1.id, {
      title: '更新后的标题',
      status: '进行中',
      description: '更新后的描述'
    });

    assert(updated.title === '更新后的标题', '标题应该已更新');
    assert(updated.status === '进行中', '状态应该已更新');

    // 5. 验证更新后的数据
    const updatedDetail = await manager.getRequirementById(req1.id);
    assert(updatedDetail.title === '更新后的标题', '数据库中的标题应该已更新');
    assert(updatedDetail.description === '更新后的描述', '文件中的描述应该已更新');

    // 6. 创建第二个需求
    const req2 = await manager.addRequirement({
      title: '集成测试需求2',
      description: '这是第二个测试需求',
      category: '功能',
      priority: '中'
    });

    const allReqs2 = await manager.getAllRequirements();
    assert(allReqs2.length === 2, '应该现在有 2 条需求');

    // 7. 删除第一个需求
    const deleted = await manager.deleteRequirement(req1.id);
    assert(deleted === true, '删除应该返回 true');

    // 8. 验证删除
    const allReqs3 = await manager.getAllRequirements();
    assert(allReqs3.length === 1, '删除后应该只有 1 条需求');
    assert(allReqs3[0].id === req2.id, '剩余的需求应该是第二个');

    const deletedDetail = await manager.getRequirementById(req1.id);
    assert(deletedDetail === null, '已删除的需求应该查询不到');

    // 清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
  } catch (error) {
    // 确保清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
    throw error;
  }
}

async function testDataConsistency() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_consistency.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_consistency_descriptions');
  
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

  try {
    // 创建需求
    const req = await manager.addRequirement({
      title: '一致性测试需求',
      description: '测试数据库和文件的一致性',
      category: '功能',
      priority: '高'
    });

    // 验证数据库和文件的一致性
    const dbReq = await manager.storage.queryById(req.id);
    assert(dbReq !== null, '数据库应该存在记录');
    assert(dbReq.title === '一致性测试需求', '数据库标题应该匹配');

    const fileContent = await manager.storage.readDescription(req.id);
    assert(fileContent === '测试数据库和文件的一致性', '文件内容应该匹配');

    // 更新需求
    await manager.updateRequirement(req.id, {
      title: '更新后的标题',
      description: '更新后的描述'
    });

    // 再次验证一致性
    const updatedDbReq = await manager.storage.queryById(req.id);
    assert(updatedDbReq.title === '更新后的标题', '数据库标题应该已更新');

    const updatedFileContent = await manager.storage.readDescription(req.id);
    assert(updatedFileContent === '更新后的描述', '文件内容应该已更新');

    // 清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
  } catch (error) {
    // 确保清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
    throw error;
  }
}

// ==================== 主测试函数 ====================

async function runAllTests() {
  console.log('\n🧪 开始集成测试\n');

  let passed = 0;
  let failed = 0;

  // 运行测试
  if (await runTest('完整的 CRUD 流程（创建 → 查询 → 更新 → 删除）', testCompleteCRUD)) passed++; else failed++;
  
  if (await runTest('数据一致性验证（数据库和文件同步）', testDataConsistency)) passed++; else failed++;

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

