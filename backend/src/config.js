const path = require('path');

module.exports = {
  // 数据存储类型：'file' | 'database'
  // 后续迁移数据库时，只需修改此配置为 'database'
  storageType: 'file',
  
  // 文件存储配置
  fileStorage: {
    // requirements.json 文件路径（相对于配置文件所在目录）
    requirementsPath: path.join(__dirname, 'requirements', 'requirements.json'),
    // requirements 目录路径
    requirementsDir: path.join(__dirname, 'requirements')
  },
  
  // 数据库配置（预留，后续迁移时使用）
  database: {
    // type: 'mongodb' | 'mysql' | 'postgresql' | ...
    // connectionString: '',
    // tableName: 'requirements',
    // ...
  }
};

