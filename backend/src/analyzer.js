const chalk = require('chalk');

class RequirementsAnalyzer {
  constructor(requirementsManager) {
    this.manager = requirementsManager;
  }

  // 分析需求对项目的影响
  async analyzeImpact(requirement) {
    const impact = {
      technical: this.analyzeTechnicalImpact(requirement),
      business: this.analyzeBusinessImpact(requirement),
      risk: this.analyzeRisk(requirement),
      dependencies: await this.analyzeDependencies(requirement)
    };

    return impact;
  }

  // 分析技术影响
  analyzeTechnicalImpact(requirement) {
    const description = (requirement.description || '').toLowerCase();
    const title = (requirement.title || '').toLowerCase();
    const text = `${title} ${description}`;

    const impacts = {
      level: '低',
      areas: [],
      suggestions: []
    };

    // 检测关键词
    if (this.containsKeywords(text, ['架构', '架构设计', '重构', '微服务', '分布式'])) {
      impacts.level = '高';
      impacts.areas.push('架构设计');
      impacts.suggestions.push('需要架构评审，可能影响整体系统设计');
    }

    if (this.containsKeywords(text, ['数据库', '表结构', '数据迁移', 'sql'])) {
      impacts.level = impacts.level === '低' ? '中' : impacts.level;
      impacts.areas.push('数据层');
      impacts.suggestions.push('需要数据库设计评审，考虑数据迁移方案');
    }

    if (this.containsKeywords(text, ['api', '接口', '服务', 'rpc'])) {
      impacts.level = impacts.level === '低' ? '中' : impacts.level;
      impacts.areas.push('接口层');
      impacts.suggestions.push('需要接口设计评审，考虑版本兼容性');
    }

    if (this.containsKeywords(text, ['性能', '优化', '缓存', '并发'])) {
      impacts.level = impacts.level === '低' ? '中' : impacts.level;
      impacts.areas.push('性能');
      impacts.suggestions.push('需要性能测试，评估对系统性能的影响');
    }

    if (this.containsKeywords(text, ['安全', '权限', '认证', '加密'])) {
      impacts.level = '高';
      impacts.areas.push('安全性');
      impacts.suggestions.push('需要安全评审，确保符合安全规范');
    }

    if (this.containsKeywords(text, ['前端', 'ui', '界面', '组件'])) {
      impacts.areas.push('前端');
      impacts.suggestions.push('需要UI/UX评审，考虑用户体验');
    }

    if (this.containsKeywords(text, ['测试', '自动化', '单元测试'])) {
      impacts.areas.push('测试');
      impacts.suggestions.push('需要更新测试用例，考虑自动化测试');
    }

    return impacts;
  }

  // 分析业务影响
  analyzeBusinessImpact(requirement) {
    const description = (requirement.description || '').toLowerCase();
    const title = (requirement.title || '').toLowerCase();
    const text = `${title} ${description}`;

    const impacts = {
      level: '中',
      value: [],
      users: [],
      suggestions: []
    };

    if (this.containsKeywords(text, ['用户', '客户', '体验'])) {
      impacts.value.push('用户体验提升');
      impacts.users.push('终端用户');
    }

    if (this.containsKeywords(text, ['收入', '付费', '商业化', '盈利'])) {
      impacts.level = '高';
      impacts.value.push('商业价值');
      impacts.suggestions.push('需要商业价值评估，考虑ROI');
    }

    if (this.containsKeywords(text, ['效率', '自动化', '节省时间'])) {
      impacts.value.push('效率提升');
      impacts.users.push('内部用户');
    }

    if (this.containsKeywords(text, ['合规', '法规', '标准'])) {
      impacts.level = '高';
      impacts.value.push('合规性');
      impacts.suggestions.push('需要合规性审查，确保符合法规要求');
    }

    return impacts;
  }

  // 分析风险
  analyzeRisk(requirement) {
    const description = (requirement.description || '').toLowerCase();
    const title = (requirement.title || '').toLowerCase();
    const text = `${title} ${description}`;

    const risks = {
      level: '低',
      factors: [],
      mitigation: []
    };

    if (this.containsKeywords(text, ['重构', '迁移', '替换'])) {
      risks.level = '高';
      risks.factors.push('系统变更风险');
      risks.mitigation.push('建议分阶段实施，制定回滚方案');
    }

    if (this.containsKeywords(text, ['第三方', '外部', '依赖'])) {
      risks.level = risks.level === '低' ? '中' : risks.level;
      risks.factors.push('外部依赖风险');
      risks.mitigation.push('评估第三方服务的稳定性和支持情况');
    }

    if (this.containsKeywords(text, ['数据', '迁移', '备份'])) {
      risks.level = '高';
      risks.factors.push('数据风险');
      risks.mitigation.push('制定详细的数据迁移和备份方案');
    }

    if (requirement.dependencies && requirement.dependencies.length > 0) {
      risks.level = risks.level === '低' ? '中' : risks.level;
      risks.factors.push('依赖关系复杂');
      risks.mitigation.push('梳理依赖关系，确定实施顺序');
    }

    return risks;
  }

