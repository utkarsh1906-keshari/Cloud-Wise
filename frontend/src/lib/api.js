/**
 * CloudWise API Client
 *
 * Uses VITE_API_BASE_URL in production (Vercel -> Render)
 * and empty base URL in local dev (Vite proxy forwards /api and /health to :4000).
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  let response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      'Unable to reach the CloudWise API server. Verify the backend is running and CORS allows this origin.',
      0
    );
  }

  let body = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    body = await response.json();
  }

  if (!response.ok) {
    throw new ApiError(
      body?.error || `Request failed with status ${response.status}.`,
      response.status,
      body?.details || null
    );
  }

  return body;
}

export function getHealth() {
  return request('/health', { method: 'GET' });
}

export function getConfig() {
  return request('/api/config', { method: 'GET' });
}

export function postEstimate(workload) {
  return request('/api/estimate', {
    method: 'POST',
    body: JSON.stringify(workload),
  });
}

export function listScenarios() {
  return request('/api/scenarios', { method: 'GET' });
}

export function createScenario({ name, description, workload }) {
  return request('/api/scenarios', {
    method: 'POST',
    body: JSON.stringify({ name, description, workload }),
  });
}

export function getScenario(id) {
  return request(`/api/scenarios/${encodeURIComponent(id)}`, { method: 'GET' });
}

export function deleteScenario(id) {
  return request(`/api/scenarios/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function getApiBaseLabel() {
  return API_BASE || window.location.origin;
}
