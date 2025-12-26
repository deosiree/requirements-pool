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
   * 加载所有需求数据
   * 从数据库查询，并读取对应的 Markdown 文件内容
   */
  async loadAll() {
    if (!this.db) {
      await this.initialize();
    }

    const stmt = this.db.prepare(`SELECT * FROM ${this.config.tableName} ORDER BY createdAt DESC`);
    const rows = stmt.all();

    // 使用 Promise.all 并行读取所有文件的 description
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

      // 从文件读取 description 内容（异步）
      if (row.descriptionPath) {
        requirement.description = await this.markdownManager.readDescription(row.id);
      } else {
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
   * 根据状态查询需求（使用索引优化）
   */
  async queryByStatus(status) {
    if (!this.db) {
      await this.initialize();
    }

    const stmt = this.db.prepare(
      `SELECT * FROM ${this.config.tableName} WHERE status = ? ORDER BY createdAt DESC`
    );
    const rows = stmt.all(status);

    return await Promise.all(rows.map(async (row) => {
      const requirement = this._rowToRequirement(row);
      if (row.descriptionPath) {
        requirement.description = await this.markdownManager.readDescription(row.id);
      } else {
        requirement.description = '';
      }
      return requirement;
    }));
  }

  /**
   * 根据优先级查询需求（使用索引优化）
   */
  async queryByPriority(priority) {
    if (!this.db) {
      await this.initialize();
    }

    const stmt = this.db.prepare(
      `SELECT * FROM ${this.config.tableName} WHERE priority = ? ORDER BY createdAt DESC`
    );
    const rows = stmt.all(priority);

    return await Promise.all(rows.map(async (row) => {
      const requirement = this._rowToRequirement(row);
      if (row.descriptionPath) {
        requirement.description = await this.markdownManager.readDescription(row.id);
      } else {
        requirement.description = '';
      }
      return requirement;
    }));
  }

  /**
   * 根据分类查询需求（使用索引优化）
   */
  async queryByCategory(category) {
    if (!this.db) {
      await this.initialize();
    }

    const stmt = this.db.prepare(
      `SELECT * FROM ${this.config.tableName} WHERE category = ? ORDER BY createdAt DESC`
    );
    const rows = stmt.all(category);

    return await Promise.all(rows.map(async (row) => {
      const requirement = this._rowToRequirement(row);
      if (row.descriptionPath) {
        requirement.description = await this.markdownManager.readDescription(row.id);
      } else {
        requirement.description = '';
      }
      return requirement;
    }));
  }

  /**
   * 根据难易程度查询需求（使用索引优化）
   */
  async queryByDifficulty(difficulty) {
    if (!this.db) {
      await this.initialize();
    }

    const stmt = this.db.prepare(
      `SELECT * FROM ${this.config.tableName} WHERE difficulty = ? ORDER BY createdAt DESC`
    );
    const rows = stmt.all(difficulty);

    return await Promise.all(rows.map(async (row) => {
      const requirement = this._rowToRequirement(row);
      if (row.descriptionPath) {
        requirement.description = await this.markdownManager.readDescription(row.id);
      } else {
        requirement.description = '';
      }
      return requirement;
    }));
  }

  /**
   * 根据 ID 查询单个需求（使用主键索引）
   */
  async queryById(id) {
    if (!this.db) {
      await this.initialize();
    }

    const stmt = this.db.prepare(
      `SELECT * FROM ${this.config.tableName} WHERE id = ?`
    );
    const row = stmt.get(id);

    if (!row) {
      return null;
    }

    const requirement = this._rowToRequirement(row);
    if (row.descriptionPath) {
      requirement.description = await this.markdownManager.readDescription(row.id);
    } else {
      requirement.description = '';
    }

    return requirement;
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
