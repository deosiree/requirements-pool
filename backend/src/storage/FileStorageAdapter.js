// 引入 fs-extra 库，它是 Node.js 原生 fs 模块的增强版
// 提供了更多便捷的文件操作方法，比如 ensureDirSync（确保目录存在）
const fs = require('fs-extra');
// 引入 path 模块，用于处理文件路径（虽然这里导入了但实际没用到，可能是预留的）
const path = require('path');
// 引入存储接口基类，FileStorageAdapter 需要实现这个接口定义的方法
const StorageInterface = require('./StorageInterface');

/**
 * 文件存储适配器类
 * 
 * 这个类的作用是将需求数据存储到本地 JSON 文件中
 * 它继承自 StorageInterface，实现了文件存储的具体逻辑
 * 
 * 设计模式说明：
 * - 适配器模式：将文件存储操作封装成统一的接口
 * - 这样如果以后要换成数据库存储，只需要实现另一个适配器即可
 */
class FileStorageAdapter extends StorageInterface {
  /**
   * 构造函数
   * 在创建 FileStorageAdapter 实例时被调用
   * 
   * @param {Object} config - 配置对象，包含文件存储的路径信息
   * @param {Object} config.fileStorage - 文件存储配置
   * @param {String} config.fileStorage.requirementsPath - 需求数据文件的完整路径（如：./data/requirements.json）
   * @param {String} config.fileStorage.requirementsDir - 需求数据文件所在的目录路径（如：./data）
   */
  constructor(config) {
    // 调用父类（StorageInterface）的构造函数
    super();
    // 保存需求数据文件的完整路径，用于后续读写操作
    this.requirementsFile = config.fileStorage.requirementsPath;
    // 保存需求数据文件所在的目录路径，用于确保目录存在
    this.requirementsDir = config.fileStorage.requirementsDir;
  }

  /**
   * 初始化存储系统
   * 
   * 这个方法在系统启动时被调用，用于：
   * 1. 确保存储目录存在（如果不存在则创建）
   * 2. 如果需求数据文件不存在，创建一个空的初始文件
   * 
   * @returns {Promise<void>} 返回一个 Promise，表示初始化操作完成
   */
  async initialize() {
    // ensureDirSync：同步方法，确保目录存在
    // 如果目录不存在，会自动创建；如果已存在，则不做任何操作
    // 使用同步方法是因为初始化必须在系统启动时完成，不能异步
    fs.ensureDirSync(this.requirementsDir);
    
    // 检查需求数据文件是否存在
    // existsSync：同步方法，检查文件或目录是否存在，返回 true 或 false
    if (!fs.existsSync(this.requirementsFile)) {
      // 如果文件不存在，创建一个初始化的空文件
      // 调用 saveAll 方法保存一个空的数据结构
      await this.saveAll({
        // requirements：需求数组，初始为空数组
        requirements: [],
        // metadata：元数据，记录文件的基本信息
        metadata: {
          // createdAt：文件创建时间，使用 ISO 8601 格式（如：2024-01-01T12:00:00.000Z）
          createdAt: new Date().toISOString(),
          // lastUpdated：最后更新时间，初始时等于创建时间
          lastUpdated: new Date().toISOString(),
          // totalCount：需求总数，初始为 0
          totalCount: 0
        }
      });
    }
  }

  /**
   * 加载所有需求数据
   * 
   * 从 JSON 文件中读取所有需求数据并返回
   * 如果读取失败（比如文件损坏、权限问题等），会返回空数据而不是抛出错误
   * 这样可以保证系统在数据文件有问题时仍能正常运行
   * 
   * @returns {Promise<Object>} 返回一个 Promise，解析后得到包含需求数据和元数据的对象
   * @returns {Promise<Object.requirements>} 需求数组
   * @returns {Promise<Object.metadata>} 元数据对象
   */
  async loadAll() {
    try {
      // readJson：异步读取 JSON 文件并自动解析为 JavaScript 对象
      // 相当于：读取文件内容 -> JSON.parse() -> 返回对象
      return await fs.readJson(this.requirementsFile);
    } catch (error) {
      // 如果读取失败（文件不存在、格式错误、权限问题等），捕获错误
      // 打印错误信息到控制台，方便调试
      console.error('加载需求数据失败:', error);
      // 返回一个空的数据结构，而不是抛出错误
      // 这样可以保证系统在数据文件有问题时仍能正常运行
      return { requirements: [], metadata: {} };
    }
  }

  /**
   * 保存所有需求数据
   * 
   * 将需求数据对象写入到 JSON 文件中
   * 使用格式化输出（spaces: 2），让 JSON 文件更易读
   * 
   * @param {Object} data - 要保存的数据对象
   * @param {Array} data.requirements - 需求数组
   * @param {Object} data.metadata - 元数据对象
   * @returns {Promise<void>} 返回一个 Promise，表示保存操作完成
   */
  async saveAll(data) {
    // writeJson：异步将 JavaScript 对象写入 JSON 文件
    // 相当于：JSON.stringify() -> 写入文件
    // { spaces: 2 } 选项表示使用 2 个空格缩进，让 JSON 文件格式化更美观
    // 如果不设置 spaces，JSON 会压缩成一行，不易阅读
    await fs.writeJson(this.requirementsFile, data, { spaces: 2 });
  }
}

module.exports = FileStorageAdapter;