  // 分析依赖关系
  async analyzeDependencies(requirement) {
    const allRequirements = await this.manager.getAllRequirements();
    const dependencies = {
      blocks: [],
      blockedBy: [],
      related: []
    };

    // 查找被当前需求阻塞的需求
    allRequirements.forEach(req => {
      if (req.dependencies && req.dependencies.includes(requirement.id)) {
        dependencies.blocks.push({
          id: req.id,
          title: req.title,
          priority: req.priority
        });
      }
    });

    // 查找阻塞当前需求的需求
    if (requirement.dependencies && requirement.dependencies.length > 0) {
      requirement.dependencies.forEach(depId => {
        const dep = allRequirements.find(r => r.id === depId);
        if (dep) {
          dependencies.blockedBy.push({
            id: dep.id,
            title: dep.title,
            status: dep.status,
            priority: dep.priority
          });
        }
      });
    }

    // 查找相关需求（基于标签和分类）
    allRequirements.forEach(req => {
      if (req.id !== requirement.id) {
        const commonTags = requirement.tags?.filter(tag => req.tags?.includes(tag)) || [];
        if (commonTags.length > 0 || req.category === requirement.category) {
          dependencies.related.push({
            id: req.id,
            title: req.title,
            category: req.category,
            commonTags: commonTags
          });
        }
      }
    });

    return dependencies;
  }

  // 评估优先级建议
  async evaluatePriority(requirement) {
    const impact = await this.analyzeImpact(requirement);
    let suggestedPriority = requirement.priority || '中';
    const reasons = [];

    // 基于技术影响
    if (impact.technical.level === '高') {
      suggestedPriority = '高';
      reasons.push('技术影响高，需要架构评审');
    }

    // 基于业务影响
    if (impact.business.level === '高') {
      suggestedPriority = '高';
      reasons.push('业务价值高，直接影响收入或合规');
    }

    // 基于风险
    if (impact.risk.level === '高') {
      suggestedPriority = '高';
      reasons.push('风险较高，需要提前规划');
    }

    // 基于依赖关系
    if (impact.dependencies.blocks.length > 0) {
      suggestedPriority = '高';
      reasons.push(`阻塞了 ${impact.dependencies.blocks.length} 个其他需求`);
    }

    // 基于被阻塞状态
    if (impact.dependencies.blockedBy.length > 0) {
      const highPriorityBlockers = impact.dependencies.blockedBy.filter(
        d => d.priority === '高' && d.status !== '已完成'
      );
      if (highPriorityBlockers.length > 0) {
        reasons.push(`被高优先级需求阻塞，需先完成依赖项`);
      }
    }

    return {
      suggestedPriority,
      currentPriority: requirement.priority,
      reasons,
      shouldChange: suggestedPriority !== requirement.priority
    };
  }

  // 生成架构建议
  async generateArchitectureSuggestions(requirement) {
    const suggestions = [];
    const impact = await this.analyzeImpact(requirement);

    if (impact.technical.level === '高') {
      suggestions.push({
        type: '架构设计',
        content: '建议进行架构设计评审，考虑以下方面：',
        details: [
          '系统可扩展性和可维护性',
          '技术选型和架构模式',
          '与其他系统的集成方式',
          '性能和容量规划'
        ]
      });
    }

    if (impact.technical.areas.includes('数据层')) {
      suggestions.push({
        type: '数据设计',
        content: '数据层设计建议：',
        details: [
          '数据模型设计',
          '数据迁移策略',
          '数据一致性保证',
          '备份和恢复方案'
        ]
      });
    }

    if (impact.risk.level === '高') {
      suggestions.push({
        type: '风险管理',
        content: '风险控制建议：',
        details: [
          '制定详细的风险评估报告',
          '设计分阶段实施计划',
          '准备回滚方案',
          '建立监控和告警机制'
        ]
      });
    }

    if (impact.dependencies.blockedBy.length > 0) {
      suggestions.push({
        type: '依赖管理',
        content: '依赖关系管理：',
        details: [
          `需要先完成 ${impact.dependencies.blockedBy.length} 个依赖需求`,
          '制定依赖需求的实施时间表',
          '考虑并行开发的可行性'
        ]
      });
    }

    return suggestions;
  }

  // 辅助方法：检查关键词
  containsKeywords(text, keywords) {
    return keywords.some(keyword => text.includes(keyword.toLowerCase()));
  }

