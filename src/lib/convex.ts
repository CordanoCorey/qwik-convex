import { ConvexHttpClient } from "convex/browser";
import { useSignal, useVisibleTask$, $ } from "@qwik.dev/core";
import type { FunctionReference } from "convex/server";

export const convex = new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL);

/**
 * Hook for mutations (similar to React's useMutation from Convex)
 * 
 * @template TArgs - The type of arguments the mutation function accepts
 * @template TResult - The type of result the mutation function returns
 * @param mutationFn - The mutation function to wrap
 * @returns An object containing:
 *   - mutate: Function to call the mutation
 *   - isLoading: Boolean indicating if the mutation is in progress
 *   - error: Error object if the mutation failed
 * 
 * @example
 * ```tsx
 * const { mutate: sendMessage, isLoading, error } = useMutation(
 *   async (args: { user: string; body: string }) => {
 *     return await convex.mutation(api.chat.sendMessage, args);
 *   }
 * );
 * 
 * // Usage
 * await sendMessage({ user: "John", body: "Hello!" });
 * ```
 */
export function useMutation<TArgs extends Record<string, any>, TResult>(
  mutationFn: (args: TArgs) => Promise<TResult>
) {
  const isLoading = useSignal(false);
  const error = useSignal<Error | null>(null);

  const mutate = $(async (args: TArgs): Promise<TResult | undefined> => {
    isLoading.value = true;
    error.value = null;
    
    try {
      const result = await mutationFn(args);
      return result;
    } catch (err) {
      error.value = err instanceof Error ? err : new Error(String(err));
      throw err;
    } finally {
      isLoading.value = false;
    }
  });

  return {
    mutate,
    get isLoading() { return isLoading.value; },
    get error() { return error.value; },
  };
}

/**
 * Hook for queries with auto-refresh (similar to React's useQuery from Convex)
 * 
 * @template TArgs - The type of arguments the query function accepts
 * @template TResult - The type of result the query function returns
 * @param queryFn - The query function to wrap
 * @param args - The arguments to pass to the query function
 * @param options - Configuration options
 * @param options.refetchInterval - Interval in milliseconds to refetch data (default: 1000)
 * @param options.enabled - Whether the query should be enabled (default: true)
 * @returns An object containing:
 *   - data: The query result data
 *   - isLoading: Boolean indicating if the query is in progress
 *   - error: Error object if the query failed
 * 
 * @example
 * ```tsx
 * const { data: messages, isLoading, error } = useQuery(
 *   async (args: {}) => {
 *     return await convex.query(api.chat.getMessages, args);
 *   },
 *   {},
 *   { refetchInterval: 100 }
 * );
 * ```
 */
export function useQuery<TArgs extends Record<string, any>, TResult>(
  queryFn: (args: TArgs) => Promise<TResult>,
  args: TArgs,
  options: { 
    refetchInterval?: number;
    enabled?: boolean;
  } = {}
) {
  const { refetchInterval = 1000, enabled = true } = options;
  const data = useSignal<TResult | null>(null);
  const isLoading = useSignal(true);
  const error = useSignal<Error | null>(null);

  useVisibleTask$(({ cleanup }) => {
    if (!enabled) return;

    const fetchData = async () => {
      try {
        isLoading.value = true;
        error.value = null;
        const result = await queryFn(args);
        data.value = result;
      } catch (err) {
        error.value = err instanceof Error ? err : new Error(String(err));
      } finally {
        isLoading.value = false;
      }
    };

    // Initial fetch
    fetchData();

    // Set up interval for refetching
    if (refetchInterval > 0) {
      const interval = setInterval(fetchData, refetchInterval);
      cleanup(() => clearInterval(interval));
    }
  });

  return {
    get data() { return data.value; },
    get isLoading() { return isLoading.value; },
    get error() { return error.value; },
  };
}
