/** Key in the ops account `envs` secret. Comma-separated 12-digit account IDs. */
export const OPS_AGENT_SOURCE_ACCOUNTS = "OPS_AGENT_SOURCE_ACCOUNTS";

/** Role name created in each source account. The ops account association uses this name. */
export const OPS_AGENT_SOURCE_ROLE_NAME = "DevOpsAgentRole-SecondaryAccount";

const ACCOUNT_ID_PATTERN = /^\d{12}$/;

/** Account IDs from `OPS_AGENT_SOURCE_ACCOUNTS`. An empty value observes no other accounts. */
export function parseOpsAgentSourceAccounts(value: string | undefined): string[] {
  if (value === undefined || value.trim() === "") {
    return [];
  }

  const accountIds = value
    .split(",")
    .map((accountId) => accountId.trim())
    .filter((accountId) => accountId !== "");
  for (const accountId of accountIds) {
    if (!ACCOUNT_ID_PATTERN.test(accountId)) {
      throw new Error(
        `${OPS_AGENT_SOURCE_ACCOUNTS} must be a comma-separated list of 12-digit AWS account IDs. Received ${JSON.stringify(accountId)}.`,
      );
    }
  }

  return [...new Set(accountIds)];
}
