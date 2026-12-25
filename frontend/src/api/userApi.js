import axiosInstance from './axiosInstance';

export async function registerUser(payload) {
  const response = await axiosInstance.post('/users/register', payload);
  return response.data;
}

export async function getMyNotifications() {
  const response = await axiosInstance.get('/notifications');
  return response.data;
}

export async function markNotificationRead(id) {
  const response = await axiosInstance.put(`/notifications/${id}/read`);
  return response.data;
}
