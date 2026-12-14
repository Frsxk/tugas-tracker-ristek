import type { Tugas, MataKuliah, AuthResponse, KomponenNilai, Kehadiran, StatusKehadiran } from '@/types';
import { toast } from 'sonner';
import { normalizeStatus } from '@/lib/deadline';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const getToken = () => typeof window !== 'undefined' ? localStorage.getItem('token') : null;

export const setToken = (token: string) => {
  localStorage.setItem('token', token);
  localStorage.setItem('tokenExpiry', String(Date.now() + 24 * 60 * 60 * 1000)); // 24 hours
};

export const removeToken = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('tokenExpiry');
};

const isTokenExpired = () => {
  if (typeof window === 'undefined') return true;
  const expiry = localStorage.getItem('tokenExpiry');
  return expiry ? Date.now() > Number(expiry) : true;
};

// A full page load on purpose: it drops every component's cached data along with the session.
// replace() also keeps the expired page out of the back history.
const redirectToLogin = () => window.location.replace('/login');

async function fetchAPI(endpoint: string, options?: RequestInit) {
  const token = getToken();
  
  if (token && isTokenExpired()) {
    removeToken();
    localStorage.removeItem('user');
    toast.error('Session expired. Please login again.');
    redirectToLogin();
    throw new Error('Token expired');
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...options?.headers as Record<string, string> };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  if (!res.ok) {
    // A 401 from login or register means wrong credentials, and a request sent without a
    // token was never a session. Only a rejected token means the session has expired.
    const sessionRejected = res.status === 401 && token !== null && !endpoint.startsWith('/auth/');
    if (sessionRejected) {
      removeToken();
      localStorage.removeItem('user');
      toast.error('Session expired. Please login again.');
      redirectToLogin();
    }
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `API error: ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

const withKnownStatus = (task: Tugas): Tugas => ({ ...task, status: normalizeStatus(task.status) });

export const api = {
  // Tugas
  getTugas: async (): Promise<Tugas[]> => ((await fetchAPI('/tugas')) as Tugas[]).map(withKnownStatus),
  getTugasById: async (id: string): Promise<Tugas> => withKnownStatus(await fetchAPI(`/tugas/${id}`)),
  createTugas: (data: Partial<Tugas>) => fetchAPI('/tugas', { method: 'POST', body: JSON.stringify(data) }),
  updateTugas: (id: string, data: Partial<Tugas>) => fetchAPI(`/tugas/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTugas: (id: string) => fetchAPI(`/tugas/${id}`, { method: 'DELETE' }),

  // MataKuliah
  getMataKuliah: (): Promise<MataKuliah[]> => fetchAPI('/matakuliah'),
  getMataKuliahById: (id: string): Promise<MataKuliah> => fetchAPI(`/matakuliah/${id}`),
  createMataKuliah: (data: Partial<MataKuliah>) => fetchAPI('/matakuliah', { method: 'POST', body: JSON.stringify(data) }),
  updateMataKuliah: (id: string, data: Partial<MataKuliah>) => fetchAPI(`/matakuliah/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMataKuliah: (id: string) => fetchAPI(`/matakuliah/${id}`, { method: 'DELETE' }),

  // KomponenNilai (grade components)
  getKomponenNilai: (mataKuliahId?: string): Promise<KomponenNilai[]> =>
    fetchAPI(`/komponen-nilai${mataKuliahId ? `?mataKuliahId=${encodeURIComponent(mataKuliahId)}` : ''}`),
  createKomponenNilai: (data: Pick<KomponenNilai, 'nama' | 'bobot' | 'nilai' | 'mataKuliahId'>): Promise<KomponenNilai> =>
    fetchAPI('/komponen-nilai', { method: 'POST', body: JSON.stringify(data) }),
  updateKomponenNilai: (id: string, data: Partial<Pick<KomponenNilai, 'nama' | 'bobot' | 'nilai'>>): Promise<KomponenNilai> =>
    fetchAPI(`/komponen-nilai/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteKomponenNilai: (id: string) => fetchAPI(`/komponen-nilai/${id}`, { method: 'DELETE' }),

  // Kehadiran (attendance)
  getKehadiran: (mataKuliahId?: string): Promise<Kehadiran[]> =>
    fetchAPI(`/kehadiran${mataKuliahId ? `?mataKuliahId=${encodeURIComponent(mataKuliahId)}` : ''}`),
  /** Creates or replaces the record for one meeting. */
  setKehadiran: (data: { mataKuliahId: string; pertemuanKe: number; status: StatusKehadiran }): Promise<Kehadiran> =>
    fetchAPI('/kehadiran', { method: 'PUT', body: JSON.stringify(data) }),
  deleteKehadiran: (id: string) => fetchAPI(`/kehadiran/${id}`, { method: 'DELETE' }),

  // Auth
  login: async (credentials: { email?: string; username?: string; password: string }): Promise<AuthResponse> => {
    const res = await fetchAPI('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
    setToken(res.token);
    return res;
  },
  register: async (data: { email: string; password: string; name: string; username: string }): Promise<AuthResponse> => {
    const res = await fetchAPI('/auth/register', { method: 'POST', body: JSON.stringify(data) });
    setToken(res.token);
    return res;
  },
  logout: () => {
    removeToken();
    return fetchAPI('/auth/logout', { method: 'POST' });
  },
};


