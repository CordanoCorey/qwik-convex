// src/hooks/useQueryQwik.ts
import { useContext, useTask$, useSignal, createContextId, type Signal } from '@qwik.dev/core';
import { ConvexClient } from 'convex/browser';
import type { FunctionReference } from 'convex/server';

// Convex client context
export const ConvexContext = createContextId<ConvexClient>('ConvexContext');

// Qwik-friendly useQuery
export function useQueryQwik$<Query extends FunctionReference<'query'>>(
  query: Query,
  args: Query['_args']
): {
  result: Signal<Query['_returnType'] | undefined>;
  error: Signal<Error | undefined>;
  loading: Signal<boolean>;
} {
  const convex = useContext(ConvexContext);

  const result = useSignal<Query['_returnType']>();
  const error = useSignal<Error>();
  const loading = useSignal(true);

  useTask$(({ track }) => {
    track(() => JSON.stringify(args));

    loading.value = true;

    const queryName = query as string;

    convex
      .query(queryName, args)
      .then((res) => {
        result.value = res;
        error.value = undefined;
      })
      .catch((err) => {
        result.value = undefined;
        error.value = err;
      })
      .finally(() => {
        loading.value = false;
      });
  });

  return { result, error, loading };
}

// Qwik-friendly useMutation
export function useMutationQwik$<Mutation extends FunctionReference<'mutation'>>(
  mutation: Mutation
): {
  result: Signal<Mutation['_returnType'] | undefined>;
  error: Signal<Error | undefined>;
  loading: Signal<boolean>;
  call: (args: Mutation['_args']) => Promise<void>;
} {
  const convex = useContext(ConvexContext);

  const result = useSignal<Mutation['_returnType']>();
  const error = useSignal<Error>();
  const loading = useSignal(false);

  const call = async (args: Mutation['_args']) => {
    const mutationName = typeof mutation === 'string' ? mutation : mutation.path;

    loading.value = true;

    try {
      result.value = await convex.mutation(mutationName, args);
      error.value = undefined;
    } catch (err) {
      result.value = undefined;
      error.value = err as Error;
    } finally {
      loading.value = false;
    }
  };

  return { result, error, loading, call };
}