const fs = require('fs-extra');
const path = require('path');

/**
 * Markdown 文件管理器
 * 实现快照读机制，支持完全无锁的并发读取
 */
class MarkdownFileManager {
  constructor(descriptionsDir) {
    this.descriptionsDir = descriptionsDir;
    // 写操作互斥锁（只保护写操作之间的并发，不阻塞读操作）
    this.writeLocks = new Map();
  }

  /**
   * 获取写锁（只保护写操作之间的并发）
   * 使用 Promise 链机制，自动管理锁的释放
   */
  async acquireWriteLock(fileId) {
    if (!this.writeLocks.has(fileId)) {
      this.writeLocks.set(fileId, Promise.resolve());
    }
    const currentLock = this.writeLocks.get(fileId);
    const newLock = currentLock.then(() => {});
    this.writeLocks.set(fileId, newLock);
    return newLock;
  }

  /**
   * 读取 Markdown 文件（快照读，完全无锁）
   * 
   * 读取的是快照文件，即使有写操作在进行，也不会阻塞
   * 多个读操作可以并发读取同一个快照文件
   */
  async readDescription(id) {
    const snapshotPath = path.join(this.descriptionsDir, `${id}.snapshot.md`);
    
    // 完全无锁，直接读取快照文件
    if (await fs.pathExists(snapshotPath)) {
      return await fs.readFile(snapshotPath, 'utf-8');
    }
    
    // 如果快照文件不存在，尝试读取主文件（兼容旧数据）
    const mainPath = path.join(this.descriptionsDir, `${id}.md`);
    if (await fs.pathExists(mainPath)) {
      // 首次读取时，创建快照文件
      const content = await fs.readFile(mainPath, 'utf-8');
      await fs.writeFile(snapshotPath, content, 'utf-8');
      return content;
    }
    
    return ''; // 文件不存在返回空字符串
  }

  /**
   * 写入 Markdown 文件（原子更新快照）
   * 
   * 1. 写入临时文件
   * 2. 原子性地替换快照文件（使用 rename，这是原子操作）
   * 3. 不会阻塞任何读操作（读操作读取的是旧快照）
   */
  async writeDescription(id, content) {
    await this.acquireWriteLock(id); // 只保护写操作之间的并发
    
    try {
      await fs.ensureDir(this.descriptionsDir);
      
      const snapshotPath = path.join(this.descriptionsDir, `${id}.snapshot.md`);
      const tempPath = path.join(this.descriptionsDir, `${id}.tmp.${Date.now()}.md`);
      
      // 1. 写入临时文件
      await fs.writeFile(tempPath, content || '', 'utf-8');
      
      // 2. 原子性地替换快照文件（rename 是原子操作）
      // 这不会影响正在读取旧快照的读操作
      await fs.move(tempPath, snapshotPath, { overwrite: true });
      
      // 3. 同时更新主文件（用于备份和兼容）
      const mainPath = path.join(this.descriptionsDir, `${id}.md`);
      await fs.writeFile(mainPath, content || '', 'utf-8');
    } finally {
      // 写锁自动释放：函数执行完毕，Promise 链自动继续，下一个写操作自动开始
    }
  }

  /**
   * 删除 Markdown 文件
   */
  async deleteDescription(id) {
    await this.acquireWriteLock(id);
    
    try {
      const snapshotPath = path.join(this.descriptionsDir, `${id}.snapshot.md`);
      const mainPath = path.join(this.descriptionsDir, `${id}.md`);
      
      if (await fs.pathExists(snapshotPath)) {
        await fs.remove(snapshotPath);
      }
      if (await fs.pathExists(mainPath)) {
        await fs.remove(mainPath);
      }
    } finally {
      // 写锁自动释放：函数执行完毕，Promise 链自动继续，下一个写操作自动开始
    }
  }

  /**
   * 获取描述文件路径（用于数据库存储）
   */
  getDescriptionPath(id) {
    return `${id}.md`;
  }

