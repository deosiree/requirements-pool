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
   */
  getDescriptionItemPath(requirementId, descriptionId) {
    return `${requirementId}-${descriptionId}.md`;
  }

  /**
   * 读取描述项内容（快照读，完全无锁）
   */
  async readDescriptionItem(requirementId, descriptionId) {
    const fileId = `${requirementId}-${descriptionId}`;
    const snapshotPath = path.join(this.descriptionsDir, `${fileId}.snapshot.md`);
    
    // 完全无锁，直接读取快照文件
    if (await fs.pathExists(snapshotPath)) {
      return await fs.readFile(snapshotPath, 'utf-8');
    }
    
    // 如果快照文件不存在，尝试读取主文件（兼容旧数据）
    const mainPath = path.join(this.descriptionsDir, `${fileId}.md`);
    if (await fs.pathExists(mainPath)) {
      // 首次读取时，创建快照文件
      const content = await fs.readFile(mainPath, 'utf-8');
      await fs.writeFile(snapshotPath, content, 'utf-8');
      return content;
    }
    
    // 兼容旧格式：如果 descriptionId 是 desc_default，尝试读取旧的描述文件
    if (descriptionId === 'desc_default') {
      const oldPath = path.join(this.descriptionsDir, `${requirementId}.md`);
      const oldSnapshotPath = path.join(this.descriptionsDir, `${requirementId}.snapshot.md`);
      
      // 优先读取旧快照文件
      if (await fs.pathExists(oldSnapshotPath)) {
        return await fs.readFile(oldSnapshotPath, 'utf-8');
      }
      
      // 读取旧主文件
      if (await fs.pathExists(oldPath)) {
        const content = await fs.readFile(oldPath, 'utf-8');
        // 为新格式创建快照文件（避免下次再走兼容逻辑）
        await fs.writeFile(snapshotPath, content, 'utf-8');
        return content;
      }
    }
    
    return ''; // 文件不存在返回空字符串
  }

  /**
   * 写入描述项内容（原子更新快照）
   */
  async writeDescriptionItem(requirementId, descriptionId, content) {
    const fileId = `${requirementId}-${descriptionId}`;
    await this.acquireWriteLock(fileId); // 只保护写操作之间的并发
    
    try {
      await fs.ensureDir(this.descriptionsDir);
      
      const snapshotPath = path.join(this.descriptionsDir, `${fileId}.snapshot.md`);
      const tempPath = path.join(this.descriptionsDir, `${fileId}.tmp.${Date.now()}.md`);
      
      // 1. 写入临时文件
      await fs.writeFile(tempPath, content || '', 'utf-8');
      
      // 2. 原子性地替换快照文件（rename 是原子操作）
      await fs.move(tempPath, snapshotPath, { overwrite: true });
      
      // 3. 同时更新主文件（用于备份和兼容）
      const mainPath = path.join(this.descriptionsDir, `${fileId}.md`);
      await fs.writeFile(mainPath, content || '', 'utf-8');
    } finally {
      // 写锁自动释放
    }
  }

  /**
   * 删除描述项文件
   */
  async deleteDescriptionItem(requirementId, descriptionId) {
    const fileId = `${requirementId}-${descriptionId}`;
    await this.acquireWriteLock(fileId);
    
    try {
      const snapshotPath = path.join(this.descriptionsDir, `${fileId}.snapshot.md`);
      const mainPath = path.join(this.descriptionsDir, `${fileId}.md`);
      
      if (await fs.pathExists(snapshotPath)) {
        await fs.remove(snapshotPath);
      }
      if (await fs.pathExists(mainPath)) {
        await fs.remove(mainPath);
      }
    } finally {
      // 写锁自动释放
    }
  }
}

module.exports = MarkdownFileManager;

