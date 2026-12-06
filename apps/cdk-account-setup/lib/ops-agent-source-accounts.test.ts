import { describe, expect, it } from "vite-plus/test";

import { parseOpsAgentSourceAccounts } from "./ops-agent-source-accounts.ts";

describe("parseOpsAgentSourceAccounts", () => {
  it("treats a missing or blank value as no source accounts", () => {
    expect(parseOpsAgentSourceAccounts(undefined)).toEqual([]);
    expect(parseOpsAgentSourceAccounts("")).toEqual([]);
    expect(parseOpsAgentSourceAccounts("  ")).toEqual([]);
  });

  it("reads comma-separated account IDs and drops duplicates", () => {
    expect(parseOpsAgentSourceAccounts("111111111111, 222222222222,111111111111")).toEqual([
      "111111111111",
      "222222222222",
    ]);
  });

  it("rejects a value that is not a 12-digit account ID", () => {
    expect(() => parseOpsAgentSourceAccounts("111111111111,not-an-account")).toThrow(
      "OPS_AGENT_SOURCE_ACCOUNTS must be a comma-separated list of 12-digit AWS account IDs",
    );
  });
});
