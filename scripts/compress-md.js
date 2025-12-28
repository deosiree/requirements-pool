const fs = require('fs-extra');
const path = require('path');

let AdmZip;
try {
  AdmZip = require('adm-zip');
} catch (e) {
  const backendNodeModules = path.join(__dirname, '..', 'backend', 'node_modules', 'adm-zip');
  if (fs.existsSync(backendNodeModules)) {
    AdmZip = require(backendNodeModules);
  } else {
    console.error('错误: 未找到 adm-zip 模块');
    console.error('请运行: cd backend && npm install adm-zip');
    process.exit(1);
  }
}

const DESCRIPTIONS_DIR = path.join(__dirname, '..', 'backend', 'src', 'requirements', 'descriptions');
const ZIP_FILE = path.join(DESCRIPTIONS_DIR, 'requirements-md.zip');

async function compressMdFiles() {
  try {
    console.log('开始压缩 MD 文件...');
    
    if (!await fs.pathExists(DESCRIPTIONS_DIR)) {
      console.log(`目录不存在: ${DESCRIPTIONS_DIR}`);
      return;
    }

    console.log('1. 清理快照文件...');
    const files = await fs.readdir(DESCRIPTIONS_DIR);
    let snapshotCount = 0;
    
    for (const file of files) {
      if (file.endsWith('.snapshot.md')) {
        const filePath = path.join(DESCRIPTIONS_DIR, file);
        try {
          await fs.remove(filePath);
          snapshotCount++;
        } catch (error) {
          console.warn(`警告: 无法删除快照文件 ${file}:`, error.message);
        }
      }
    }
    console.log(`   已清理 ${snapshotCount} 个快照文件`);

    console.log('2. 扫描主 MD 文件...');
    const mdFiles = [];
    for (const file of files) {
      if (file.endsWith('.md') && !file.endsWith('.snapshot.md') && !file.match(/\.tmp\.\d+\.md$/)) {
        const filePath = path.join(DESCRIPTIONS_DIR, file);
        const stats = await fs.stat(filePath);
        if (stats.isFile()) {
          mdFiles.push(file);
        }
      }
    }
    console.log(`   找到 ${mdFiles.length} 个主 MD 文件`);

    if (mdFiles.length === 0) {
      console.log('没有找到需要压缩的 MD 文件');
      if (await fs.pathExists(ZIP_FILE)) {
        await fs.remove(ZIP_FILE);
        console.log('已删除空的 zip 文件');
      }
      return;
    }

    console.log('3. 创建压缩文件...');
    const zip = new AdmZip();
    
    for (const file of mdFiles) {
      const filePath = path.join(DESCRIPTIONS_DIR, file);
      const content = await fs.readFile(filePath, 'utf-8');
      zip.addFile(file, Buffer.from(content, 'utf-8'));
    }

    await fs.ensureDir(path.dirname(ZIP_FILE));
    zip.writeZip(ZIP_FILE);
    
    const zipStats = await fs.stat(ZIP_FILE);
    console.log(`   压缩完成: ${ZIP_FILE}`);
    console.log(`   文件大小: ${(zipStats.size / 1024).toFixed(2)} KB`);
    console.log(`   包含文件数: ${mdFiles.length}`);
    
    console.log('压缩完成！');
  } catch (error) {
    console.error('压缩失败:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  compressMdFiles();
}

module.exports = { compressMdFiles };

