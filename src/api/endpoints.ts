import { apiClient } from './client';
import type { ChatRequest, ChatResponse } from '../types/agent.types';

export const api = {
  // Для текста
  sendMessage: (data: ChatRequest) =>
    apiClient.post<ChatResponse>('/text', data),  // ← без третьего аргумента

  // Для картинок
  analyzeImage: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    // formData.append('question', question);
    // formData.append('threshold', threshold.toString());
    // Передаем true как часть data, указывая что это FormData
    return apiClient.post<ChatResponse>('/image', formData);
  },

  // Для голоса
  processVoice: (audioBlob: Blob) => {
    const formData = new FormData();
    formData.append('file', audioBlob);
    // Перебор всех полей
    for (let [key, value] of formData.entries()) {
      console.log(key, value);
    }
    // formData.append('threshold', threshold.toString());
    return apiClient.post<ChatResponse>('/audio', formData);
  }
};