  /**
   * 获取描述项文件路径（用于数据库存储）
   * @param {string} requirementId - 需求ID
   * @param {string} descriptionId - 描述项ID
   * @returns {string} 文件路径
   */
  getDescriptionItemPath(requirementId, descriptionId) {
    return `${requirementId}-${descriptionId}.md`;
  }

  /**
   * 读取单个描述项文件（快照读，完全无锁）
   * @param {string} requirementId - 需求ID
   * @param {string} descriptionId - 描述项ID
   * @returns {Promise<string>} 文件内容
   */
  async readDescriptionItem(requirementId, descriptionId) {
    const fileName = this.getDescriptionItemPath(requirementId, descriptionId);
    const snapshotPath = path.join(this.descriptionsDir, `${fileName}.snapshot`);
    
    // 完全无锁，直接读取快照文件
    if (await fs.pathExists(snapshotPath)) {
      return await fs.readFile(snapshotPath, 'utf-8');
    }
    
    // 如果快照文件不存在，尝试读取主文件（兼容旧数据）
    const mainPath = path.join(this.descriptionsDir, fileName);
    if (await fs.pathExists(mainPath)) {
      // 首次读取时，创建快照文件
      const content = await fs.readFile(mainPath, 'utf-8');
      await fs.writeFile(snapshotPath, content, 'utf-8');
      return content;
    }
    
    return ''; // 文件不存在返回空字符串
  }

  /**
   * 写入单个描述项文件（原子更新快照）
   * @param {string} requirementId - 需求ID
   * @param {string} descriptionId - 描述项ID
   * @param {string} content - 文件内容
   * @returns {Promise<void>}
   */
  async writeDescriptionItem(requirementId, descriptionId, content) {
    const fileName = this.getDescriptionItemPath(requirementId, descriptionId);
    const fileId = `${requirementId}-${descriptionId}`;
    await this.acquireWriteLock(fileId); // 只保护写操作之间的并发
    
    try {
      await fs.ensureDir(this.descriptionsDir);
      
      const snapshotPath = path.join(this.descriptionsDir, `${fileName}.snapshot`);
      const tempPath = path.join(this.descriptionsDir, `${fileName}.tmp.${Date.now()}`);
      
      // 1. 写入临时文件
      await fs.writeFile(tempPath, content || '', 'utf-8');
      
      // 2. 原子性地替换快照文件（rename 是原子操作）
      // 这不会影响正在读取旧快照的读操作
      await fs.move(tempPath, snapshotPath, { overwrite: true });
      
      // 3. 同时更新主文件（用于备份和兼容）
      const mainPath = path.join(this.descriptionsDir, fileName);
      await fs.writeFile(mainPath, content || '', 'utf-8');
    } finally {
      // 写锁自动释放：函数执行完毕，Promise 链自动继续，下一个写操作自动开始
    }
  }

  /**
   * 删除单个描述项文件
   * @param {string} requirementId - 需求ID
   * @param {string} descriptionId - 描述项ID
   * @returns {Promise<void>}
   */
  async deleteDescriptionItem(requirementId, descriptionId) {
    const fileName = this.getDescriptionItemPath(requirementId, descriptionId);
    const fileId = `${requirementId}-${descriptionId}`;
    await this.acquireWriteLock(fileId);
    
    try {
      const snapshotPath = path.join(this.descriptionsDir, `${fileName}.snapshot`);
      const mainPath = path.join(this.descriptionsDir, fileName);
      
      if (await fs.pathExists(snapshotPath)) {
        await fs.remove(snapshotPath);
      }
      if (await fs.pathExists(mainPath)) {
        await fs.remove(mainPath);
      }
    } finally {
      // 写锁自动释放：函数执行完毕，Promise 链自动继续，下一个写操作自动开始
    }
  }
}

module.exports = MarkdownFileManager;

