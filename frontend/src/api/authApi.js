import axiosInstance from './axiosInstance';

export async function loginUser(credentials) {
  const response = await axiosInstance.post('/auth/login', credentials);
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await axiosInstance.get('/auth/me');
  return response.data;
}
