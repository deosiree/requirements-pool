/**
 * 后端 API 完整测试脚本
 * 
 * 测试所有 API 路由的功能，包括：
 * - 系统路由（健康检查、API 文档）
 * - 需求 CRUD 操作
 * - 异步分析任务
 * - 筛选功能
 * - 错误处理
 * 
 * 使用方法: 
 * 1. 启动服务器: cd backend && npm run server
 * 2. 运行测试: node backend/src/test/test-api.js
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';
const API_BASE = `${BASE_URL}/api/requirements`;

// 测试工具函数
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    // 确保headers对象存在
    if (!options.headers) {
      options.headers = {};
    }
    
    // 如果有数据，设置Content-Type
    if (data) {
      options.headers['Content-Type'] = 'application/json';
    }
    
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
    
    // 如果有数据，先写入body，再结束请求
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

// ==================== 系统路由测试 ====================

async function testHealthCheck() {
  console.log('\n💚 测试：健康检查');
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/health',
    method: 'GET'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  消息: ${result.data.message || 'N/A'}`);
  return result.status === 200 && result.data.success === true;
}

async function testApiDocs() {
  console.log('\n📖 测试：API 文档');
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/',
    method: 'GET'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  API 名称: ${result.data.name || 'N/A'}`);
  console.log(`  接口数量: ${Object.keys(result.data.endpoints || {}).length}`);
  return result.status === 200 && result.data.name !== undefined;
}

// ==================== 需求 CRUD 测试 ====================

async function testGetAllRequirements() {
  console.log('\n📋 测试：获取所有需求');
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements',
    method: 'GET'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  数据条数: ${result.data.count || result.data.data?.length || 0}`);
  return result.status === 200 && result.data.success === true;
}

async function testAddRequirement() {
  console.log('\n➕ 测试：添加新需求');
  const testRequirement = {
    title: '测试需求 - ' + Date.now(),
    description: '这是一个测试需求，用于验证 API 功能',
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
  console.log(`  创建的需求ID: ${result.data.data?.id || 'N/A'}`);
  console.log(`  消息: ${result.data.message || 'N/A'}`);
  
  if (result.status === 201 && result.data.success === true && result.data.data?.id) {
    // 保存创建的 ID 供后续测试使用
    testAddRequirement.createdId = result.data.data.id;
    return true;
  }
  return false;
}

async function testGetRequirementById() {
  console.log('\n🔍 测试：根据ID获取需求');
  if (!testAddRequirement.createdId) {
    console.log('  ⚠️  跳过：没有可用的需求ID');
    return false;
  }
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${testAddRequirement.createdId}`,
    method: 'GET'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  需求标题: ${result.data.data?.title || 'N/A'}`);
  return result.status === 200 && result.data.success === true;
}

async function testUpdateRequirement() {
  console.log('\n✏️  测试：更新需求');
  if (!testAddRequirement.createdId) {
    console.log('  ⚠️  跳过：没有可用的需求ID');
    return false;
  }
  const updates = {
    title: '更新后的测试需求',
    status: '已评估'
  };
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${testAddRequirement.createdId}`,
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    }
  }, updates);
  console.log(`  状态码: ${result.status}`);
  console.log(`  更新后的标题: ${result.data.data?.title || 'N/A'}`);
  console.log(`  消息: ${result.data.message || 'N/A'}`);
  return result.status === 200 && result.data.success === true && result.data.data?.title === updates.title;
}

async function testDeleteRequirement() {
  console.log('\n🗑️  测试：删除需求');
  if (!testAddRequirement.createdId) {
    console.log('  ⚠️  跳过：没有可用的需求ID');
    return false;
  }
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${testAddRequirement.createdId}`,
    method: 'DELETE'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  消息: ${result.data.message || 'N/A'}`);
  return result.status === 200 && result.data.success === true;
}

async function testBatchDeleteRequirements() {
  console.log('\n🗑️  测试：批量删除需求');
  // 先创建多个测试需求
  const testRequirements = [];
  for (let i = 0; i < 3; i++) {
    const testReq = {
      title: `批量删除测试需求 ${i + 1} - ${Date.now()}`,
      description: '用于测试批量删除功能',
      category: '功能',
      priority: '中'
    };
    const createResult = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/api/requirements',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    }, testReq);
    
    if (createResult.status === 201 && createResult.data.data?.id) {
      testRequirements.push(createResult.data.data.id);
    }
  }
  
  if (testRequirements.length < 2) {
    console.log('  ⚠️  无法创建足够的测试需求');
    return false;
  }
  
  // 批量删除（保留第一个，删除其他）
  const idsToDelete = testRequirements.slice(1);
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements/batch-delete',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  }, { ids: idsToDelete });
  
  console.log(`  状态码: ${result.status}`);
  console.log(`  删除数量: ${result.data.data?.deletedCount || 'N/A'}`);
  console.log(`  失败ID数量: ${result.data.data?.failedIds?.length || 0}`);
  console.log(`  消息: ${result.data.message || 'N/A'}`);
  
  // 验证删除成功
  if (result.status === 200 && result.data.success === true) {
    const deletedCount = result.data.data?.deletedCount || 0;
    const shouldDelete = idsToDelete.length;
    return deletedCount === shouldDelete && result.data.data?.failedIds?.length === 0;
  }
  
  return false;
}

async function testBatchDeleteEmptyArray() {
  console.log('\n🗑️  测试：批量删除空数组');
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements/batch',
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json'
    }
  }, { ids: [] });
  
  console.log(`  状态码: ${result.status}`);
  console.log(`  删除数量: ${result.data.data?.deletedCount || 'N/A'}`);
  return result.status === 200 && result.data.success === true && result.data.data?.deletedCount === 0;
}

async function testBatchDeleteInvalidIds() {
  console.log('\n🗑️  测试：批量删除无效ID');
  // 先创建一个需求
  const testReq = {
    title: `无效ID测试需求 - ${Date.now()}`,
    description: '用于测试无效ID处理',
    category: '功能',
    priority: '中'
  };
  const createResult = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  }, testReq);
  
  if (createResult.status !== 201 || !createResult.data.data?.id) {
    console.log('  ⚠️  无法创建测试需求');
    return false;
  }
  
  const validId = createResult.data.data.id;
  
  // 批量删除：包含存在的ID和不存在的ID
  const idsToDelete = [validId, 'non-existent-id-1', 'non-existent-id-2'];
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements/batch',
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json'
    }
  }, { ids: idsToDelete });
  
  console.log(`  状态码: ${result.status}`);
  console.log(`  删除数量: ${result.data.data?.deletedCount || 'N/A'}`);
  console.log(`  失败ID数量: ${result.data.data?.failedIds?.length || 'N/A'}`);
  
  return result.status === 200 && 
         result.data.success === true && 
         result.data.data?.deletedCount === 1 && 
         result.data.data?.failedIds?.length === 2;
}

async function testGetRequirementNotFound() {
  console.log('\n❌ 测试：获取不存在的需求（404错误）');
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements/non-existent-id',
    method: 'GET'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  错误消息: ${result.data.error || 'N/A'}`);
  return result.status === 404 && result.data.success === false;
}

// ==================== 分析任务测试 ====================

async function testSubmitAnalysisTask() {
  console.log('\n🔬 测试：提交分析任务');
  // 先创建一个需求用于分析
  const testRequirement = {
    title: '分析测试需求',
    description: '这是一个用于测试分析功能的需求',
    category: '功能',
    priority: '高'
  };
  const createResult = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  }, testRequirement);
  
  if (createResult.status !== 201 || !createResult.data.data?.id) {
    console.log('  ⚠️  无法创建测试需求');
    return false;
  }
  
  const requirementId = createResult.data.data.id;
  testSubmitAnalysisTask.requirementId = requirementId;
  
  // 提交分析任务
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/${requirementId}/analyze`,
    method: 'POST'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  任务ID: ${result.data.data?.taskId || 'N/A'}`);
  console.log(`  任务状态: ${result.data.data?.status || 'N/A'}`);
  return result.status === 200 && result.data.success === true && result.data.data?.status === 'pending';
}

async function testGetAnalysisResult() {
  console.log('\n📊 测试：获取分析结果');
  if (!testSubmitAnalysisTask.requirementId) {
    console.log('  ⚠️  跳过：没有可用的需求ID');
    return false;
  }
  
  const requirementId = testSubmitAnalysisTask.requirementId;
  
  // 等待分析完成（最多等待10秒）
  let attempts = 0;
  const maxAttempts = 20;
  
  while (attempts < maxAttempts) {
    const result = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: `/api/requirements/${requirementId}/analyze/result`,
      method: 'GET'
    });
    
    console.log(`  尝试 ${attempts + 1}/${maxAttempts} - 状态: ${result.data.data?.status || 'N/A'}`);
    
    if (result.data.data?.status === 'completed') {
      console.log(`  状态码: ${result.status}`);
      console.log(`  分析完成，包含 ${Object.keys(result.data.data?.result?.analysis || {}).length} 个分析项`);
      return result.status === 200 && result.data.success === true;
    }
    
    if (result.data.data?.status === 'failed') {
      console.log(`  分析失败: ${result.data.data?.error || 'N/A'}`);
      return false;
    }
    
    // 等待 500ms 后重试
    await new Promise(resolve => setTimeout(resolve, 500));
    attempts++;
  }
  
  console.log('  ⚠️  分析任务超时');
  return false;
}

async function testAnalysisTaskNotFound() {
  console.log('\n❌ 测试：查询不存在的分析任务（404错误）');
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/requirements/non-existent-id/analyze/result',
    method: 'GET'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  错误消息: ${result.data.error || 'N/A'}`);
  return result.status === 404 && result.data.success === false;
}

// ==================== 筛选功能测试 ====================

async function testFilterByStatus() {
  console.log('\n🔍 测试：按状态筛选需求');
  // URL 编码中文路径
  const status = encodeURIComponent('待评估');
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/status/${status}`,
    method: 'GET'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  筛选结果数量: ${result.data.count || 0}`);
  return result.status === 200 && result.data.success === true;
}

async function testFilterByPriority() {
  console.log('\n🔍 测试：按优先级筛选需求');
  // URL 编码中文路径
  const priority = encodeURIComponent('高');
  const result = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/api/requirements/priority/${priority}`,
    method: 'GET'
  });
  console.log(`  状态码: ${result.status}`);
  console.log(`  筛选结果数量: ${result.data.count || 0}`);
  return result.status === 200 && result.data.success === true;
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
  console.log('🚀 开始后端 API 完整测试...\n');
  
  // 检查服务器是否运行
  console.log('📡 检查服务器状态...');
  const serverRunning = await checkServerRunning();
  if (!serverRunning) {
    console.log('❌ 服务器未运行！');
    console.log('\n请先启动服务器：');
    console.log('  cd backend');
    console.log('  npm run server');
    console.log('\n然后在另一个终端运行测试：');
    console.log('  node backend/src/test/test-api.js');
    process.exit(1);
  }
  console.log('✅ 服务器运行正常\n');
  console.log('='.repeat(60));

  const tests = [
    // 系统路由
    { name: '健康检查', fn: testHealthCheck, category: '系统路由' },
    { name: 'API 文档', fn: testApiDocs, category: '系统路由' },
    
    // 需求 CRUD
    { name: '获取所有需求', fn: testGetAllRequirements, category: '需求 CRUD' },
    { name: '添加新需求', fn: testAddRequirement, category: '需求 CRUD' },
    { name: '根据ID获取需求', fn: testGetRequirementById, category: '需求 CRUD' },
    { name: '更新需求', fn: testUpdateRequirement, category: '需求 CRUD' },
    { name: '删除需求', fn: testDeleteRequirement, category: '需求 CRUD' },
    { name: '批量删除需求', fn: testBatchDeleteRequirements, category: '需求 CRUD' },
    { name: '批量删除空数组', fn: testBatchDeleteEmptyArray, category: '需求 CRUD' },
    { name: '批量删除无效ID', fn: testBatchDeleteInvalidIds, category: '错误处理' },
    { name: '获取不存在的需求（404）', fn: testGetRequirementNotFound, category: '错误处理' },
    
    // 分析任务
    { name: '提交分析任务', fn: testSubmitAnalysisTask, category: '分析任务' },
    { name: '获取分析结果', fn: testGetAnalysisResult, category: '分析任务' },
    { name: '查询不存在的分析任务（404）', fn: testAnalysisTaskNotFound, category: '错误处理' },
    
    // 筛选功能
    { name: '按状态筛选', fn: testFilterByStatus, category: '筛选功能' },
    { name: '按优先级筛选', fn: testFilterByPriority, category: '筛选功能' }
  ];

  let passed = 0;
  let failed = 0;
  const resultsByCategory = {};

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
      
      // 按分类统计
      if (!resultsByCategory[test.category]) {
        resultsByCategory[test.category] = { passed: 0, failed: 0 };
      }
      if (result) {
        resultsByCategory[test.category].passed++;
      } else {
        resultsByCategory[test.category].failed++;
      }
    } catch (error) {
      console.log(`❌ ${test.name} - 错误: ${error.message}`);
      failed++;
      
      if (!resultsByCategory[test.category]) {
        resultsByCategory[test.category] = { passed: 0, failed: 0 };
      }
      resultsByCategory[test.category].failed++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n📊 测试结果汇总:');
  console.log(`  总计: ${passed + failed} 个测试`);
  console.log(`  ✅ 通过: ${passed}`);
  console.log(`  ❌ 失败: ${failed}`);
  
  console.log('\n📋 按分类统计:');
  for (const [category, stats] of Object.entries(resultsByCategory)) {
    console.log(`  ${category}: ${stats.passed} 通过, ${stats.failed} 失败`);
  }
  
  console.log('\n' + '='.repeat(60));
  
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
