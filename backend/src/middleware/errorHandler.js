/**
 * 统一错误处理中间件
 */

function errorHandler(err, req, res, next) {
  console.error('服务器错误:', err);

  // 开发环境显示详细错误信息
  const isDevelopment = process.env.NODE_ENV === 'development';

  res.status(err.status || 500).json({
    success: false,
    error: err.message || '服务器内部错误',
    ...(isDevelopment && { stack: err.stack })
  });
}

module.exports = errorHandler;



