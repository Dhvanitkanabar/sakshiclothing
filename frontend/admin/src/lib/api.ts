export const getAdminHeaders = (extraHeaders: Record<string, string> = {}) => {
  const token = localStorage.getItem('adminToken');
  const headers: Record<string, string> = { ...extraHeaders };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const safeJson = async (res: Response) => {
  try {
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {};
    }
    return await res.json();
  } catch {
    return {};
  }
};

export const adminFetch = async (url: string, options: RequestInit = {}) => {
  const headers = getAdminHeaders(
    options.headers ? (options.headers as Record<string, string>) : {}
  );

  return fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });
};
