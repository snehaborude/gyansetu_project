import axiosInstance from './axiosInstance';

export async function getPublicStats() {
  const response = await axiosInstance.get('/public/stats');
  return response.data;
}

export async function getPublicCategories() {
  const response = await axiosInstance.get('/public/categories');
  return response.data;
}

export async function getPublicBooks(params = {}) {
  const cleaned = {};
  if (params.categoryId) cleaned.categoryId = params.categoryId;
  if (params.city?.trim()) cleaned.city = params.city.trim();
  if (params.search?.trim()) cleaned.search = params.search.trim();
  if (params.sort) cleaned.sort = params.sort;
  const response = await axiosInstance.get('/public/books', { params: cleaned });
  return response.data;
}

export async function getPublicBookById(id) {
  const response = await axiosInstance.get(`/public/books/${id}`);
  return response.data;
}

export async function getPublicNgos(params = {}) {
  const cleaned = {};
  if (params.city?.trim()) cleaned.city = params.city.trim();
  if (params.type) cleaned.type = params.type;
  if (params.search?.trim()) cleaned.search = params.search.trim();
  const response = await axiosInstance.get('/public/ngos', { params: cleaned });
  return response.data;
}

export async function getPublicStories(limit = 12) {
  const response = await axiosInstance.get('/public/stories', { params: { limit } });
  return response.data;
}
