import { CfnOutput, Stack, type StackProps } from "aws-cdk-lib";
import { Construct } from "constructs";

import { OpsAgent } from "./constructs/OpsAgent.ts";

export type AccountSetupStackProps = StackProps & {
  /** Account IDs from `OPS_AGENT_SOURCE_ACCOUNTS` in the ops account `envs` secret. */
  readonly sourceAccountIds?: readonly string[];
};

/** AWS Ops Agent space for this account in the workload region. */
export class AccountSetupStack extends Stack {
  constructor(scope: Construct, id: string, props?: AccountSetupStackProps) {
    super(scope, id, props);

    const opsAgent = new OpsAgent(this, "OpsAgent", {
      sourceAccountIds: props?.sourceAccountIds,
    });
    new CfnOutput(this, "OpsAgentSpaceArn", {
      value: opsAgent.agentSpaceArn,
      description: "AWS Ops Agent space ARN. Source account roles trust this ARN.",
    });
  }
}
