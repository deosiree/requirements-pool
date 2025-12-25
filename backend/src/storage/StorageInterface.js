/**
 * 存储层接口
 * 所有存储适配器必须实现此接口
 */
class StorageInterface {
  /**
   * 加载所有需求数据
   * @returns {Promise<{requirements: Array, metadata: Object}>}
   */
  async loadAll() {
    throw new Error('loadAll() must be implemented');
  }

  /**
   * 保存所有需求数据
   * @param {Object} data - {requirements: Array, metadata: Object}
   * @returns {Promise<void>}
   */
  async saveAll(data) {
    throw new Error('saveAll() must be implemented');
  }

  /**
   * 初始化存储（如创建表、文件等）
   * @returns {Promise<void>}
   */
  async initialize() {
    throw new Error('initialize() must be implemented');
  }
}

module.exports = StorageInterface;

