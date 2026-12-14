declare global { interface Window { __MAH_API_BASE__?: string; } }

const LOCAL_API_BASE = 'http://localhost:8080/api';
const PRODUCTION_API_BASE = 'https://mah-api.onrender.com/api';
const isLocalDevelopment = typeof window !== 'undefined'
  && ['localhost', '127.0.0.1'].includes(window.location.hostname);

export const API_BASE = (typeof window !== 'undefined' && window.__MAH_API_BASE__?.trim())
  || (isLocalDevelopment ? LOCAL_API_BASE : PRODUCTION_API_BASE);
const TOKEN_KEY = 'mah-de-papel-admin-token';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const token = typeof localStorage === 'undefined' ? null : localStorage.getItem(TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let response: Response;
  try { response = await fetch(`${API_BASE}${path}`, { ...init, headers }); }
  catch { throw new ApiError(0, 'Não foi possível conectar ao servidor. Confira se o backend está iniciado.'); }
  const responseText = await response.text();
  let body: { erro?: string; mensagem?: string } | undefined;
  if (responseText.trim()) {
    try { body = JSON.parse(responseText) as { erro?: string; mensagem?: string }; }
    catch {
      if (response.ok) throw new ApiError(response.status, 'O servidor enviou uma resposta inválida.');
    }
  }
  if (!response.ok) {
    let message = body?.erro || body?.mensagem || 'Não foi possível concluir a operação.';
    if (response.status === 401) message = 'Sua sessão expirou. Entre novamente.';
    throw new ApiError(response.status, message);
  }
  if (!responseText.trim()) return undefined as T;
  return body as T;
}

export function salvarToken(token: string | null): void {
  try { if (token) localStorage.setItem(TOKEN_KEY, token); else localStorage.removeItem(TOKEN_KEY); }
  catch { /* a sessão continua válida em memória */ }
}

export function lerToken(): string | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(TOKEN_KEY); }
  catch { return null; }
}