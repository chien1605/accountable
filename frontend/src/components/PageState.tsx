import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

/** Shows the data once it is there, and says so while it is not or when it failed. */
export function Loaded<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) {
    return (
      <p className="panel error" role="alert">
        {query.error.message}
      </p>
    );
  }
  return <p className="muted">Loading</p>;
}
