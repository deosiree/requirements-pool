/**
 * 分析服务函数
 * 
 * 将分析逻辑从 API 层抽离，提供纯函数处理业务逻辑
 * 这样可以让业务逻辑与 API 层完全分离，便于测试和维护
 */

/**
 * 执行需求分析
 * 
 * @param {Object} requirement - 需求对象
 * @param {Object} analyzer - RequirementsAnalyzer 实例
 * @returns {Promise<Object>} 分析结果
 */
async function performRequirementAnalysis(requirement, analyzer) {
  // 并行执行所有分析任务，提高效率
  const [impact, priorityEval, archSuggestions, dependencies] = await Promise.all([
    analyzer.analyzeImpact(requirement),
    analyzer.evaluatePriority(requirement),
    analyzer.generateArchitectureSuggestions(requirement),
    analyzer.analyzeDependencies(requirement)
  ]);

  // 返回完整的分析结果
  return {
    requirement,
    analysis: {
      impact,
      priorityEval,
      archSuggestions,
      dependencies
    }
  };
}

module.exports = {
  performRequirementAnalysis
};






























