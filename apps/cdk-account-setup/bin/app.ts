#!/usr/bin/env node
/// <reference types="node" />
import { App } from "aws-cdk-lib";

import { WORKLOAD_REGION } from "../../../lib/workload-region.ts";
import { AccountFoundationStack } from "../lib/account-foundation-stack.ts";
import { AccountSetupStack } from "../lib/account-setup-stack.ts";
import { parseOpsAgentSourceAccounts } from "../lib/ops-agent-source-accounts.ts";

const app = new App({ analyticsReporting: false });
const env = {
  account: process.env.AWS_ACCOUNT_ID ?? process.env.CDK_DEFAULT_ACCOUNT,
  region: WORKLOAD_REGION,
};

new AccountSetupStack(app, "AccountSetupStack", {
  env,
  sourceAccountIds: parseOpsAgentSourceAccounts(process.env.OPS_AGENT_SOURCE_ACCOUNTS),
});
new AccountFoundationStack(app, "AccountFoundationStack", { env });
