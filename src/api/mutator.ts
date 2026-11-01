import { useSession } from '@/src/auth/session';

const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:3000';

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const accessToken = useSession.getState().session?.accessToken;
  const response = await fetch(`${baseUrl}${url}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(options?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(`API ${response.status}`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
