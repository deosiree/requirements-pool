/**
 * 测试重构后的 queryById 方法
 * 验证使用通用方法 _queryRequirements 后功能正常
 */

const path = require('path');
const fs = require('fs-extra');
const DatabaseStorageAdapter = require('../storage/DatabaseStorageAdapter');

const TEST_DB_PATH = path.join(__dirname, '../requirements/test_queryById.db');
const TEST_DESCRIPTIONS_DIR = path.join(__dirname, '../requirements/test_queryById_descriptions');

const testConfig = {
  database: {
    path: TEST_DB_PATH,
    descriptionsDir: TEST_DESCRIPTIONS_DIR,
    tableName: 'requirements'
  }
};

async function testQueryByIdRefactor() {
  console.log('\n🧪 测试重构后的 queryById 方法\n');

  // 清理
  if (await fs.pathExists(TEST_DB_PATH)) {
    await fs.remove(TEST_DB_PATH);
  }
  if (await fs.pathExists(TEST_DESCRIPTIONS_DIR)) {
    await fs.remove(TEST_DESCRIPTIONS_DIR);
  }

  const adapter = new DatabaseStorageAdapter(testConfig);
  await adapter.initialize();

  try {
    // 1. 插入测试数据
    console.log('1. 插入测试需求...');
    const requirement = {
      id: 'refactor-test-001',
      title: '重构测试需求',
      description: '这是用于测试 queryById 重构的描述内容',
      category: '功能',
      priority: '高',
      status: '待评估',
      difficulty: '中',
      tags: ['测试', '重构'],
      impact: { performance: '高' },
      affectedProjects: ['项目A'],
      dependencies: [],
      createdAt: '2024-01-01 12:00:00',
      updatedAt: '2024-01-01 12:00:00',
      notes: '测试备注'
    };

    await adapter.insert(requirement);
    console.log('   ✅ 插入成功');

    // 2. 测试 queryById - 应该能查询到并读取 description
    console.log('\n2. 测试 queryById 查询...');
    const result = await adapter.queryById('refactor-test-001');
    
    if (!result) {
      throw new Error('❌ queryById 返回 null，应该能查询到需求');
    }

    // 验证所有字段
    const checks = [
      ['ID', result.id === 'refactor-test-001'],
      ['标题', result.title === '重构测试需求'],
      ['描述', result.description === '这是用于测试 queryById 重构的描述内容'],
      ['分类', result.category === '功能'],
      ['优先级', result.priority === '高'],
      ['状态', result.status === '待评估'],
      ['备注', result.notes === '测试备注']
    ];

    let allPassed = true;
    for (const [field, check] of checks) {
      if (check) {
        console.log(`   ✅ ${field} 匹配`);
      } else {
        console.log(`   ❌ ${field} 不匹配: 期望值存在但实际值不匹配`);
        allPassed = false;
      }
    }

    if (!allPassed) {
      throw new Error('部分字段验证失败');
    }

    // 3. 测试查询不存在的 ID
    console.log('\n3. 测试查询不存在的 ID...');
    const notFound = await adapter.queryById('non-existent-id');
    if (notFound !== null) {
      throw new Error('❌ 查询不存在的 ID 应该返回 null');
    }
    console.log('   ✅ 正确返回 null');

    // 4. 验证使用通用方法（通过检查是否包含 description）
    console.log('\n4. 验证使用通用方法...');
    if (result.description && result.description.length > 0) {
      console.log('   ✅ description 已读取（说明使用了通用方法，includeDescription=true）');
    } else {
      throw new Error('❌ description 未读取，可能未使用通用方法');
    }

    console.log('\n🎉 所有测试通过！queryById 重构成功！\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    throw error;
  } finally {
    // 清理
    adapter.close();
    if (await fs.pathExists(TEST_DB_PATH)) {
      await fs.remove(TEST_DB_PATH);
    }
    if (await fs.pathExists(TEST_DESCRIPTIONS_DIR)) {
      await fs.remove(TEST_DESCRIPTIONS_DIR);
    }
  }
}

// 运行测试
if (require.main === module) {
  testQueryByIdRefactor()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('测试执行失败:', error);
      process.exit(1);
    });
}

module.exports = { testQueryByIdRefactor };

