/**
 * 性能测试
 * 对比优化前后的性能差异
 */

const path = require('path');
const fs = require('fs-extra');
const RequirementsManager = require('../requirementsManager');
const DatabaseStorageAdapter = require('../storage/DatabaseStorageAdapter');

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

function formatTime(ms) {
  if (ms < 1000) {
    return `${ms.toFixed(2)}ms`;
  } else {
    return `${(ms / 1000).toFixed(2)}s`;
  }
}

// ==================== 测试用例 ====================

async function testAddRequirementPerformance() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_perf_add.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_perf_add_descriptions');
  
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
    const count = 50; // 测试添加 50 条需求
    const description = '这是一个测试描述内容，用于测试性能。'.repeat(10); // 较长的描述

    console.log(`\n📊 测试添加 ${count} 条需求的性能...`);

    // 测试优化后的性能（单条操作）
    const startTime = Date.now();
    for (let i = 0; i < count; i++) {
      await manager.addRequirement({
        title: `性能测试需求 ${i + 1}`,
        description: description,
        category: '功能',
        priority: '中'
      });
    }
    const optimizedTime = Date.now() - startTime;

    console.log(`优化后（单条操作）: ${formatTime(optimizedTime)}`);
    console.log(`平均每条: ${formatTime(optimizedTime / count)}`);

    // 验证数据
    const allReqs = await manager.getAllRequirements();
    assert(allReqs.length === count, `应该添加了 ${count} 条需求`);

    // 清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
  } catch (error) {
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
    throw error;
  }
}

async function testUpdateRequirementPerformance() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_perf_update.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_perf_update_descriptions');
  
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
    const count = 50; // 先创建 50 条需求
    const ids = [];

    // 先创建需求
    for (let i = 0; i < count; i++) {
      const req = await manager.addRequirement({
        title: `需求 ${i + 1}`,
        description: '原始描述',
        category: '功能',
        priority: '中'
      });
      ids.push(req.id);
    }

    console.log(`\n📊 测试更新 ${count} 条需求的性能...`);

    // 测试优化后的性能（单条操作）
    const startTime = Date.now();
    for (let i = 0; i < count; i++) {
      await manager.updateRequirement(ids[i], {
        title: `更新后的需求 ${i + 1}`,
        status: '进行中',
        description: '更新后的描述'
      });
    }
    const optimizedTime = Date.now() - startTime;

    console.log(`优化后（单条操作）: ${formatTime(optimizedTime)}`);
    console.log(`平均每条: ${formatTime(optimizedTime / count)}`);

    // 验证更新
    const allReqs = await manager.getAllRequirements();
    assert(allReqs[0].status === '进行中', '状态应该已更新');

    // 清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
  } catch (error) {
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
    throw error;
  }
}

async function testListQueryPerformance() {
  // 创建临时测试配置
  const testDbPath = path.join(__dirname, '../requirements/test_perf_list.db');
  const testDescriptionsDir = path.join(__dirname, '../requirements/test_perf_list_descriptions');
  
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
    const count = 100; // 创建 100 条需求
    const description = '这是一个测试描述内容，用于测试列表查询性能。'.repeat(20); // 很长的描述

    // 创建需求
    for (let i = 0; i < count; i++) {
      await manager.addRequirement({
        title: `列表查询测试需求 ${i + 1}`,
        description: description,
        category: '功能',
        priority: '中'
      });
    }

    console.log(`\n📊 测试列表查询 ${count} 条需求的性能...`);

    // 测试优化后的性能（不读取 description）
    const startTime1 = Date.now();
    const list1 = await manager.getAllRequirements(); // 不读取 description
    const optimizedTime1 = Date.now() - startTime1;

    console.log(`优化后（不读取 description）: ${formatTime(optimizedTime1)}`);
    assert(list1.length === count, `应该返回 ${count} 条需求`);
    assert(list1[0].description === '', 'description 应该为空（未读取）');

    // 测试读取 description 的性能
    const startTime2 = Date.now();
    const list2 = await manager.storage.loadAll(true); // 读取 description
    const optimizedTime2 = Date.now() - startTime2;

    console.log(`读取 description: ${formatTime(optimizedTime2)}`);
    assert(list2.requirements.length === count, `应该返回 ${count} 条需求`);
    assert(list2.requirements[0].description !== '', 'description 应该已读取');

    const speedup = ((optimizedTime2 - optimizedTime1) / optimizedTime2 * 100).toFixed(1);
    console.log(`性能提升: ${speedup}%`);

    // 清理
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
  } catch (error) {
    manager.storage.close();
    await fs.remove(testDbPath);
    await fs.remove(testDescriptionsDir);
    throw error;
  }
}

// ==================== 主测试函数 ====================

async function runAllTests() {
  console.log('\n🚀 开始性能测试\n');

  let passed = 0;
  let failed = 0;

  // 运行测试
  if (await runTest('添加需求性能测试', testAddRequirementPerformance)) passed++; else failed++;
  
  if (await runTest('更新需求性能测试', testUpdateRequirementPerformance)) passed++; else failed++;
  
  if (await runTest('列表查询性能测试', testListQueryPerformance)) passed++; else failed++;

  console.log(`\n📊 测试结果: ${passed} 通过, ${failed} 失败\n`);

  if (failed === 0) {
    console.log('🎉 所有性能测试通过！');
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

