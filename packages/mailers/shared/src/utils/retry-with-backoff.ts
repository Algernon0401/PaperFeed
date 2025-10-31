
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Retries an async function with exponential backoff.
 * @param fn The async function to retry.
 * @param retries The maximum number of retries.
 * @param initialDelay The initial delay in ms.
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = 3,
  initialDelay = 1000, // 1 second
): Promise<T> {
  let lastError: Error | undefined;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      const delay = initialDelay * 2 ** i;
      
      console.log(`Attempt ${i + 1} failed. Retrying in ${delay}ms...`);
      
      await sleep(delay);
    }
  }

  throw new Error(`Failed after ${retries} retries: ${lastError?.message}`);
}