  // 打印分析报告
  async printAnalysisReport(requirement) {
    const impact = await this.analyzeImpact(requirement);
    const priorityEval = await this.evaluatePriority(requirement);
    const archSuggestions = await this.generateArchitectureSuggestions(requirement);

    console.log('\n' + chalk.bold.cyan('='.repeat(60)));
    console.log(chalk.bold.cyan(`需求分析报告: ${requirement.title}`));
    console.log(chalk.bold.cyan('='.repeat(60)));

    // 基本信息
    console.log(chalk.bold('\n📋 基本信息'));
    console.log(`  ID: ${requirement.id}`);
    console.log(`  分类: ${requirement.category}`);
    console.log(`  当前优先级: ${this.getPriorityColor(requirement.priority)}`);
    console.log(`  状态: ${requirement.status}`);
    console.log(`  创建时间: ${requirement.createdAt}`);

    // 技术影响
    console.log(chalk.bold('\n🔧 技术影响分析'));
    console.log(`  影响级别: ${this.getLevelColor(impact.technical.level)}`);
    if (impact.technical.areas.length > 0) {
      console.log(`  影响领域: ${impact.technical.areas.join(', ')}`);
    }
    if (impact.technical.suggestions.length > 0) {
      impact.technical.suggestions.forEach(s => {
        console.log(`  💡 ${s}`);
      });
    }

    // 业务影响
    console.log(chalk.bold('\n💼 业务影响分析'));
    console.log(`  影响级别: ${this.getLevelColor(impact.business.level)}`);
    if (impact.business.value.length > 0) {
      console.log(`  业务价值: ${impact.business.value.join(', ')}`);
    }
    if (impact.business.users.length > 0) {
      console.log(`  影响用户: ${impact.business.users.join(', ')}`);
    }
    if (impact.business.suggestions.length > 0) {
      impact.business.suggestions.forEach(s => {
        console.log(`  💡 ${s}`);
      });
    }

    // 风险评估
    console.log(chalk.bold('\n⚠️  风险评估'));
    console.log(`  风险级别: ${this.getLevelColor(impact.risk.level)}`);
    if (impact.risk.factors.length > 0) {
      console.log(`  风险因素: ${impact.risk.factors.join(', ')}`);
    }
    if (impact.risk.mitigation.length > 0) {
      impact.risk.mitigation.forEach(m => {
        console.log(`  🛡️  ${m}`);
      });
    }

    // 依赖关系
    console.log(chalk.bold('\n🔗 依赖关系'));
    if (impact.dependencies.blockedBy.length > 0) {
      console.log(`  被以下需求阻塞 (${impact.dependencies.blockedBy.length}):`);
      impact.dependencies.blockedBy.forEach(dep => {
        console.log(`    - [${dep.id}] ${dep.title} (${dep.status}, ${dep.priority})`);
      });
    }
    if (impact.dependencies.blocks.length > 0) {
      console.log(`  阻塞以下需求 (${impact.dependencies.blocks.length}):`);
      impact.dependencies.blocks.forEach(blocked => {
        console.log(`    - [${blocked.id}] ${blocked.title} (${blocked.priority})`);
      });
    }
    if (impact.dependencies.related.length > 0) {
      console.log(`  相关需求 (${impact.dependencies.related.length}):`);
      impact.dependencies.related.slice(0, 5).forEach(rel => {
        console.log(`    - [${rel.id}] ${rel.title}`);
      });
    }
    if (impact.dependencies.blockedBy.length === 0 && 
        impact.dependencies.blocks.length === 0 && 
        impact.dependencies.related.length === 0) {
      console.log('  无依赖关系');
    }

    // 优先级建议
    console.log(chalk.bold('\n⭐ 优先级评估'));
    console.log(`  当前优先级: ${this.getPriorityColor(priorityEval.currentPriority)}`);
    console.log(`  建议优先级: ${this.getPriorityColor(priorityEval.suggestedPriority)}`);
    if (priorityEval.shouldChange) {
      console.log(chalk.yellow('  ⚠️  建议调整优先级！'));
    }
    if (priorityEval.reasons.length > 0) {
      console.log('  原因:');
      priorityEval.reasons.forEach(r => {
        console.log(`    • ${r}`);
      });
    }

    // 架构建议
    if (archSuggestions.length > 0) {
      console.log(chalk.bold('\n🏗️  架构建议'));
      archSuggestions.forEach(suggestion => {
        console.log(`\n  ${chalk.bold(suggestion.type)}:`);
        console.log(`  ${suggestion.content}`);
        suggestion.details.forEach(detail => {
          console.log(`    • ${detail}`);
        });
      });
    }

    console.log('\n' + chalk.bold.cyan('='.repeat(60)) + '\n');

    return {
      impact,
      priorityEval,
      archSuggestions
    };
  }

  getPriorityColor(priority) {
    const colors = {
      '高': chalk.red.bold(priority),
      '中': chalk.yellow.bold(priority),
      '低': chalk.green.bold(priority)
    };
    return colors[priority] || priority;
  }

  getLevelColor(level) {
    const colors = {
      '高': chalk.red.bold(level),
      '中': chalk.yellow.bold(level),
      '低': chalk.green.bold(level)
    };
    return colors[level] || level;
  }
}

module.exports = RequirementsAnalyzer;

