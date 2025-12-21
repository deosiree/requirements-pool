import { Card, Tag, Alert, Descriptions, List, Typography, Row, Col } from 'antd'
import { CheckCircleOutlined, CloseCircleOutlined, WarningOutlined } from '@ant-design/icons'

const { Title, Text } = Typography

function AnalysisView({ analysis, requirement }) {
  const { impact, priorityEval, archSuggestions, dependencies } = analysis

  const getLevelColor = (level) => {
    const colors = { '高': 'red', '中': 'orange', '低': 'green' }
    return colors[level] || 'default'
  }

  const getPriorityColor = (priority) => {
    const colors = { '高': 'red', '中': 'orange', '低': 'green' }
    return colors[priority] || 'default'
  }

  return (
    <div>
      {/* 优先级评估 */}
      <Card title="⭐ 优先级评估" style={{ marginBottom: '16px' }}>
        <Row gutter={16}>
          <Col span={12}>
            <Text>当前优先级: </Text>
            <Tag color={getPriorityColor(priorityEval.currentPriority)}>
              {priorityEval.currentPriority}
            </Tag>
          </Col>
          <Col span={12}>
            <Text>建议优先级: </Text>
            <Tag color={getPriorityColor(priorityEval.suggestedPriority)}>
              {priorityEval.suggestedPriority}
            </Tag>
          </Col>
        </Row>
        {priorityEval.shouldChange && (
          <Alert
            message="建议调整优先级"
            description={priorityEval.reasons.join('；')}
            type="warning"
            showIcon
            style={{ marginTop: '16px' }}
          />
        )}
        {priorityEval.reasons.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <Text strong>原因:</Text>
            <List
              size="small"
              dataSource={priorityEval.reasons}
              renderItem={(item) => (
                <List.Item>
                  <Text>• {item}</Text>
                </List.Item>
              )}
            />
          </div>
        )}
      </Card>

      {/* 技术影响 */}
      <Card title="🔧 技术影响分析" style={{ marginBottom: '16px' }}>
        <Descriptions column={1}>
          <Descriptions.Item label="影响级别">
            <Tag color={getLevelColor(impact.technical.level)}>
              {impact.technical.level}
            </Tag>
          </Descriptions.Item>
          {impact.technical.areas.length > 0 && (
            <Descriptions.Item label="影响领域">
              {impact.technical.areas.map(area => (
                <Tag key={area}>{area}</Tag>
              ))}
            </Descriptions.Item>
          )}
        </Descriptions>
        {impact.technical.suggestions.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <Text strong>建议:</Text>
            <List
              size="small"
              dataSource={impact.technical.suggestions}
              renderItem={(item) => (
                <List.Item>
                  <Text>💡 {item}</Text>
                </List.Item>
              )}
            />
          </div>
        )}
      </Card>

      {/* 业务影响 */}
      <Card title="💼 业务影响分析" style={{ marginBottom: '16px' }}>
        <Descriptions column={1}>
          <Descriptions.Item label="影响级别">
            <Tag color={getLevelColor(impact.business.level)}>
              {impact.business.level}
            </Tag>
          </Descriptions.Item>
          {impact.business.value.length > 0 && (
            <Descriptions.Item label="业务价值">
              {impact.business.value.map(value => (
                <Tag key={value} color="blue">{value}</Tag>
              ))}
            </Descriptions.Item>
          )}
          {impact.business.users.length > 0 && (
            <Descriptions.Item label="影响用户">
              {impact.business.users.join(', ')}
            </Descriptions.Item>
          )}
        </Descriptions>
        {impact.business.suggestions.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <Text strong>建议:</Text>
            <List
              size="small"
              dataSource={impact.business.suggestions}
              renderItem={(item) => (
                <List.Item>
                  <Text>💡 {item}</Text>
                </List.Item>
              )}
            />
          </div>
        )}
      </Card>

      {/* 风险评估 */}
      <Card title="⚠️ 风险评估" style={{ marginBottom: '16px' }}>
        <Descriptions column={1}>
          <Descriptions.Item label="风险级别">
            <Tag color={getLevelColor(impact.risk.level)}>
              {impact.risk.level}
            </Tag>
          </Descriptions.Item>
          {impact.risk.factors.length > 0 && (
            <Descriptions.Item label="风险因素">
              {impact.risk.factors.map(factor => (
                <Tag key={factor} color="red">{factor}</Tag>
              ))}
            </Descriptions.Item>
          )}
        </Descriptions>
        {impact.risk.mitigation.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <Text strong>缓解措施:</Text>
            <List
              size="small"
              dataSource={impact.risk.mitigation}
              renderItem={(item) => (
                <List.Item>
                  <Text>🛡️ {item}</Text>
                </List.Item>
              )}
            />
          </div>
        )}
      </Card>

      {/* 依赖关系 */}
      <Card title="🔗 依赖关系" style={{ marginBottom: '16px' }}>
        {dependencies.blockedBy.length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <Text strong>被以下需求阻塞 ({dependencies.blockedBy.length}):</Text>
            <List
              size="small"
              dataSource={dependencies.blockedBy}
              renderItem={(item) => (
                <List.Item>
                  <Text>
                    [{item.id}] {item.title} ({item.status}, {item.priority})
                  </Text>
                </List.Item>
              )}
            />
          </div>
        )}
        {dependencies.blocks.length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <Text strong>阻塞以下需求 ({dependencies.blocks.length}):</Text>
            <List
              size="small"
              dataSource={dependencies.blocks}
              renderItem={(item) => (
                <List.Item>
                  <Text>
                    [{item.id}] {item.title} ({item.priority})
                  </Text>
                </List.Item>
              )}
            />
          </div>
        )}
        {dependencies.related.length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <Text strong>相关需求 ({dependencies.related.length}):</Text>
            <List
              size="small"
              dataSource={dependencies.related.slice(0, 5)}
              renderItem={(item) => (
                <List.Item>
                  <Text>
                    [{item.id}] {item.title}
                  </Text>
                </List.Item>
              )}
            />
          </div>
        )}
        {dependencies.blockedBy.length === 0 &&
          dependencies.blocks.length === 0 &&
          dependencies.related.length === 0 && (
            <Text type="secondary">无依赖关系</Text>
          )}
      </Card>

      {/* 架构建议 */}
      {archSuggestions.length > 0 && (
        <Card title="🏗️ 架构建议">
          {archSuggestions.map((suggestion, index) => (
            <div key={index} style={{ marginBottom: '16px' }}>
              <Title level={5}>{suggestion.type}</Title>
              <Text>{suggestion.content}</Text>
              <List
                size="small"
                dataSource={suggestion.details}
                renderItem={(item) => (
                  <List.Item>
                    <Text>• {item}</Text>
                  </List.Item>
                )}
              />
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

export default AnalysisView

