const config = require('../config');
const FileStorageAdapter = require('./FileStorageAdapter');
const DatabaseStorageAdapter = require('./DatabaseStorageAdapter');

class StorageFactory {
  /**
   * 根据配置创建存储适配器实例
   * @returns {StorageInterface}
   */
  static create() {
    const storageType = config.storageType;

    switch (storageType) {
      case 'file':
        return new FileStorageAdapter(config);
      case 'database':
        return new DatabaseStorageAdapter(config);
      default:
        throw new Error(`不支持的存储类型: ${storageType}`);
    }
  }
}

module.exports = StorageFactory;



