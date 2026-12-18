import { studentApi } from './studentClient';

export const aiService = {
  getConversations: () => studentApi.get('/ai/conversations').then((d) => d.conversations),
  createConversation: (payload = {}) => studentApi.post('/ai/conversations', payload),
  getConversation: (id) => studentApi.get(`/ai/conversations/${id}`),
  renameConversation: (id, title) => studentApi.patch(`/ai/conversations/${id}`, { title }),
  deleteConversation: (id) => studentApi.remove(`/ai/conversations/${id}`),
  sendMessage: (id, message) => studentApi.post(`/ai/conversations/${id}/messages`, { message }),
};
