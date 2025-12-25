#!/usr/bin/env node

const inquirer = require('inquirer');
const chalk = require('chalk');
const RequirementsManager = require('./requirementsManager');
const RequirementsAnalyzer = require('./analyzer');

class RequirementsCLI {
  constructor() {
    this.manager = new RequirementsManager();
    this.analyzer = new RequirementsAnalyzer(this.manager);
  }

  async start() {
    const args = process.argv.slice(2);
    const command = args[0] || 'menu';

    switch (command) {
      case 'add':
        await this.addRequirement();
        break;
      case 'list':
        await this.listRequirements();
        break;
      case 'analyze':
        const id = args[1];
        if (id) {
          await this.analyzeRequirement(id);
        } else {
          await this.selectAndAnalyze();
        }
        break;
      case 'update':
        const updateId = args[1];
        if (updateId) {
          await this.updateRequirement(updateId);
        } else {
          await this.selectAndUpdate();
        }
        break;
      case 'delete':
        const deleteId = args[1];
        if (deleteId) {
          await this.deleteRequirement(deleteId);
        } else {
          await this.selectAndDelete();
        }
        break;
      case 'menu':
      default:
        await this.showMenu();
        break;
    }
  }

  async showMenu() {
    console.log(chalk.bold.cyan('\n📋 需求缓冲池管理系统\n'));

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: '请选择操作:',
        choices: [
          { name: '➕ 添加新需求', value: 'add' },
          { name: '📝 查看需求列表', value: 'list' },
          { name: '🔍 分析需求', value: 'analyze' },
          { name: '✏️  更新需求', value: 'update' },
          { name: '🗑️  删除需求', value: 'delete' },
          { name: '❌ 退出', value: 'exit' }
        ]
      }
    ]);

    if (action === 'exit') {
      console.log(chalk.green('\n👋 再见！\n'));
      process.exit(0);
    }

    switch (action) {
      case 'add':
        await this.addRequirement();
        break;
      case 'list':
        await this.listRequirements();
        break;
      case 'analyze':
        await this.selectAndAnalyze();
        break;
      case 'update':
        await this.selectAndUpdate();
        break;
      case 'delete':
        await this.selectAndDelete();
        break;
    }

    // 返回主菜单
    await this.showMenu();
  }

  async addRequirement() {
    console.log(chalk.bold('\n➕ 添加新需求\n'));

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'title',
        message: '需求标题:',
        validate: (input) => input.trim().length > 0 || '标题不能为空'
      },
      {
        type: 'editor',
        name: 'description',
        message: '需求描述 (将在编辑器中打开):',
        default: '请详细描述需求的内容、背景和目标...'
      },
      {
        type: 'list',
        name: 'category',
        message: '需求分类:',
        choices: ['功能', '性能', '安全', '架构', '优化', '修复', '其他'],
        default: '功能'
      },
      {
        type: 'list',
        name: 'priority',
        message: '初始优先级:',
        choices: ['高', '中', '低'],
        default: '中'
      },
      {
        type: 'input',
        name: 'affectedProjects',
        message: '影响的项目 (用逗号分隔，如: project1,project2):',
        filter: (input) => {
          if (!input.trim()) return [];
          return input.split(',').map(p => p.trim()).filter(p => p);
        }
      },
      {
        type: 'list',
        name: 'difficulty',
        message: '难易程度:',
        choices: ['高', '中', '低'],
        default: '中'
      },
      {
        type: 'input',
        name: 'tags',
        message: '标签 (用逗号分隔):',
        filter: (input) => {
          if (!input.trim()) return [];
          return input.split(',').map(t => t.trim()).filter(t => t);
        }
      },
      {
        type: 'editor',
        name: 'notes',
        message: '备注 (可选，将在编辑器中打开):',
        default: ''
      }
    ]);

    try {
      const requirement = await this.manager.addRequirement(answers);
      console.log(chalk.green('\n✅ 需求添加成功！\n'));
      console.log(chalk.bold(`需求ID: ${requirement.id}`));
      console.log(chalk.bold(`标题: ${requirement.title}\n`));

      // 自动分析新需求
      const { shouldAnalyze } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'shouldAnalyze',
          message: '是否立即分析该需求？',
          default: true
        }
      ]);

      if (shouldAnalyze) {
        await this.analyzeRequirement(requirement.id);
      }
    } catch (error) {
      console.error(chalk.red(`\n❌ 添加需求失败: ${error.message}\n`));
    }
  }

  async listRequirements() {
    const requirements = await this.manager.getAllRequirements();
    
    if (requirements.length === 0) {
      console.log(chalk.yellow('\n📭 暂无需求\n'));
      return;
    }

    console.log(chalk.bold('\n📋 需求列表\n'));
    console.log(chalk.gray('-'.repeat(80)));

    requirements.forEach(req => {
      const priorityColor = req.priority === '高' ? chalk.red : 
                           req.priority === '中' ? chalk.yellow : chalk.green;
      
      console.log(`\n${chalk.bold(`[${req.id}]`)} ${chalk.bold(req.title)}`);
      console.log(`  分类: ${req.category} | 优先级: ${priorityColor(req.priority)} | 状态: ${req.status}`);
      if (req.description) {
        const desc = req.description.length > 100 
          ? req.description.substring(0, 100) + '...' 
          : req.description;
        console.log(`  描述: ${desc.replace(/\n/g, ' ')}`);
      }
      if (req.affectedProjects && req.affectedProjects.length > 0) {
        console.log(`  影响项目: ${req.affectedProjects.join(', ')}`);
      }
      console.log(`  创建时间: ${req.createdAt}`);
    });

    console.log(chalk.gray('\n' + '-'.repeat(80) + '\n'));
  }

  async selectAndAnalyze() {
    const requirements = await this.manager.getAllRequirements();
    
    if (requirements.length === 0) {
      console.log(chalk.yellow('\n📭 暂无需求\n'));
      return;
    }

    const choices = requirements.map(req => ({
      name: `[${req.id}] ${req.title} (${req.priority}, ${req.status})`,
      value: req.id
    }));

    const { selectedId } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedId',
        message: '选择要分析的需求:',
        choices
      }
    ]);

    await this.analyzeRequirement(selectedId);
  }

  async analyzeRequirement(id) {
    const requirement = await this.manager.getRequirementById(id);
    
    if (!requirement) {
      console.log(chalk.red(`\n❌ 需求 ID ${id} 不存在\n`));
      return;
    }

    // 执行分析
    const analysisResult = await this.analyzer.printAnalysisReport(requirement);

    // 询问是否更新优先级
    if (analysisResult.priorityEval.shouldChange) {
      const { shouldUpdate } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'shouldUpdate',
          message: `是否将优先级更新为 ${analysisResult.priorityEval.suggestedPriority}？`,
          default: true
        }
      ]);

      if (shouldUpdate) {
        await this.manager.updateRequirement(id, {
          priority: analysisResult.priorityEval.suggestedPriority,
          impact: analysisResult.impact
        });
        console.log(chalk.green('\n✅ 优先级已更新\n'));
      }
    }

    // 询问是否更新状态
    const { shouldUpdateStatus } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'shouldUpdateStatus',
        message: '是否更新需求状态？',
        default: false
      }
    ]);

    if (shouldUpdateStatus) {
      const { newStatus } = await inquirer.prompt([
        {
          type: 'list',
          name: 'newStatus',
          message: '选择新状态:',
          choices: ['待评估', '已评估', '规划中', '开发中', '测试中', '已完成', '已取消'],
          default: requirement.status
        }
      ]);

      await this.manager.updateRequirement(id, { status: newStatus });
      console.log(chalk.green(`\n✅ 状态已更新为: ${newStatus}\n`));
    }
  }

  async selectAndUpdate() {
    const requirements = await this.manager.getAllRequirements();
    
    if (requirements.length === 0) {
      console.log(chalk.yellow('\n📭 暂无需求\n'));
      return;
    }

    const choices = requirements.map(req => ({
      name: `[${req.id}] ${req.title}`,
      value: req.id
    }));

    const { selectedId } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedId',
        message: '选择要更新的需求:',
        choices
      }
    ]);

    await this.updateRequirement(selectedId);
  }

  async updateRequirement(id) {
    const requirement = await this.manager.getRequirementById(id);
    
    if (!requirement) {
      console.log(chalk.red(`\n❌ 需求 ID ${id} 不存在\n`));
      return;
    }

    console.log(chalk.bold(`\n✏️  更新需求: ${requirement.title}\n`));

    const { field } = await inquirer.prompt([
      {
        type: 'list',
        name: 'field',
        message: '选择要更新的字段:',
        choices: [
          { name: '优先级', value: 'priority' },
          { name: '状态', value: 'status' },
          { name: '分类', value: 'category' },
          { name: '标题', value: 'title' },
          { name: '描述', value: 'description' }
        ]
      }
    ]);

    let updateValue;
    if (field === 'priority') {
      const { priority } = await inquirer.prompt([
        {
          type: 'list',
          name: 'priority',
          message: '选择优先级:',
          choices: ['高', '中', '低'],
          default: requirement.priority
        }
      ]);
      updateValue = priority;
    } else if (field === 'status') {
      const { status } = await inquirer.prompt([
        {
          type: 'list',
          name: 'status',
          message: '选择状态:',
          choices: ['待评估', '已评估', '规划中', '开发中', '测试中', '已完成', '已取消'],
          default: requirement.status
        }
      ]);
      updateValue = status;
    } else if (field === 'category') {
      const { category } = await inquirer.prompt([
        {
          type: 'list',
          name: 'category',
          message: '选择分类:',
          choices: ['功能', '性能', '安全', '架构', '优化', '修复', '其他'],
          default: requirement.category
        }
      ]);
      updateValue = category;
    } else {
      const { value } = await inquirer.prompt([
        {
          type: 'input',
          name: 'value',
          message: `输入新的${field === 'title' ? '标题' : '描述'}:`,
          default: requirement[field]
        }
      ]);
      updateValue = value;
    }

    await this.manager.updateRequirement(id, { [field]: updateValue });
    console.log(chalk.green(`\n✅ ${field === 'title' ? '标题' : field === 'description' ? '描述' : field}已更新\n`));
  }

  async selectAndDelete() {
    const requirements = await this.manager.getAllRequirements();
    
    if (requirements.length === 0) {
      console.log(chalk.yellow('\n📭 暂无需求\n'));
      return;
    }

    const choices = requirements.map(req => ({
      name: `[${req.id}] ${req.title}`,
      value: req.id
    }));

    const { selectedId } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedId',
        message: '选择要删除的需求:',
        choices
      }
    ]);

    const requirement = await this.manager.getRequirementById(selectedId);
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `确定要删除需求 "${requirement.title}" 吗？`,
        default: false
      }
    ]);

    if (confirm) {
      await this.manager.deleteRequirement(selectedId);
      console.log(chalk.green('\n✅ 需求已删除\n'));
    }
  }
}

// 运行CLI
const cli = new RequirementsCLI();
cli.start().catch(error => {
  console.error(chalk.red(`\n❌ 发生错误: ${error.message}\n`));
  process.exit(1);
});

