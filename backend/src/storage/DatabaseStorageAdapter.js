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
        descriptionItems TEXT,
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

    // 为现有数据库添加descriptionItems字段（如果不存在）
    // 使用PRAGMA table_info检查字段是否存在
    try {
      const tableInfo = this.db.prepare(`PRAGMA table_info(${this.config.tableName})`).all();
      const hasDescriptionItems = tableInfo.some(col => col.name === 'descriptionItems');
      
      if (!hasDescriptionItems) {
        this.db.exec(`ALTER TABLE ${this.config.tableName} ADD COLUMN descriptionItems TEXT`);
      }
    } catch (error) {
      // 如果表不存在或其他错误，忽略（表会在CREATE TABLE IF NOT EXISTS中创建）
      console.warn('添加descriptionItems字段时出现警告:', error.message);
    }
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

    // 处理descriptionItems：如果存在则使用，否则保持为null（向后兼容）
    let descriptionItems = requirement.descriptionItems;
    let descriptionPath = this.markdownManager.getDescriptionPath(requirement.id);

    // 如果没有descriptionItems，但有description（向后兼容）
    // 注意：不自动转换，保持旧格式，descriptionItems为null

    // 先执行数据库事务（有事务保证）
    const transaction = this.db.transaction((req) => {
      const insertStmt = this.db.prepare(`
        INSERT INTO ${this.config.tableName} (
          id, title, descriptionPath, descriptionItems, category, priority, status, difficulty,
          notes, impact, affectedProjects, dependencies, tags, createdAt, updatedAt
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `);

      insertStmt.run(
        req.id,
        req.title,
        descriptionPath,
        req.descriptionItems ? JSON.stringify(req.descriptionItems) : null,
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
      transaction({
        ...requirement,
        descriptionItems: descriptionItems
      });

      // 2. 数据库成功后再写入文件
      if (descriptionItems && Array.isArray(descriptionItems) && descriptionItems.length > 0) {
        // 为每个描述项创建文件
        // 注意：保存到数据库的descriptionItems只包含元数据（id、title、filePath），不包含content
        const metadataOnly = descriptionItems.map(item => ({
          id: item.id,
          title: item.title || `描述项 ${descriptionItems.indexOf(item) + 1}`,
          filePath: item.filePath || this.markdownManager.getDescriptionItemPath(requirement.id, item.id)
        }));
        
        // 更新数据库中的descriptionItems（只保存元数据）
        const updateStmt = this.db.prepare(`UPDATE ${this.config.tableName} SET descriptionItems = ? WHERE id = ?`);
        updateStmt.run(JSON.stringify(metadataOnly), requirement.id);
        
        // 为每个描述项创建文件
        for (const item of descriptionItems) {
          const content = item.content || '';
          await this.markdownManager.writeDescriptionItem(
            requirement.id,
            item.id,
            content
          );
        }
        // 如果有descriptionItems，不写入旧的description文件
      } else if (requirement.description) {
        // 向后兼容：写入单个description文件（旧格式）
        await this.markdownManager.writeDescription(requirement.id, requirement.description);
      }

      // 返回插入的需求对象
      return {
        ...requirement,
        descriptionItems: descriptionItems || [],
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

    // 处理descriptionItems更新
    let descriptionItemsChanged = false;
    let existingDescriptionItems = null;
    
    // 读取现有的descriptionItems（如果需要更新）
    if (updates.hasOwnProperty('descriptionItems')) {
      const row = this.db.prepare(`SELECT descriptionItems FROM ${this.config.tableName} WHERE id = ?`).get(id);
      if (row && row.descriptionItems) {
        try {
          existingDescriptionItems = JSON.parse(row.descriptionItems);
        } catch (e) {
          existingDescriptionItems = null;
        }
      }
      descriptionItemsChanged = true;
    }

    // ✅ 优化：只在需要时读取 description（如果 updates 中有 description 字段，且没有descriptionItems）
    let descriptionChanged = false;
    let existingDescription = '';
    
    if (updates.hasOwnProperty('description') && !updates.hasOwnProperty('descriptionItems')) {
      // 只读取 description，不读取其他字段
      existingDescription = await this.markdownManager.readDescription(id);
      descriptionChanged = updates.description !== existingDescription;
    }

    // ✅ 优化：直接更新数据库，不读取完整数据
    const updatedAt = updates.updatedAt || new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    // 处理descriptionItems：如果存在则使用，否则保持原值
    let descriptionItemsToSave = null;
    if (updates.hasOwnProperty('descriptionItems')) {
      descriptionItemsToSave = updates.descriptionItems;
    } else if (updates.hasOwnProperty('description') && !existingDescriptionItems) {
      // 向后兼容：从description转换为descriptionItems
      const generateId = () => `desc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      descriptionItemsToSave = [{
        id: generateId(),
        title: '描述项 1',
        filePath: this.markdownManager.getDescriptionItemPath(id, generateId())
      }];
    }
    
    // 先执行数据库事务
    const transaction = this.db.transaction((req) => {
      const descriptionPath = this.markdownManager.getDescriptionPath(req.id);
      const updateStmt = this.db.prepare(`
        UPDATE ${this.config.tableName} SET
          title = COALESCE(?, title),
          descriptionPath = ?,
          descriptionItems = COALESCE(?, descriptionItems),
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
        descriptionItemsToSave ? JSON.stringify(descriptionItemsToSave) : null,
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

      // 2. 如果 descriptionItems 有变化，更新文件
      if (descriptionItemsChanged && descriptionItemsToSave) {
        // 保存到数据库的descriptionItems只包含元数据（id、title、filePath），不包含content
        const metadataOnly = descriptionItemsToSave.map(item => ({
          id: item.id,
          title: item.title || `描述项 ${descriptionItemsToSave.indexOf(item) + 1}`,
          filePath: item.filePath || this.markdownManager.getDescriptionItemPath(id, item.id)
        }));
        
        // 更新数据库中的descriptionItems（只保存元数据）
        const updateStmt = this.db.prepare(`UPDATE ${this.config.tableName} SET descriptionItems = ? WHERE id = ?`);
        updateStmt.run(JSON.stringify(metadataOnly), id);
        
        // 获取现有的描述项ID集合
        const existingIds = existingDescriptionItems 
          ? new Set(existingDescriptionItems.map(item => item.id))
          : new Set();
        const newIds = new Set(descriptionItemsToSave.map(item => item.id));

        // 删除不存在的描述项文件
        for (const existingItem of (existingDescriptionItems || [])) {
          if (!newIds.has(existingItem.id)) {
            await this.markdownManager.deleteDescriptionItem(id, existingItem.id);
          }
        }

        // 创建或更新描述项文件（只有当item明确包含content字段时才更新文件）
        for (const item of descriptionItemsToSave) {
          // 只有当item明确包含content字段时才写入文件（用于更新内容）
          // 如果只有元数据更新（如title），不更新文件内容
          if (item.hasOwnProperty('content')) {
            await this.markdownManager.writeDescriptionItem(id, item.id, item.content || '');
          }
          // 如果item没有content字段，说明只是元数据更新，不更新文件
        }
      } else if (descriptionChanged) {
        // 向后兼容：更新单个description文件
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

    // 先检查是否存在，并获取descriptionItems
    const existing = await this.queryById(id);
    if (!existing) {
      throw new Error(`需求 ID ${id} 不存在`);
    }

    // 先删除数据库记录
    const deleteStmt = this.db.prepare(`DELETE FROM ${this.config.tableName} WHERE id = ?`);
    deleteStmt.run(id);

    // 然后删除文件（如果文件删除失败不影响数据库一致性）
    try {
      // 删除所有描述项文件
      if (existing.descriptionItems && Array.isArray(existing.descriptionItems)) {
        for (const item of existing.descriptionItems) {
          try {
            await this.markdownManager.deleteDescriptionItem(id, item.id);
          } catch (error) {
            console.warn(`删除描述项文件失败 (${id}-${item.id}):`, error.message);
          }
        }
      }
      
      // 向后兼容：删除旧的description文件
      await this.markdownManager.deleteDescription(id);
    } catch (error) {
      // 文件删除失败不影响数据库操作，记录警告即可
      console.warn(`删除 Markdown 文件失败 (${id}):`, error.message);
    }

    return true;
  }

  /**
   * 批量删除需求
   * @param {Array<string>} ids - 需求ID数组
   * @returns {Promise<Object>} 删除结果 { deletedCount, failedIds, totalRequested }
   */
  async deleteBatch(ids) {
    if (!this.db) {
      await this.initialize();
    }

    if (!Array.isArray(ids) || ids.length === 0) {
      return { deletedCount: 0, failedIds: [], totalRequested: 0 };
    }

    // 去重
    const uniqueIds = [...new Set(ids)];
    const failedIds = [];

    // 批量查询所有需要删除的需求，获取 descriptionItems（使用批量查询优化性能）
    let requirementsToDelete = [];
    try {
      requirementsToDelete = await this.queryByIds(uniqueIds);
      
      // 找出不存在的ID
      const foundIds = new Set(requirementsToDelete.map(req => req.id));
      for (const id of uniqueIds) {
        if (!foundIds.has(id)) {
          failedIds.push(id);
        }
      }
    } catch (error) {
      // 如果批量查询失败，所有ID都标记为失败
      console.error('批量查询需求失败:', error.message);
      failedIds.push(...uniqueIds);
    }

    // 如果没有需要删除的需求，直接返回
    if (requirementsToDelete.length === 0) {
      return {
        deletedCount: 0,
        failedIds,
        totalRequested: uniqueIds.length
      };
    }

    // 使用事务批量删除数据库记录（使用 IN 子句一次性删除）
    const idsToDelete = requirementsToDelete.map(req => req.id);
    
    // 使用 IN 子句一次性删除所有记录，性能更好
    const placeholders = idsToDelete.map(() => '?').join(',');
    const deleteSql = `DELETE FROM ${this.config.tableName} WHERE id IN (${placeholders})`;
    
    const transaction = this.db.transaction((idsArray) => {
      const deleteStmt = this.db.prepare(deleteSql);
      deleteStmt.run(...idsArray);
    });

    try {
      // 执行事务批量删除
      transaction(idsToDelete);

      // 删除对应的 Markdown 文件（文件删除失败不影响数据库操作）
      for (const requirement of requirementsToDelete) {
        try {
          // 删除所有描述项文件
          if (requirement.descriptionItems && Array.isArray(requirement.descriptionItems)) {
            for (const item of requirement.descriptionItems) {
              try {
                await this.markdownManager.deleteDescriptionItem(requirement.id, item.id);
              } catch (error) {
                console.warn(`删除描述项文件失败 (${requirement.id}-${item.id}):`, error.message);
              }
            }
          }
          
          // 向后兼容：删除旧的description文件
          await this.markdownManager.deleteDescription(requirement.id);
        } catch (error) {
          console.warn(`删除 Markdown 文件失败 (${requirement.id}):`, error.message);
        }
      }

      return {
        deletedCount: requirementsToDelete.length,
        failedIds,
        totalRequested: uniqueIds.length
      };
    } catch (error) {
      throw new Error(`批量删除失败: ${error.message}`);
    }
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
   * 处理向后兼容：迁移旧的 descriptionPath 格式到 descriptionItems
   * @param {Object} row - 数据库行对象
   * @param {Object} requirement - 需求对象
   * @returns {Promise<Object>} 处理后的需求对象
   */
  async _handleBackwardCompatibility(row, requirement) {
    // 向后兼容：如果只有descriptionPath（没有descriptionItems），执行迁移
    if ((!row.descriptionItems || row.descriptionItems.trim() === '') && row.descriptionPath) {
      // 读取旧的描述文件内容
      const oldDescription = await this.markdownManager.readDescription(row.id);
      
      // 执行迁移：创建描述项文件和更新数据库
      const descId = 'desc_default';
      const descriptionItem = {
        id: descId,
        title: '需求描述',
        filePath: this.markdownManager.getDescriptionItemPath(row.id, descId)
      };
      
      // 创建新的描述项文件
      await this.markdownManager.writeDescriptionItem(row.id, descId, oldDescription);
      
      // 更新数据库，写入 descriptionItems
      const updateStmt = this.db.prepare(`UPDATE ${this.config.tableName} SET descriptionItems = ? WHERE id = ?`);
      updateStmt.run(JSON.stringify([descriptionItem]), row.id);
      
      // 更新返回的需求对象
      requirement.descriptionItems = [descriptionItem];
      requirement.description = '';
    } else {
      // 新格式：不读取descriptionItems的文件内容（懒加载）
      // descriptionItems只包含元数据（id、title、filePath）
      requirement.description = '';
    }
    
    return requirement;
  }

  /**
   * 批量根据ID获取需求
   * @param {Array<string>} ids - 需求ID数组
   * @returns {Promise<Array>} 需求数组（不存在的ID会被跳过）
   */
  async queryByIds(ids) {
    if (!this.db) {
      await this.initialize();
    }

    if (!Array.isArray(ids) || ids.length === 0) {
      return [];
    }

    // 去重
    const uniqueIds = [...new Set(ids)];

    // 使用 IN 子句批量查询
    const placeholders = uniqueIds.map(() => '?').join(',');
    const stmt = this.db.prepare(
      `SELECT * FROM ${this.config.tableName} WHERE id IN (${placeholders})`
    );
    const rows = stmt.all(...uniqueIds);

    // 转换为需求对象并处理向后兼容
    const requirements = await Promise.all(rows.map(async (row) => {
      const requirement = this._rowToRequirement(row);
      return await this._handleBackwardCompatibility(row, requirement);
    }));

    return requirements;
  }

  /**
   * 根据 ID 查询单个需求（使用主键索引）
   * 返回descriptionItems元数据，但不读取文件内容（实现懒加载）
   * 向后兼容：如果只有descriptionPath，仍然读取description内容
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

    // 转换为需求对象（包含descriptionItems元数据，但不读取文件内容）
    const requirement = this._rowToRequirement(row);
    
    // 处理向后兼容
    return await this._handleBackwardCompatibility(row, requirement);
  }

  /**
   * 将数据库行转换为需求对象（内部方法）
   */
  _rowToRequirement(row) {
    // 解析descriptionItems
    let descriptionItems = null;
    if (row.descriptionItems) {
      try {
        descriptionItems = JSON.parse(row.descriptionItems);
      } catch (e) {
        descriptionItems = null;
      }
    }

    // 如果没有descriptionItems但有descriptionPath（向后兼容），转换为descriptionItems格式
    if (!descriptionItems && row.descriptionPath) {
      // 使用固定 ID 'desc_default'，与前端保持一致
      const descId = 'desc_default';
      descriptionItems = [{
        id: descId,
        title: '需求描述',  // 与前端标题保持一致
        filePath: this.markdownManager.getDescriptionItemPath(row.id, descId)
      }];
    }

    return {
      id: row.id,
      title: row.title,
      descriptionItems: descriptionItems || [],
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
