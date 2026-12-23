import { apiRequest } from './apiClient.js'

/* Profile */
export function getProfile(token) {
  return apiRequest('/profile', { token })
}

export function updateProfile(token, { email }) {
  return apiRequest('/profile', { method: 'PUT', token, body: { email } })
}

export function changeProfilePassword(token, { currentPassword, newPassword }) {
  return apiRequest('/profile/password', {
    method: 'PUT',
    token,
    body: { currentPassword, newPassword },
  })
}

export function getProfileStats(token) {
  return apiRequest('/profile/stats', { token })
}

/* Carbon Footprint */
export function listCarbonFootprints(token, { page = 1, limit = 8 } = {}) {
  return apiRequest(`/carbon-footprint?page=${page}&limit=${limit}`, { token })
}

export function getCarbonSummary(token) {
  return apiRequest('/carbon-footprint/summary', { token })
}

export function createCarbonFootprint(token, payload) {
  return apiRequest('/carbon-footprint', { method: 'POST', token, body: payload })
}

export function updateCarbonFootprint(token, id, payload) {
  return apiRequest(`/carbon-footprint/${id}`, { method: 'PUT', token, body: payload })
}

export function deleteCarbonFootprint(token, id) {
  return apiRequest(`/carbon-footprint/${id}`, { method: 'DELETE', token })
}

/* Sustainability Goals */
export function listGoals(token) {
  return apiRequest('/sustainability-goals', { token })
}

export function createGoals(token, goals) {
  return apiRequest('/sustainability-goals', { method: 'POST', token, body: { goals } })
}

export function updateGoalsBatch(token, goals) {
  return apiRequest('/sustainability-goals', { method: 'PUT', token, body: { goals } })
}

export function deleteGoal(token, id) {
  return apiRequest(`/sustainability-goals/${id}`, { method: 'DELETE', token })
}

/* Eco-Friendly Practices */
export function listPractices(token, { search = '', page = 1, limit = 9 } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (search.trim()) params.set('search', search.trim())
  return apiRequest(`/eco-friendly-practices?${params.toString()}`, { token })
}

export function getPracticeRecommendations(token) {
  return apiRequest('/eco-friendly-practices/recommendations', { token })
}

export function createPractice(token, { tip }) {
  return apiRequest('/eco-friendly-practices', { method: 'POST', token, body: { tip } })
}

/* Community */
export function listPosts(token, { page = 1, limit = 10 } = {}) {
  return apiRequest(`/community/posts?page=${page}&limit=${limit}`, { token })
}

export function createPost(token, { content }) {
  return apiRequest('/community/posts', { method: 'POST', token, body: { content } })
}

export function updatePost(token, id, { content }) {
  return apiRequest(`/community/posts/${id}`, { method: 'PUT', token, body: { content } })
}

export function deletePost(token, id) {
  return apiRequest(`/community/posts/${id}`, { method: 'DELETE', token })
}

export function togglePostLike(token, id) {
  return apiRequest(`/community/posts/${id}/likes`, { method: 'POST', token })
}

export function addPostComment(token, id, { content }) {
  return apiRequest(`/community/posts/${id}/comments`, {
    method: 'POST',
    token,
    body: { content },
  })
}

export function deletePostComment(token, postId, commentId) {
  return apiRequest(`/community/posts/${postId}/comments/${commentId}`, {
    method: 'DELETE',
    token,
  })
}

/* Notifications */
export function listNotifications(token, { page = 1, limit = 15 } = {}) {
  return apiRequest(`/notifications?page=${page}&limit=${limit}`, { token })
}

export function markAllNotificationsRead(token) {
  return apiRequest('/notifications/read-all', { method: 'PATCH', token })
}

/* Super Admin — Organizations */
export function adminListOrganizations(token) {
  return apiRequest('/admin/organizations', { token })
}

export function adminCreateOrganization(token, { name, adminEmail }) {
  return apiRequest('/admin/organizations', {
    method: 'POST',
    token,
    body: { name, adminEmail },
  })
}

export function adminToggleOrganizationStatus(token, orgId, isActive) {
  return apiRequest(`/admin/organizations/${orgId}/status`, {
    method: 'PATCH',
    token,
    body: { isActive },
  })
}

export function adminListUsers(token) {
  return apiRequest('/admin/users', { token })
}

export function adminToggleUserStatus(token, userId, isActive) {
  return apiRequest(`/admin/users/${userId}/status`, {
    method: 'PATCH',
    token,
    body: { isActive },
  })
}

/* Org Admin — Tenant & Employees */
export function getMyOrganization(token) {
  return apiRequest('/org', { token })
}

export function addOrgEmployee(token, { email, name }) {
  return apiRequest('/org/employees', {
    method: 'POST',
    token,
    body: { email, name },
  })
}

export function removeOrgEmployee(token, employeeId) {
  return apiRequest(`/org/employees/${employeeId}`, {
    method: 'DELETE',
    token,
  })
}

export function getOrgEmployeeOverview(token, employeeId) {
  return apiRequest(`/org/employees/${employeeId}/overview`, { token })
}
