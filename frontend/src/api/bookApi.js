import axiosInstance from './axiosInstance';

export async function getCategories() {
  const response = await axiosInstance.get('/categories');
  return response.data;
}

export async function donateBook(payload) {
  const response = await axiosInstance.post('/books', payload);
  return response.data;
}

export async function updateBook(id, payload) {
  const response = await axiosInstance.put(`/books/${id}`, payload);
  return response.data;
}

export async function deactivateBook(id) {
  const response = await axiosInstance.delete(`/books/${id}`);
  return response.data;
}

export async function getBrowseableBooks(params = {}) {
  const cleaned = {};
  if (params.categoryId) cleaned.categoryId = params.categoryId;
  if (params.city?.trim()) cleaned.city = params.city.trim();
  if (params.search?.trim()) cleaned.search = params.search.trim();
  const response = await axiosInstance.get('/books', { params: cleaned });
  return response.data;
}

export async function getMyBooks() {
  const response = await axiosInstance.get('/books/my-books');
  return response.data;
}

export async function getBookById(id) {
  const response = await axiosInstance.get(`/books/${id}`);
  return response.data;
}
