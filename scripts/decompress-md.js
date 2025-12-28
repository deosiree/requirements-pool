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

async function decompressMdFiles() {
  try {
    console.log('开始解压 MD 文件...');
    
    if (!await fs.pathExists(ZIP_FILE)) {
      console.log(`Zip 文件不存在: ${ZIP_FILE}`);
      console.log('跳过解压（可能是首次提交）');
      return;
    }

    console.log('1. 读取压缩文件...');
    const zip = new AdmZip(ZIP_FILE);
    const zipEntries = zip.getEntries();
    
    if (zipEntries.length === 0) {
      console.log('压缩文件为空');
      return;
    }

    console.log(`   找到 ${zipEntries.length} 个文件`);

    console.log('2. 解压文件...');
    await fs.ensureDir(DESCRIPTIONS_DIR);
    
    let extractedCount = 0;
    for (const entry of zipEntries) {
      if (!entry.isDirectory && entry.entryName.endsWith('.md')) {
        const filePath = path.join(DESCRIPTIONS_DIR, entry.entryName);
        const content = entry.getData().toString('utf-8');
        await fs.writeFile(filePath, content, 'utf-8');
        extractedCount++;
      }
    }

    console.log(`   已解压 ${extractedCount} 个 MD 文件`);
    console.log('解压完成！');
    console.log('注意: 快照文件将在首次读取时自动生成');
  } catch (error) {
    console.error('解压失败:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  decompressMdFiles();
}

module.exports = { decompressMdFiles };

