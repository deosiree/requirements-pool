import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    console.error('API Error:', error)
    return Promise.reject(error)
  }
)

export const requirementsAPI = {
  // 获取所有需求
  getAll: () => api.get('/requirements'),
  
  // 根据ID获取需求
  getById: (id) => api.get(`/requirements/${id}`),
  
  // 添加需求
  create: (data) => api.post('/requirements', data),
  
  // 更新需求
  update: (id, data) => api.put(`/requirements/${id}`, data),
  
  // 删除需求
  delete: (id) => api.delete(`/requirements/${id}`),
  
  // 批量删除需求
  // 注意：由于Express对DELETE请求body的支持不一致，改用POST方法确保兼容性
  deleteBatch: (ids) => api.post('/requirements/batch-delete', { ids }),
  
  // 分析需求
  analyze: (id) => api.get(`/requirements/${id}/analyze`),
  
  // 按状态筛选
  getByStatus: (status) => api.get(`/requirements/status/${status}`),
  
  // 按优先级筛选
  getByPriority: (priority) => api.get(`/requirements/priority/${priority}`),

  // 获取描述项元数据（不读取内容，用于同步元数据更新）
  getDescriptionMetadata: (id, descId) => api.get(`/requirements/${id}/descriptions/${descId}/metadata`),

  // 获取描述项内容（懒加载）
  getDescriptionContent: (id, descId) => api.get(`/requirements/${id}/descriptions/${descId}`),

  // 更新描述项元数据（不更新文件内容）
  updateDescriptionMetadata: (id, descId, title) => 
    api.put(`/requirements/${id}/descriptions/${descId}/metadata`, { title }),

  // 更新描述项内容
  updateDescriptionContent: (id, descId, content) => 
    api.put(`/requirements/${id}/descriptions/${descId}`, { content }),

  // 新增描述项
  createDescriptionItem: (id, title, content) => 
    api.post(`/requirements/${id}/descriptions`, { title, content }),

  // 删除描述项
  deleteDescriptionItem: (id, descId) => 
    api.delete(`/requirements/${id}/descriptions/${descId}`),
}

export default api

