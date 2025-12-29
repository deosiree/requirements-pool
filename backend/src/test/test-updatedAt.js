/**
 * 后端 updatedAt 功能测试脚本
 * 
 * 测试 updatedAt 相关的后端功能：
 * 1. 添加需求时自动生成 updatedAt
 * 2. 更新需求时自动更新 updatedAt
 * 3. updatedAt 字段格式验证
 * 
 * 使用方法: 
 * 1. 启动服务器: cd backend && npm run server
 * 2. 运行测试: node backend/src/test/test-updatedAt.js
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';
const API_BASE = `${BASE_URL}/api/requirements`;

// 测试工具函数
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

// 存储测试中创建的需求 ID
let testRequirementIds = [];

// ==================== 测试 1: 添加需求时自动生成 updatedAt ====================

async function testAddRequirementGeneratesUpdatedAt() {
  console.log('\n➕ 测试：添加需求时自动生成 updatedAt');
  
  const testRequirement = {
    title: '测试需求 - 自动生成 updatedAt - ' + Date.now(),
    description: '测试添加需求时是否自动生成 updatedAt',
    category: '功能',
    priority: '中'
  };
  
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  }, testRequirement);
  
  console.log(`  状态码: ${result.status}`);
  
  if (result.status === 201 && result.data.success && result.data.data) {
    const requirement = result.data.data;
    const requirementId = requirement.id;
    testRequirementIds.push(requirementId);
    
    console.log(`  创建的需求ID: ${requirementId}`);
    console.log(`  createdAt: ${requirement.createdAt}`);
    console.log(`  updatedAt: ${requirement.updatedAt}`);
    
    // 验证 updatedAt 是否存在
    if (!requirement.updatedAt) {
      console.log('  ❌ updatedAt 字段缺失');
      return false;
    }
    
    // 验证 updatedAt 格式（应该是 YYYY-MM-DD HH:mm:ss）
    const dateRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
    if (!dateRegex.test(requirement.updatedAt)) {
      console.log(`  ❌ updatedAt 格式不正确: ${requirement.updatedAt}`);
      return false;
    }
    
    // 验证 updatedAt 和 createdAt 相同（新创建的需求）
    if (requirement.createdAt !== requirement.updatedAt) {
      console.log(`  ⚠️  createdAt 和 updatedAt 不同（新需求应该相同）`);
      console.log(`     createdAt: ${requirement.createdAt}`);
      console.log(`     updatedAt: ${requirement.updatedAt}`);
    } else {
      console.log('  ✅ createdAt 和 updatedAt 相同（符合预期）');
    }
    
    console.log('  ✅ 添加需求时自动生成 updatedAt - 通过');
    return true;
  }
  
  console.log('  ❌ 添加需求失败');
  return false;
}

// ==================== 测试 2: 更新需求时自动更新 updatedAt ====================

async function testUpdateRequirementUpdatesUpdatedAt() {
  console.log('\n✏️  测试：更新需求时自动更新 updatedAt');
  
  if (testRequirementIds.length === 0) {
    console.log('  ⚠️  跳过：没有可用的需求ID，先运行测试1');
    return false;
  }
  
  const requirementId = testRequirementIds[0];
  
  // 先获取当前需求信息
  const getResult = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}`,
    method: 'GET'
  });
  
  if (getResult.status !== 200 || !getResult.data.success) {
    console.log('  ❌ 无法获取需求信息');
    return false;
  }
  
  const originalRequirement = getResult.data.data;
  const originalUpdatedAt = originalRequirement.updatedAt;
  
  console.log(`  需求ID: ${requirementId}`);
  console.log(`  原始 updatedAt: ${originalUpdatedAt}`);
  
  // 等待 1 秒，确保时间差异明显
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 更新需求
  const updates = {
    title: '更新后的测试需求 - ' + Date.now(),
    status: '已评估'
  };
  
  const updateResult = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}`,
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    }
  }, updates);
  
  console.log(`  状态码: ${updateResult.status}`);
  
  if (updateResult.status === 200 && updateResult.data.success) {
    const updatedRequirement = updateResult.data.data;
    const newUpdatedAt = updatedRequirement.updatedAt;
    
    console.log(`  更新后的 updatedAt: ${newUpdatedAt}`);
    
    // 验证 updatedAt 已更新
    if (newUpdatedAt === originalUpdatedAt) {
      console.log('  ❌ updatedAt 未更新');
      return false;
    }
    
    // 验证新的 updatedAt 格式
    const dateRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
    if (!dateRegex.test(newUpdatedAt)) {
      console.log(`  ❌ updatedAt 格式不正确: ${newUpdatedAt}`);
      return false;
    }
    
    // 验证新的 updatedAt 比原来的晚
    const originalTime = new Date(originalUpdatedAt).getTime();
    const newTime = new Date(newUpdatedAt).getTime();
    if (newTime <= originalTime) {
      console.log('  ❌ 新的 updatedAt 不比原来的晚');
      return false;
    }
    
    console.log('  ✅ 更新需求时自动更新 updatedAt - 通过');
    return true;
  }
  
  console.log('  ❌ 更新需求失败');
  return false;
}

// ==================== 测试 3: 多次更新 updatedAt 的正确性 ====================

async function testMultipleUpdatesUpdateUpdatedAt() {
  console.log('\n🔄 测试：多次更新需求时 updatedAt 的正确性');
  
  if (testRequirementIds.length === 0) {
    console.log('  ⚠️  跳过：没有可用的需求ID');
    return false;
  }
  
  const requirementId = testRequirementIds[0];
  const updatedAts = [];
  
  // 获取初始 updatedAt
  const getResult1 = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}`,
    method: 'GET'
  });
  
  if (getResult1.status !== 200 || !getResult1.data.success) {
    console.log('  ❌ 无法获取需求信息');
    return false;
  }
  
  updatedAts.push(getResult1.data.data.updatedAt);
  console.log(`  初始 updatedAt: ${updatedAts[0]}`);
  
  // 第一次更新
  await new Promise(resolve => setTimeout(resolve, 1100));
  await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}`,
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    }
  }, { title: '第一次更新 - ' + Date.now() });
  
  // 获取第一次更新后的 updatedAt
  const getResult2 = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}`,
    method: 'GET'
  });
  
  if (getResult2.status !== 200 || !getResult2.data.success) {
    console.log('  ❌ 无法获取需求信息');
    return false;
  }
  
  updatedAts.push(getResult2.data.data.updatedAt);
  console.log(`  第一次更新后 updatedAt: ${updatedAts[1]}`);
  
  // 第二次更新
  await new Promise(resolve => setTimeout(resolve, 1100));
  await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}`,
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    }
  }, { title: '第二次更新 - ' + Date.now() });
  
  // 获取第二次更新后的 updatedAt
  const getResult3 = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}`,
    method: 'GET'
  });
  
  if (getResult3.status !== 200 || !getResult3.data.success) {
    console.log('  ❌ 无法获取需求信息');
    return false;
  }
  
  updatedAts.push(getResult3.data.data.updatedAt);
  console.log(`  第二次更新后 updatedAt: ${updatedAts[2]}`);
  
  // 验证 updatedAt 递增
  for (let i = 1; i < updatedAts.length; i++) {
    const prevTime = new Date(updatedAts[i - 1]).getTime();
    const currTime = new Date(updatedAts[i]).getTime();
    if (currTime <= prevTime) {
      console.log(`  ❌ 第 ${i} 次更新的 updatedAt 不比前一次晚`);
      return false;
    }
  }
  
  console.log('  ✅ 多次更新时 updatedAt 正确递增 - 通过');
  return true;
}

// ==================== 测试 4: updatedAt 字段格式验证 ====================

async function testUpdatedAtFormat() {
  console.log('\n📅 测试：updatedAt 字段格式验证');
  
  if (testRequirementIds.length === 0) {
    console.log('  ⚠️  跳过：没有可用的需求ID');
    return false;
  }
  
  const requirementId = testRequirementIds[0];
  
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}`,
    method: 'GET'
  });
  
  if (result.status !== 200 || !result.data.success) {
    console.log('  ❌ 无法获取需求信息');
    return false;
  }
  
  const requirement = result.data.data;
  const updatedAt = requirement.updatedAt;
  
  console.log(`  updatedAt 值: ${updatedAt}`);
  
  // 验证格式：YYYY-MM-DD HH:mm:ss
  const dateRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
  if (!dateRegex.test(updatedAt)) {
    console.log(`  ❌ updatedAt 格式不正确: ${updatedAt}`);
    console.log(`  预期格式: YYYY-MM-DD HH:mm:ss`);
    return false;
  }
  
  // 验证日期有效性
  const date = new Date(updatedAt);
  if (isNaN(date.getTime())) {
    console.log(`  ❌ updatedAt 不是有效的日期: ${updatedAt}`);
    return false;
  }
  
  console.log('  ✅ updatedAt 格式正确 - 通过');
  return true;
}

// ==================== 清理测试数据 ====================

async function cleanupTestData() {
  console.log('\n🧹 清理测试数据...');
  
  let cleaned = 0;
  for (const id of testRequirementIds) {
    try {
      await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: `/api/requirements/${id}`,
        method: 'DELETE'
      });
      cleaned++;
    } catch (error) {
      console.log(`  警告: 无法删除需求 ${id}`);
    }
  }
  
  console.log(`  ✅ 已清理 ${cleaned} 条测试数据`);
  testRequirementIds = [];
}

// ==================== 主测试函数 ====================

async function checkServerRunning() {
  try {
    const result = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/health',
      method: 'GET'
    });
    return result.status === 200;
  } catch (error) {
    return false;
  }
}

async function runTests() {
  console.log('🚀 开始后端 updatedAt 功能测试...\n');
  
  // 检查服务器是否运行
  console.log('📡 检查服务器状态...');
  const serverRunning = await checkServerRunning();
  if (!serverRunning) {
    console.log('❌ 服务器未运行！');
    console.log('\n请先启动服务器：');
    console.log('  cd backend');
    console.log('  npm run server');
    console.log('\n然后在另一个终端运行测试：');
    console.log('  node backend/src/test/test-updatedAt.js');
    process.exit(1);
  }
  console.log('✅ 服务器运行正常\n');
  console.log('='.repeat(60));
  
  const tests = [
    { name: '添加需求时自动生成 updatedAt', fn: testAddRequirementGeneratesUpdatedAt },
    { name: '更新需求时自动更新 updatedAt', fn: testUpdateRequirementUpdatesUpdatedAt },
    { name: '多次更新 updatedAt 的正确性', fn: testMultipleUpdatesUpdateUpdatedAt },
    { name: 'updatedAt 字段格式验证', fn: testUpdatedAtFormat }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    try {
      const result = await test.fn();
      if (result) {
        console.log(`✅ ${test.name} - 通过`);
        passed++;
      } else {
        console.log(`❌ ${test.name} - 失败`);
        failed++;
      }
    } catch (error) {
      console.log(`❌ ${test.name} - 错误: ${error.message}`);
      failed++;
    }
  }
  
  // 清理测试数据
  await cleanupTestData();
  
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 测试结果汇总:');
  console.log(`  总计: ${passed + failed} 个测试`);
  console.log(`  ✅ 通过: ${passed}`);
  console.log(`  ❌ 失败: ${failed}`);
  console.log('\n' + '='.repeat(60));
  
  process.exit(failed > 0 ? 1 : 0);
}

// 处理程序退出时的清理
process.on('SIGINT', async () => {
  console.log('\n\n⚠️  检测到中断信号，清理测试数据...');
  await cleanupTestData();
  process.exit(0);
});

runTests();


