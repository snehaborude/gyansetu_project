import axiosInstance from './axiosInstance';

export async function createDonationRequest(payload) {
  const response = await axiosInstance.post('/requests', payload);
  return response.data;
}

export async function getMyRequests() {
  const response = await axiosInstance.get('/requests/my-requests');
  return response.data;
}

export async function getRequestById(id) {
  const response = await axiosInstance.get(`/requests/${id}`);
  return response.data;
}

export async function getRequestHistory(id) {
  const response = await axiosInstance.get(`/requests/${id}/history`);
  return response.data;
}

export async function getDonorRequests() {
  const response = await axiosInstance.get('/donor/requests');
  return response.data;
}

export async function acceptDonationRequest(id, note) {
  const body = note ? { note } : undefined;
  const response = await axiosInstance.put(`/requests/${id}/accept`, body);
  return response.data;
}

export async function rejectDonationRequest(id, note) {
  const body = note ? { note } : undefined;
  const response = await axiosInstance.put(`/requests/${id}/reject`, body);
  return response.data;
}

export async function markRequestPickedUp(id, note) {
  const body = note ? { note } : undefined;
  const response = await axiosInstance.put(`/requests/${id}/pickup`, body);
  return response.data;
}

export async function confirmRequestDelivery(id, note) {
  const body = note ? { note } : undefined;
  const response = await axiosInstance.put(`/requests/${id}/delivery-confirmation`, body);
  return response.data;
}
