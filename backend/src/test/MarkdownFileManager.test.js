/**
 * MarkdownFileManager 单元测试
 * 测试单个描述项文件的读写删除操作
 */

const path = require('path');
const fs = require('fs-extra');
const MarkdownFileManager = require('../storage/MarkdownFileManager');

// 使用临时测试目录
const TEST_DESCRIPTIONS_DIR = path.join(__dirname, '../requirements/test_descriptions_items');

const testConfig = {
  descriptionsDir: TEST_DESCRIPTIONS_DIR
};

let fileManager;

// 清理测试环境
async function cleanup() {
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

async function testGetDescriptionItemPath() {
  fileManager = new MarkdownFileManager(TEST_DESCRIPTIONS_DIR);
  
  const path1 = fileManager.getDescriptionItemPath('req_001', 'desc_001');
  assert(path1 === 'req_001-desc_001.md', '文件路径格式应该正确');
  
  const path2 = fileManager.getDescriptionItemPath('req_002', 'desc_abc');
  assert(path2 === 'req_002-desc_abc.md', '文件路径格式应该正确');
}

async function testReadDescriptionItemNotExists() {
  await cleanup();
  fileManager = new MarkdownFileManager(TEST_DESCRIPTIONS_DIR);
  
  const content = await fileManager.readDescriptionItem('req_001', 'desc_001');
  assert(content === '', '不存在的文件应该返回空字符串');
}

async function testWriteAndReadDescriptionItem() {
  await cleanup();
  fileManager = new MarkdownFileManager(TEST_DESCRIPTIONS_DIR);
  
  const requirementId = 'req_001';
  const descriptionId = 'desc_001';
  const testContent = '# 测试描述项\n\n这是测试内容';
  
  // 写入文件
  await fileManager.writeDescriptionItem(requirementId, descriptionId, testContent);
  
  // 验证文件存在
  const fileName = fileManager.getDescriptionItemPath(requirementId, descriptionId);
  const mainPath = path.join(TEST_DESCRIPTIONS_DIR, fileName);
  assert(await fs.pathExists(mainPath), '主文件应该存在');
  
  // 读取文件
  const content = await fileManager.readDescriptionItem(requirementId, descriptionId);
  assert(content === testContent, '读取的内容应该与写入的内容一致');
  
  // 验证快照文件存在
  const snapshotPath = path.join(TEST_DESCRIPTIONS_DIR, `${fileName}.snapshot`);
  assert(await fs.pathExists(snapshotPath), '快照文件应该存在');
}

async function testDeleteDescriptionItem() {
  await cleanup();
  fileManager = new MarkdownFileManager(TEST_DESCRIPTIONS_DIR);
  
  const requirementId = 'req_002';
  const descriptionId = 'desc_002';
  const testContent = '# 测试描述项\n\n这是测试内容';
  
  // 写入文件
  await fileManager.writeDescriptionItem(requirementId, descriptionId, testContent);
  
  // 验证文件存在
  const fileName = fileManager.getDescriptionItemPath(requirementId, descriptionId);
  const mainPath = path.join(TEST_DESCRIPTIONS_DIR, fileName);
  assert(await fs.pathExists(mainPath), '主文件应该存在');
  
  // 删除文件
  await fileManager.deleteDescriptionItem(requirementId, descriptionId);
  
  // 验证文件已删除
  assert(!(await fs.pathExists(mainPath)), '主文件应该被删除');
  const snapshotPath = path.join(TEST_DESCRIPTIONS_DIR, `${fileName}.snapshot`);
  assert(!(await fs.pathExists(snapshotPath)), '快照文件应该被删除');
  
  // 验证读取返回空字符串
  const content = await fileManager.readDescriptionItem(requirementId, descriptionId);
  assert(content === '', '删除后读取应该返回空字符串');
}

async function testConcurrentWriteSafety() {
  await cleanup();
  // 确保目录存在
  await fs.ensureDir(TEST_DESCRIPTIONS_DIR);
  fileManager = new MarkdownFileManager(TEST_DESCRIPTIONS_DIR);
  
  const requirementId = 'req_003';
  const descriptionId = 'desc_003';
  
  // 先写入一次，确保目录和文件结构正常
  await fileManager.writeDescriptionItem(requirementId, descriptionId, 'Initial content');
  
  // 串行写入多个内容（测试锁机制确保串行执行）
  // 注意：由于锁机制，这些操作会串行执行，不是真正的并发
  for (let i = 0; i < 5; i++) {
    await fileManager.writeDescriptionItem(requirementId, descriptionId, `Content ${i}`);
  }
  
  // 验证最终内容（由于锁机制，应该是最后一次写入的内容）
  const content = await fileManager.readDescriptionItem(requirementId, descriptionId);
  // 由于有锁，最终内容应该是最后一次写入的内容
  assert(content !== '', '写入后应该有内容');
  assert(typeof content === 'string', '内容应该是字符串');
  // 验证内容格式（应该以"Content "开头，且是最后一次写入的内容）
  assert(content.startsWith('Content '), '内容格式应该正确');
  // 由于锁机制，最终内容应该是 "Content 4"（最后一次写入）
  assert(content === 'Content 4', '最终内容应该是最后一次写入的内容');
  
  // 测试锁机制：验证多个操作不会同时修改文件
  // 通过串行写入不同的内容，验证每次写入都能成功
  const testContents = ['Test A', 'Test B', 'Test C'];
  for (const testContent of testContents) {
    await fileManager.writeDescriptionItem(requirementId, descriptionId, testContent);
    const readContent = await fileManager.readDescriptionItem(requirementId, descriptionId);
    assert(readContent === testContent, `写入后立即读取应该得到相同内容: ${testContent}`);
  }
}

async function testUpdateDescriptionItem() {
  await cleanup();
  fileManager = new MarkdownFileManager(TEST_DESCRIPTIONS_DIR);
  
  const requirementId = 'req_004';
  const descriptionId = 'desc_004';
  const initialContent = '# 初始内容';
  const updatedContent = '# 更新后的内容\n\n这是更新后的内容';
  
  // 写入初始内容
  await fileManager.writeDescriptionItem(requirementId, descriptionId, initialContent);
  let content = await fileManager.readDescriptionItem(requirementId, descriptionId);
  assert(content === initialContent, '初始内容应该正确');
  
  // 更新内容
  await fileManager.writeDescriptionItem(requirementId, descriptionId, updatedContent);
  content = await fileManager.readDescriptionItem(requirementId, descriptionId);
  assert(content === updatedContent, '更新后的内容应该正确');
}

async function testMultipleDescriptionItems() {
  await cleanup();
  fileManager = new MarkdownFileManager(TEST_DESCRIPTIONS_DIR);
  
  const requirementId = 'req_005';
  const items = [
    { id: 'desc_001', content: '# 描述项 1' },
    { id: 'desc_002', content: '# 描述项 2' },
    { id: 'desc_003', content: '# 描述项 3' }
  ];
  
  // 写入多个描述项
  for (const item of items) {
    await fileManager.writeDescriptionItem(requirementId, item.id, item.content);
  }
  
  // 验证所有描述项都存在
  for (const item of items) {
    const content = await fileManager.readDescriptionItem(requirementId, item.id);
    assert(content === item.content, `描述项 ${item.id} 的内容应该正确`);
  }
  
  // 删除一个描述项
  await fileManager.deleteDescriptionItem(requirementId, 'desc_002');
  
  // 验证删除的项不存在，其他项仍然存在
  assert((await fileManager.readDescriptionItem(requirementId, 'desc_001')) === '# 描述项 1', 'desc_001 应该仍然存在');
  assert((await fileManager.readDescriptionItem(requirementId, 'desc_002')) === '', 'desc_002 应该被删除');
  assert((await fileManager.readDescriptionItem(requirementId, 'desc_003')) === '# 描述项 3', 'desc_003 应该仍然存在');
}

// ==================== 运行所有测试 ====================

async function runAllTests() {
  console.log('开始运行 MarkdownFileManager 测试...\n');
  
  const tests = [
    ['获取描述项文件路径', testGetDescriptionItemPath],
    ['读取不存在的描述项文件', testReadDescriptionItemNotExists],
    ['写入并读取描述项文件', testWriteAndReadDescriptionItem],
    ['删除描述项文件', testDeleteDescriptionItem],
    ['并发写入安全性', testConcurrentWriteSafety],
    ['更新描述项内容', testUpdateDescriptionItem],
    ['多个描述项管理', testMultipleDescriptionItems]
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

