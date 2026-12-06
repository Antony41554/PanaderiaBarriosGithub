import type { QueryClient, QueryFilters } from "@tanstack/react-query";

const publicKeys = new Set([
  "catalog",
  "featured",
  "config",
  "health",
  "readiness",
  "geo",
  "cartProducts",
]);

export function clearPrivateQueries(queries: QueryClient) {
  const privateQueries: QueryFilters = {
    predicate: (query) => !publicKeys.has(String(query.queryKey[0])),
  };
  // An anonymous session probe can finish while the catalog is loading.
  // Cancelling that public query leaves it pending without an active fetch.
  void queries.cancelQueries(privateQueries);
  queries.removeQueries(privateQueries);
}
