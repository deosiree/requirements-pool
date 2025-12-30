/**
 * 统一错误处理中间件
 */

function errorHandler(err, req, res, next) {
  // 开发环境显示详细错误信息
  const isDevelopment = process.env.NODE_ENV === 'development' || process.env.NODE_ENV !== 'production';
  
  console.error('服务器错误:', {
    message: err.message,
    status: err.status || 500,
    method: req.method,
    path: req.path,
    body: req.body,
    stack: isDevelopment ? err.stack : undefined
  });

  res.status(err.status || 500).json({
    success: false,
    error: err.message || '服务器内部错误',
    ...(isDevelopment && { stack: err.stack })
  });
}

module.exports = errorHandler;



