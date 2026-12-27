const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function apiGet<T>(dataFetcher: () => T | Promise<T>): Promise<T> {
  // Simulate network latency between 400ms and 800ms
  const latency = 400 + Math.random() * 400;
  await delay(latency);
  return dataFetcher();
}

export async function apiPost<T>(dataFetcher: () => T | Promise<T>): Promise<T> {
  const latency = 450 + Math.random() * 350;
  await delay(latency);
  return dataFetcher();
}

export async function apiPut<T>(dataFetcher: () => T | Promise<T>): Promise<T> {
  const latency = 400 + Math.random() * 300;
  await delay(latency);
  return dataFetcher();
}

export async function apiDelete<T>(dataFetcher: () => T | Promise<T>): Promise<T> {
  const latency = 300 + Math.random() * 300;
  await delay(latency);
  return dataFetcher();
}
