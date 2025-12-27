/**
 * 数据迁移脚本
 * 将 requirements.json 数据迁移到 SQLite 数据库
 * 并将现有 description 生成 .md 文件
 */

const fs = require('fs-extra');
const path = require('path');
const config = require('../config');
const DatabaseStorageAdapter = require('../storage/DatabaseStorageAdapter');
const MarkdownFileManager = require('../storage/MarkdownFileManager');

async function migrateToDatabase() {
  console.log('开始数据迁移...');

  try {
    // 1. 备份原 JSON 文件
    const jsonPath = config.fileStorage.requirementsPath;
    const backupPath = `${jsonPath}.backup.${Date.now()}`;
    
    if (await fs.pathExists(jsonPath)) {
      await fs.copy(jsonPath, backupPath);
      console.log(`✅ 已备份原文件到: ${backupPath}`);
    } else {
      console.log('⚠️  原 JSON 文件不存在，跳过备份');
    }

    // 2. 读取 JSON 文件
    console.log('📖 读取 requirements.json...');
    const jsonData = await fs.readJson(jsonPath);
    
    if (!jsonData.requirements || !Array.isArray(jsonData.requirements)) {
      throw new Error('JSON 文件格式错误：缺少 requirements 数组');
    }

    console.log(`📊 找到 ${jsonData.requirements.length} 条需求`);

    // 3. 初始化数据库适配器
    console.log('🗄️  初始化数据库...');
    const dbAdapter = new DatabaseStorageAdapter(config);
    await dbAdapter.initialize();
    console.log('✅ 数据库初始化完成');

    // 4. 创建 Markdown 文件管理器
    const markdownManager = new MarkdownFileManager(config.database.descriptionsDir);

    // 5. 为每个需求生成 .md 文件
    console.log('📝 生成 Markdown 文件...');
    let successCount = 0;
    let errorCount = 0;

    for (const req of jsonData.requirements) {
      try {
        const description = req.description || '';
        await markdownManager.writeDescription(req.id, description);
        successCount++;
      } catch (error) {
        console.error(`❌ 生成文件失败 (${req.id}):`, error.message);
        errorCount++;
      }
    }

    console.log(`✅ 成功生成 ${successCount} 个 Markdown 文件`);
    if (errorCount > 0) {
      console.log(`⚠️  ${errorCount} 个文件生成失败`);
    }

    // 6. 准备数据库数据（添加 descriptionPath）
    const dbRequirements = jsonData.requirements.map(req => ({
      ...req,
      descriptionPath: markdownManager.getDescriptionPath(req.id)
    }));

    // 7. 保存到数据库
    console.log('💾 保存数据到数据库...');
    const dbData = {
      requirements: dbRequirements,
      metadata: jsonData.metadata || {
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        totalCount: dbRequirements.length
      }
    };

    await dbAdapter.saveAll(dbData);
    console.log('✅ 数据已保存到数据库');

    // 8. 验证数据完整性
    console.log('🔍 验证数据完整性...');
    // 验证时需要读取 description，显式传入 true
    const loadedData = await dbAdapter.loadAll(true);
    
    if (loadedData.requirements.length !== jsonData.requirements.length) {
      throw new Error(`数据数量不匹配：JSON ${jsonData.requirements.length} 条，数据库 ${loadedData.requirements.length} 条`);
    }

    // 验证每个需求
    let verifySuccess = 0;
    let verifyError = 0;

    for (const originalReq of jsonData.requirements) {
      const dbReq = loadedData.requirements.find(r => r.id === originalReq.id);
      if (!dbReq) {
        console.error(`❌ 需求 ${originalReq.id} 在数据库中不存在`);
        verifyError++;
        continue;
      }

      // 验证基本字段
      if (dbReq.title !== originalReq.title) {
        console.error(`❌ 需求 ${originalReq.id} 标题不匹配`);
        verifyError++;
        continue;
      }

      // 验证 Markdown 文件
      const mdContent = await markdownManager.readDescription(originalReq.id);
      if (mdContent !== (originalReq.description || '')) {
        console.error(`❌ 需求 ${originalReq.id} Markdown 内容不匹配`);
        verifyError++;
        continue;
      }

      verifySuccess++;
    }

    console.log(`✅ 验证完成：${verifySuccess} 条通过，${verifyError} 条失败`);

    if (verifyError === 0) {
      console.log('\n🎉 数据迁移成功完成！');
      console.log(`📊 迁移统计：`);
      console.log(`   - 需求数量: ${jsonData.requirements.length}`);
      console.log(`   - Markdown 文件: ${successCount}`);
      console.log(`   - 数据库记录: ${loadedData.requirements.length}`);
      console.log(`\n💡 提示：`);
      console.log(`   - 原文件已备份到: ${backupPath}`);
      console.log(`   - 数据库文件: ${config.database.path}`);
      console.log(`   - Markdown 文件目录: ${config.database.descriptionsDir}`);
      console.log(`   - 可以在 config.js 中将 storageType 改为 'database' 来使用数据库存储`);
    } else {
      throw new Error(`数据验证失败：${verifyError} 条需求验证不通过`);
    }

  } catch (error) {
    console.error('\n❌ 迁移失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  migrateToDatabase()
    .then(() => {
      console.log('\n✅ 迁移脚本执行完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ 迁移脚本执行失败:', error);
      process.exit(1);
    });
}

module.exports = { migrateToDatabase };






