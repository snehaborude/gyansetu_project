import axiosInstance from './axiosInstance';

export async function createNgoProfile(payload) {
  const response = await axiosInstance.post('/ngos/profile', payload);
  return response.data;
}

export async function getMyNgoProfile() {
  const response = await axiosInstance.get('/ngos/profile/me');
  return response.data;
}

export async function updateMyNgoProfile(payload) {
  const response = await axiosInstance.put('/ngos/profile/me', payload);
  return response.data;
}

export async function getNgoProfileById(id) {
  const response = await axiosInstance.get(`/ngos/profile/${id}`);
  return response.data;
}
