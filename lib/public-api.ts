export async function fetchRecord<T>(path: string): Promise<T | null> {
  const response = await fetch(`http://127.0.0.1:4000/api/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(4500),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API returned ${response.status}`);
  return response.json();
}
