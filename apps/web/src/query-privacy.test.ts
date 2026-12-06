import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { clearPrivateQueries } from "./query-privacy";

it("session expiry removes private data while an anonymous catalog load completes", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let complete!: (value: string[]) => void;
  const catalog = client.fetchQuery({
    queryKey: ["catalog", "site"],
    queryFn: () =>
      new Promise<string[]>((resolve) => {
        complete = resolve;
      }),
  });
  client.setQueryData(["orders", "previous-user"], ["private-order"]);
  client.setQueryData(["config"], { example: true });
  clearPrivateQueries(client);
  complete(["public-product"]);
  await expect(catalog).resolves.toEqual(["public-product"]);
  expect(client.getQueryState(["catalog", "site"])?.status).toBe("success");
  expect(client.getQueryData(["orders", "previous-user"])).toBeUndefined();
  expect(client.getQueryData(["config"])).toEqual({ example: true });
  client.clear();
});
