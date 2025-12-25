/**
 * Web API 服务器入口
 * 
 * 这个文件是服务器的入口点，负责启动 HTTP 服务器
 * 实际的 API 路由逻辑已模块化到 backend/src/api/ 目录中
 * 
 * 使用方法:
 * 1. 安装依赖: npm install express cors
 * 2. 启动服务器: node server.js
 * 3. 访问: http://localhost:3000/api/requirements
 */

const { createApp } = require('./src/api');

// 设置服务器端口号
// process.env.PORT：从环境变量读取端口（部署时常用，如 Heroku、Vercel 等平台会自动设置）
// || 3000：如果环境变量没有设置，就使用默认端口 3000
const PORT = process.env.PORT || 3000;

// 创建 Express 应用（包含所有路由和中间件配置）
let app;
try {
  app = createApp();
} catch (error) {
  console.error('❌ 创建应用失败:', error.message);
  console.error(error.stack);
  process.exit(1);
}

// ==================== 启动服务器 ====================

/**
 * app.listen()：启动 HTTP 服务器，开始监听指定端口的请求
 * 
 * 参数说明：
 * - PORT：要监听的端口号（如 3000）
 * - 回调函数：服务器启动成功后执行，用于打印启动信息
 * 
 * 执行流程：
 * 1. 服务器开始监听 PORT 端口
 * 2. 当有客户端请求到达时，Express 会根据 URL 和方法匹配对应的路由
 * 3. 执行路由处理函数，返回响应给客户端
 * 
 * 注意：
 * - 这个函数会阻塞程序，服务器会一直运行直到手动停止（Ctrl+C）
 * - 一旦服务器启动，就可以通过浏览器或 API 客户端访问了
 */
// 启动服务器，添加错误处理
const server = app.listen(PORT, () => {
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
  console.log(`📖 API 文档: http://localhost:${PORT}`);
  console.log(`💚 健康检查: http://localhost:${PORT}/health`);
});

// 处理服务器启动错误
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ 端口 ${PORT} 已被占用，请关闭占用该端口的程序或使用其他端口`);
    console.error(`   提示：可以使用环境变量 PORT=3001 指定其他端口`);
  } else {
    console.error('❌ 服务器启动失败:', error.message);
    console.error(error.stack);
  }
  process.exit(1);
});

// 导出 app 实例，供测试或其他模块使用
module.exports = app;

