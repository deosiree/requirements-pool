const fs = require('fs-extra');
const path = require('path');
const { execSync } = require('child_process');

const HOOKS_DIR = path.join(__dirname, '..', '.git', 'hooks');
const SCRIPTS_DIR = path.join(__dirname);

const hooks = [
  {
    name: 'pre-commit',
    content: `#!/bin/sh

node scripts/compress-md.js

if [ $? -ne 0 ]; then
  echo "压缩 MD 文件失败，提交已取消"
  exit 1
fi

git add backend/src/requirements/descriptions/requirements-md.zip 2>/dev/null || true

exit 0
`
  },
  {
    name: 'post-merge',
    content: `#!/bin/sh

node scripts/decompress-md.js

exit 0
`
  },
  {
    name: 'post-checkout',
    content: `#!/bin/sh

node scripts/decompress-md.js

exit 0
`
  }
];

function checkDependencies() {
  console.log('检查依赖...');
  
  let admZipFound = false;
  try {
    require('adm-zip');
    admZipFound = true;
  } catch (e) {
    const backendNodeModules = path.join(__dirname, '..', 'backend', 'node_modules', 'adm-zip');
    if (fs.existsSync(backendNodeModules)) {
      admZipFound = true;
    }
  }
  
  if (!admZipFound) {
    console.warn('\n⚠️  警告: 未找到 adm-zip 模块');
    console.warn('请先安装依赖:');
    console.warn('  cd backend');
    console.warn('  npm install adm-zip');
    console.warn('\n安装依赖后，hooks 才能正常工作。\n');
  } else {
    console.log('  ✓ adm-zip 已安装');
  }
}

function installHooks() {
  console.log('安装 Git Hooks...');
  
  checkDependencies();
  
  if (!fs.existsSync(HOOKS_DIR)) {
    console.error(`错误: Git hooks 目录不存在: ${HOOKS_DIR}`);
    console.error('请确保当前目录是一个 Git 仓库');
    process.exit(1);
  }

  for (const hook of hooks) {
    const hookPath = path.join(HOOKS_DIR, hook.name);
    
    try {
      fs.writeFileSync(hookPath, hook.content, 'utf-8');
      
      if (process.platform !== 'win32') {
        fs.chmodSync(hookPath, '755');
      }
      
      console.log(`  ✓ 已安装 ${hook.name}`);
    } catch (error) {
      console.error(`  ✗ 安装 ${hook.name} 失败:`, error.message);
    }
  }

  console.log('\nGit Hooks 安装完成！');
  console.log('\n已安装的 Hooks:');
  console.log('  - pre-commit: 提交前自动压缩 MD 文件');
  console.log('  - post-merge: 合并后自动解压 MD 文件');
  console.log('  - post-checkout: 切换分支后自动解压 MD 文件');
}

function uninstallHooks() {
  console.log('卸载 Git Hooks...');
  
  for (const hook of hooks) {
    const hookPath = path.join(HOOKS_DIR, hook.name);
    
    try {
      if (fs.existsSync(hookPath)) {
        fs.removeSync(hookPath);
        console.log(`  ✓ 已卸载 ${hook.name}`);
      } else {
        console.log(`  - ${hook.name} 不存在，跳过`);
      }
    } catch (error) {
      console.error(`  ✗ 卸载 ${hook.name} 失败:`, error.message);
    }
  }

  console.log('\nGit Hooks 卸载完成！');
}

const command = process.argv[2];

if (command === 'uninstall' || command === 'remove') {
  uninstallHooks();
} else {
  installHooks();
}

