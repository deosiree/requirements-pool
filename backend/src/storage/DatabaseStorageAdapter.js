const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs-extra');
const StorageInterface = require('./StorageInterface');
const MarkdownFileManager = require('./MarkdownFileManager');

/**
 * 数据库存储适配器
 * 使用 SQLite 存储需求数据，Markdown 内容存储在文件系统中
 */
class DatabaseStorageAdapter extends StorageInterface {
  constructor(config) {
    super();
    this.config = config.database;
    this.db = null;
    this.markdownManager = new MarkdownFileManager(this.config.descriptionsDir);
  }

  /**
   * 初始化数据库
   * 创建数据库文件、表结构和索引
   */
  async initialize() {
    // 确保数据库目录存在
    const dbDir = path.dirname(this.config.path);
    await fs.ensureDir(dbDir);
    
    // 确保 descriptions 目录存在
    await fs.ensureDir(this.config.descriptionsDir);

    // 连接数据库
    this.db = new Database(this.config.path);

    // 创建表结构
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS ${this.config.tableName} (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        descriptionPath TEXT,
        category TEXT,
        priority TEXT,
        status TEXT,
        difficulty TEXT,
        notes TEXT,
        impact TEXT,
        affectedProjects TEXT,
        dependencies TEXT,
        tags TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      -- 创建索引以优化查询性能
      CREATE INDEX IF NOT EXISTS idx_status ON ${this.config.tableName}(status);
      CREATE INDEX IF NOT EXISTS idx_priority ON ${this.config.tableName}(priority);
      CREATE INDEX IF NOT EXISTS idx_category ON ${this.config.tableName}(category);
      CREATE INDEX IF NOT EXISTS idx_difficulty ON ${this.config.tableName}(difficulty);
      CREATE INDEX IF NOT EXISTS idx_createdAt ON ${this.config.tableName}(createdAt);
      CREATE INDEX IF NOT EXISTS idx_updatedAt ON ${this.config.tableName}(updatedAt);
    `);
  }

  /**
   * 插入单条需求
   * 使用事务确保数据库和文件的一致性
   * @param {Object} requirement - 需求对象
   * @returns {Promise<Object>} 插入的需求对象
   */
  async insert(requirement) {
    if (!this.db) {
      await this.initialize();
    }

    // 先执行数据库事务（有事务保证）
    const transaction = this.db.transaction((req) => {
      const descriptionPath = this.markdownManager.getDescriptionPath(req.id);
      const insertStmt = this.db.prepare(`
        INSERT INTO ${this.config.tableName} (
          id, title, descriptionPath, category, priority, status, difficulty,
          notes, impact, affectedProjects, dependencies, tags, createdAt, updatedAt
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `);

      insertStmt.run(
        req.id,
        req.title,
        descriptionPath,
        req.category || null,
        req.priority || null,
        req.status || null,
        req.difficulty || null,
        req.notes || null,
        JSON.stringify(req.impact || {}),
        JSON.stringify(req.affectedProjects || []),
        JSON.stringify(req.dependencies || []),
        JSON.stringify(req.tags || []),
        req.createdAt,
        req.updatedAt
      );
    });

    try {
      // 1. 先插入数据库
      transaction(requirement);

      // 2. 数据库成功后再写入文件
      if (requirement.description) {
        await this.markdownManager.writeDescription(requirement.id, requirement.description);
      }

      // 返回插入的需求对象
      return {
        ...requirement,
        description: requirement.description || ''
      };
    } catch (error) {
      // 如果文件写入失败，数据库事务已经提交，但这是可接受的
      // 因为数据库记录已经存在，文件可以后续补充
      // 如果数据库失败，事务会自动回滚
      throw error;
    }
  }

  /**
   * 更新单条需求
   * @param {string} id - 需求ID
   * @param {Object} updates - 更新字段
   * @returns {Promise<Object>} 更新后的需求对象
   */
  async update(id, updates) {
    if (!this.db) {
      await this.initialize();
    }

    // ✅ 优化：只检查需求是否存在（只查询 id，不读取完整数据）
    const checkStmt = this.db.prepare(`SELECT id FROM ${this.config.tableName} WHERE id = ?`);
    const exists = checkStmt.get(id);
    if (!exists) {
      throw new Error(`需求 ID ${id} 不存在`);
    }

    // ✅ 优化：只在需要时读取 description（如果 updates 中有 description 字段）
    let descriptionChanged = false;
    let existingDescription = '';
    
    if (updates.hasOwnProperty('description')) {
      // 只读取 description，不读取其他字段
      existingDescription = await this.markdownManager.readDescription(id);
      descriptionChanged = updates.description !== existingDescription;
    }

    // ✅ 优化：直接更新数据库，不读取完整数据
    const updatedAt = updates.updatedAt || new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    // 先执行数据库事务
    const transaction = this.db.transaction((req) => {
      const descriptionPath = this.markdownManager.getDescriptionPath(req.id);
      const updateStmt = this.db.prepare(`
        UPDATE ${this.config.tableName} SET
          title = COALESCE(?, title),
          descriptionPath = ?,
          category = COALESCE(?, category),
          priority = COALESCE(?, priority),
          status = COALESCE(?, status),
          difficulty = COALESCE(?, difficulty),
          notes = COALESCE(?, notes),
          impact = COALESCE(?, impact),
          affectedProjects = COALESCE(?, affectedProjects),
          dependencies = COALESCE(?, dependencies),
          tags = COALESCE(?, tags),
          updatedAt = ?
        WHERE id = ?
      `);

      updateStmt.run(
        updates.title || null,
        descriptionPath,
        updates.category || null,
        updates.priority || null,
        updates.status || null,
        updates.difficulty || null,
        updates.notes || null,
        updates.impact ? JSON.stringify(updates.impact) : null,
        updates.affectedProjects ? JSON.stringify(updates.affectedProjects) : null,
        updates.dependencies ? JSON.stringify(updates.dependencies) : null,
        updates.tags ? JSON.stringify(updates.tags) : null,
        updatedAt,
        req.id
      );
    });

    try {
      // 1. 先更新数据库
      transaction({ id, updates });

      // 2. 如果 description 有变化，更新文件
      if (descriptionChanged) {
        await this.markdownManager.writeDescription(id, updates.description || '');
      }

      // ✅ 优化：只返回更新后的字段，不返回完整的对象（避免序列化大对象和循环引用）
      return {
        id,
        ...updates,
        updatedAt
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * 删除单条需求
   * @param {string} id - 需求ID
   * @returns {Promise<boolean>} 删除是否成功
   */
  async delete(id) {
    if (!this.db) {
      await this.initialize();
    }

    // 先检查是否存在
    const existing = await this.queryById(id);
    if (!existing) {
      throw new Error(`需求 ID ${id} 不存在`);
    }

    // 先删除数据库记录
    const deleteStmt = this.db.prepare(`DELETE FROM ${this.config.tableName} WHERE id = ?`);
    deleteStmt.run(id);

    // 然后删除文件（如果文件删除失败不影响数据库一致性）
    try {
      await this.markdownManager.deleteDescription(id);
    } catch (error) {
      // 文件删除失败不影响数据库操作，记录警告即可
      console.warn(`删除 Markdown 文件失败 (${id}):`, error.message);
    }

    return true;
  }

  /**
   * 加载所有需求数据
   * 从数据库查询，并读取对应的 Markdown 文件内容
   * @param {boolean} includeDescription - 是否读取 description 文件，默认 false
   */
  async loadAll(includeDescription = false) {
    if (!this.db) {
      await this.initialize();
    }

    const stmt = this.db.prepare(`SELECT * FROM ${this.config.tableName} ORDER BY updatedAt DESC`);
    const rows = stmt.all();

    // 根据 includeDescription 参数决定是否读取文件
    const requirements = await Promise.all(rows.map(async (row) => {
      const requirement = {
        id: row.id,
        title: row.title,
        category: row.category,
        priority: row.priority,
        status: row.status,
        difficulty: row.difficulty,
        notes: row.notes || '',
        impact: row.impact ? JSON.parse(row.impact) : {},
        affectedProjects: row.affectedProjects ? JSON.parse(row.affectedProjects) : [],
        dependencies: row.dependencies ? JSON.parse(row.dependencies) : [],
        tags: row.tags ? JSON.parse(row.tags) : [],
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
      };

      // 只在需要时从文件读取 description 内容
      if (includeDescription) {
        if (row.descriptionPath) {
          requirement.description = await this.markdownManager.readDescription(row.id);
        } else {
          requirement.description = '';
        }
      } else {
        // 不读取文件，description 字段不设置或设为空字符串
        requirement.description = '';
      }

      return requirement;
    }));

    // 计算元数据
    const metadata = {
      createdAt: requirements.length > 0 
        ? requirements[requirements.length - 1].createdAt 
        : new Date().toISOString(),
      lastUpdated: requirements.length > 0
        ? requirements[0].updatedAt
        : new Date().toISOString(),
      totalCount: requirements.length
    };

    return {
      requirements,
      metadata
    };
  }

  /**
   * 保存所有需求数据
   * 使用事务批量保存/更新
   */
  async saveAll(data) {
    if (!this.db) {
      await this.initialize();
    }

    // 先批量写入所有 Markdown 文件（在事务前完成）
    const fileWritePromises = data.requirements.map(req => {
      if (req.description) {
        return this.markdownManager.writeDescription(req.id, req.description);
      }
      return Promise.resolve();
    });
    await Promise.all(fileWritePromises);

    // 然后执行数据库事务
    const transaction = this.db.transaction((requirements) => {
      // 先删除所有现有数据
      const deleteStmt = this.db.prepare(`DELETE FROM ${this.config.tableName}`);
      deleteStmt.run();

      // 批量插入
      const insertStmt = this.db.prepare(`
        INSERT INTO ${this.config.tableName} (
          id, title, descriptionPath, category, priority, status, difficulty,
          notes, impact, affectedProjects, dependencies, tags, createdAt, updatedAt
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `);

      for (const req of requirements) {
        // 生成 descriptionPath
        const descriptionPath = this.markdownManager.getDescriptionPath(req.id);

        insertStmt.run(
          req.id,
          req.title,
          descriptionPath,
          req.category || null,
          req.priority || null,
          req.status || null,
          req.difficulty || null,
          req.notes || null,
          JSON.stringify(req.impact || {}),
          JSON.stringify(req.affectedProjects || []),
          JSON.stringify(req.dependencies || []),
          JSON.stringify(req.tags || []),
          req.createdAt,
          req.updatedAt
        );
      }
    });

    transaction(data.requirements);
  }

  /**
   * 读取 Markdown 文件内容
   */
  async readDescription(id) {
    return await this.markdownManager.readDescription(id);
  }

  /**
   * 写入 Markdown 文件内容
   */
  async writeDescription(id, content) {
    return await this.markdownManager.writeDescription(id, content);
  }

  /**
   * 删除 Markdown 文件
   */
  async deleteDescription(id) {
    return await this.markdownManager.deleteDescription(id);
  }

  /**
   * 通用查询方法（内部方法）
   * @param {string} whereClause - WHERE 子句，如 "status = ?"
   * @param {Array} params - 查询参数数组
   * @param {boolean} includeDescription - 是否读取 description，默认 false
   * @returns {Promise<Array>} 需求数组
   */
  async _queryRequirements(whereClause, params, includeDescription = false) {
    if (!this.db) {
      await this.initialize();
    }

    const stmt = this.db.prepare(
      `SELECT * FROM ${this.config.tableName} WHERE ${whereClause} ORDER BY updatedAt DESC`
    );
    const rows = stmt.all(...params);

    if (includeDescription) {
      return await Promise.all(rows.map(async (row) => {
        const requirement = this._rowToRequirement(row);
        if (row.descriptionPath) {
          requirement.description = await this.markdownManager.readDescription(row.id);
        } else {
          requirement.description = '';
        }
        return requirement;
      }));
    } else {
      // 不读取 description，直接返回
      return rows.map(row => {
        const requirement = this._rowToRequirement(row);
        requirement.description = '';
        return requirement;
      });
    }
  }

  /**
   * 根据状态查询需求（使用索引优化）
   * @param {string} status - 状态值
   * @param {boolean} includeDescription - 是否读取 description，默认 false
   */
  async queryByStatus(status, includeDescription = false) {
    return await this._queryRequirements('status = ?', [status], includeDescription);
  }

  /**
   * 根据优先级查询需求（使用索引优化）
   * @param {string} priority - 优先级值
   * @param {boolean} includeDescription - 是否读取 description，默认 false
   */
  async queryByPriority(priority, includeDescription = false) {
    return await this._queryRequirements('priority = ?', [priority], includeDescription);
  }

  /**
   * 根据分类查询需求（使用索引优化）
   * @param {string} category - 分类值
   * @param {boolean} includeDescription - 是否读取 description，默认 false
   */
  async queryByCategory(category, includeDescription = false) {
    return await this._queryRequirements('category = ?', [category], includeDescription);
  }

  /**
   * 根据难易程度查询需求（使用索引优化）
   * @param {string} difficulty - 难易程度值
   * @param {boolean} includeDescription - 是否读取 description，默认 false
   */
  async queryByDifficulty(difficulty, includeDescription = false) {
    return await this._queryRequirements('difficulty = ?', [difficulty], includeDescription);
  }

  /**
   * 根据 ID 查询单个需求（使用主键索引）
   * 使用通用查询方法，总是读取 description（详情查询需要）
   */
  async queryById(id) {
    const results = await this._queryRequirements('id = ?', [id], true);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * 将数据库行转换为需求对象（内部方法）
   */
  _rowToRequirement(row) {
    return {
      id: row.id,
      title: row.title,
      category: row.category,
      priority: row.priority,
      status: row.status,
      difficulty: row.difficulty,
      notes: row.notes || '',
      impact: row.impact ? JSON.parse(row.impact) : {},
      affectedProjects: row.affectedProjects ? JSON.parse(row.affectedProjects) : [],
      dependencies: row.dependencies ? JSON.parse(row.dependencies) : [],
      tags: row.tags ? JSON.parse(row.tags) : [],
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    };
  }

  /**
   * 关闭数据库连接
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

module.exports = DatabaseStorageAdapter;
