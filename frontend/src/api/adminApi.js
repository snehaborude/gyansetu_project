import axiosInstance from './axiosInstance';

export async function getAdminStats() {
  const response = await axiosInstance.get('/admin/stats');
  return response.data;
}

export async function getAllUsers() {
  const response = await axiosInstance.get('/admin/users');
  return response.data;
}

export async function updateUserStatus(id, active) {
  const response = await axiosInstance.put(`/admin/users/${id}/status`, null, {
    params: { active },
  });
  return response.data;
}

export async function getPendingNgos() {
  const response = await axiosInstance.get('/admin/ngos/pending');
  return response.data;
}

export async function getAllNgos(status) {
  const params = status ? { status } : undefined;
  const response = await axiosInstance.get('/admin/ngos', { params });
  return response.data;
}

export async function verifyNgo(id) {
  const response = await axiosInstance.put(`/admin/ngos/${id}/verify`);
  return response.data;
}

export async function rejectNgo(id, rejectionReason) {
  const response = await axiosInstance.put(`/admin/ngos/${id}/reject`, {
    rejectionReason,
  });
  return response.data;
}

export async function getAllBooksAdmin() {
  const response = await axiosInstance.get('/admin/books');
  return response.data;
}

export async function getAllRequestsAdmin() {
  const response = await axiosInstance.get('/admin/requests');
  return response.data;
}

export async function createCategory(payload) {
  const response = await axiosInstance.post('/admin/categories', payload);
  return response.data;
}
