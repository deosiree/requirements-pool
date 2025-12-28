/**
 * 测试迁移后的功能
 * 验证数据库操作、Markdown 文件操作等
 */

const config = require('../config');
const DatabaseStorageAdapter = require('../storage/DatabaseStorageAdapter');
const MarkdownFileManager = require('../storage/MarkdownFileManager');
const RequirementsManager = require('../requirementsManager');

async function testMigration() {
  console.log('开始测试迁移后的功能...\n');

  try {
    // 1. 测试数据库初始化
    console.log('1. 测试数据库初始化...');
    const dbAdapter = new DatabaseStorageAdapter(config);
    await dbAdapter.initialize();
    console.log('✅ 数据库初始化成功\n');

    // 2. 测试 Markdown 文件管理器
    console.log('2. 测试 Markdown 文件管理器...');
    const markdownManager = new MarkdownFileManager(config.database.descriptionsDir);
    
    // 测试写入
    await markdownManager.writeDescription('test-001', '# 测试内容\n\n这是测试内容');
    console.log('✅ Markdown 文件写入成功');
    
    // 测试读取
    const content = await markdownManager.readDescription('test-001');
    if (content.includes('测试内容')) {
      console.log('✅ Markdown 文件读取成功');
    } else {
      throw new Error('读取内容不匹配');
    }
    
    // 测试更新
    await markdownManager.writeDescription('test-001', '# 更新后的内容');
    const updatedContent = await markdownManager.readDescription('test-001');
    if (updatedContent.includes('更新后的内容')) {
      console.log('✅ Markdown 文件更新成功');
    } else {
      throw new Error('更新内容不匹配');
    }
    console.log('');

    // 3. 测试 RequirementsManager
    console.log('3. 测试 RequirementsManager...');
    const manager = new RequirementsManager();
    
    // 测试添加需求
    const newReq = await manager.addRequirement({
      title: '测试需求',
      description: '# 测试需求描述\n\n这是一个测试需求',
      category: '功能',
      priority: '高',
      tags: ['测试']
    });
    console.log(`✅ 添加需求成功: ${newReq.id}`);
    
    // 测试查询需求
    const loadedReq = await manager.getRequirementById(newReq.id);
    if (loadedReq && loadedReq.title === '测试需求') {
      console.log('✅ 查询需求成功');
    } else {
      throw new Error('查询结果不匹配');
    }
    
    // 测试更新需求
    await manager.updateRequirement(newReq.id, {
      title: '更新后的测试需求',
      description: '# 更新后的描述'
    });
    const updatedReq = await manager.getRequirementById(newReq.id);
    if (updatedReq && updatedReq.title === '更新后的测试需求') {
      console.log('✅ 更新需求成功');
    } else {
      throw new Error('更新结果不匹配');
    }
    
    // 测试按状态查询
    const byStatus = await manager.getRequirementsByStatus('待评估');
    console.log(`✅ 按状态查询成功: 找到 ${byStatus.length} 条需求`);
    
    // 测试按优先级查询
    const byPriority = await manager.getRequirementsByPriority('高');
    console.log(`✅ 按优先级查询成功: 找到 ${byPriority.length} 条需求`);
    console.log('');

    // 4. 测试数据完整性
    console.log('4. 测试数据完整性...');
    const allData = await manager.getAllRequirements();
    console.log(`✅ 总需求数: ${allData.length}`);
    
    // 验证每个需求都有 description
    let hasDescription = 0;
    for (const req of allData) {
      if (req.description !== undefined) {
        hasDescription++;
      }
    }
    console.log(`✅ ${hasDescription}/${allData.length} 条需求包含 description`);
    console.log('');

    // 5. 清理测试数据
    console.log('5. 清理测试数据...');
    await manager.deleteRequirement(newReq.id);
    await markdownManager.deleteDescription('test-001');
    console.log('✅ 测试数据清理完成');
    console.log('');

    console.log('🎉 所有测试通过！');
    console.log('\n💡 提示：');
    console.log('   - 数据库文件: ' + config.database.path);
    console.log('   - Markdown 文件目录: ' + config.database.descriptionsDir);
    console.log('   - 可以在 config.js 中将 storageType 改为 \'database\' 来使用数据库存储');

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  testMigration()
    .then(() => {
      console.log('\n✅ 测试脚本执行完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ 测试脚本执行失败:', error);
      process.exit(1);
    });
}

module.exports = { testMigration };
























