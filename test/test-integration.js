/**
 * 前后端联动测试脚本
 * 使用方法: node test/test-integration.js
 * 
 * 前提条件：
 * 1. 后端服务已启动: cd backend && npm run server
 * 2. 前端服务已启动: cd frontend && npm run dev
 */

const http = require('http');

const BACKEND_URL = 'http://localhost:3000';
const FRONTEND_URL = 'http://localhost:5173';

function checkService(url, name) {
  return new Promise((resolve) => {
    const urlObj = new URL(url);
    const req = http.request({
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: 'GET',
      timeout: 3000
    }, (res) => {
      resolve({ name, status: res.statusCode, online: true });
    });
    req.on('error', () => {
      resolve({ name, status: 0, online: false });
    });
    req.on('timeout', () => {
      req.destroy();
      resolve({ name, status: 0, online: false });
    });
    req.end();
  });
}

async function testIntegration() {
  console.log('🔗 开始前后端联动测试...\n');

  // 检查后端服务
  console.log('📡 检查后端服务...');
  const backendStatus = await checkService(`${BACKEND_URL}/health`, '后端服务');
  if (backendStatus.online) {
    console.log(`✅ ${backendStatus.name} - 在线 (状态码: ${backendStatus.status})`);
  } else {
    console.log(`❌ ${backendStatus.name} - 离线`);
    console.log('   请先启动后端服务: cd backend && npm run server');
  }

  // 检查前端服务
  console.log('\n📡 检查前端服务...');
  const frontendStatus = await checkService(FRONTEND_URL, '前端服务');
  if (frontendStatus.online) {
    console.log(`✅ ${frontendStatus.name} - 在线 (状态码: ${frontendStatus.status})`);
  } else {
    console.log(`❌ ${frontendStatus.name} - 离线`);
    console.log('   请先启动前端服务: cd frontend && npm run dev');
  }

  // 测试前后端通信
  if (backendStatus.online) {
    console.log('\n🔗 测试前后端通信...');
    try {
      const http = require('http');
      const result = await new Promise((resolve, reject) => {
        http.get(`${BACKEND_URL}/api/requirements`, (res) => {
          let body = '';
          res.on('data', (chunk) => { body += chunk; });
          res.on('end', () => {
            try {
              const data = JSON.parse(body);
              resolve({ success: true, count: data.count || data.data?.length || 0 });
            } catch (e) {
              resolve({ success: false, error: e.message });
            }
          });
        }).on('error', reject);
      });
      if (result.success) {
        console.log(`✅ 前后端通信正常 - 获取到 ${result.count} 条需求数据`);
      } else {
        console.log(`❌ 前后端通信失败: ${result.error}`);
      }
    } catch (error) {
      console.log(`❌ 前后端通信错误: ${error.message}`);
    }
  }

  console.log('\n📊 测试完成');
  console.log('\n💡 提示:');
  console.log('   - 使用 npm run startAll 可以同时启动前后端服务');
  console.log('   - 在浏览器中访问 http://localhost:5173 进行完整的前端功能测试');
}

testIntegration();
































