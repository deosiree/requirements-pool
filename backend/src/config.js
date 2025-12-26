const path = require('path');

module.exports = {
  // 数据存储类型：'file' | 'database'
  // 后续迁移数据库时，只需修改此配置为 'database'
  storageType: 'database',
  
  // 文件存储配置
  fileStorage: {
    // requirements.json 文件路径（相对于配置文件所在目录）
    requirementsPath: path.join(__dirname, 'requirements', 'requirements.json'),
    // requirements 目录路径
    requirementsDir: path.join(__dirname, 'requirements')
  },
  
  // 数据库配置
  database: {
    // SQLite 数据库文件路径
    path: path.join(__dirname, 'requirements', 'requirements.db'),
    // Markdown 文件存储目录
    descriptionsDir: path.join(__dirname, 'requirements', 'descriptions'),
    // 表名
    tableName: 'requirements'
  }
};

