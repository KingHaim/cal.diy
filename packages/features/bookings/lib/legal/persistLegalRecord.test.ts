import { HttpError } from "@calcom/lib/http-error";
import { describe, expect, it } from "vitest";
import { persistLegalRecord } from "./persistLegalRecord";

function writer(storedHash: string) {
  const calls: string[] = [];
  return {
    calls,
    tx: {
      $executeRaw: async () => {
        calls.push("write");
      },
      $queryRaw: async () => [{ id: 7, contentHash: storedHash }],
    },
  };
}

describe("persistLegalRecord", () => {
  it("stops before the acknowledgement insert when the stored snapshot hash differs", async () => {
    const { tx, calls } = writer("different");
    await expect(
      persistLegalRecord(tx, 4, { actor: "PATIENT", language: "en", accepted: true })
    ).rejects.toBeInstanceOf(HttpError);
    expect(calls).toEqual(["write"]);
  });
});
