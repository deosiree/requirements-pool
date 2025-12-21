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
  
  // 分析需求
  analyze: (id) => api.get(`/requirements/${id}/analyze`),
  
  // 按状态筛选
  getByStatus: (status) => api.get(`/requirements/status/${status}`),
  
  // 按优先级筛选
  getByPriority: (priority) => api.get(`/requirements/priority/${priority}`),
}

export default api

