import { ArnFormat, Stack, Validations } from "aws-cdk-lib";
import * as devopsagent from "aws-cdk-lib/aws-devopsagent";
import { CfnRole, ManagedPolicy, Role, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

import { OPS_AGENT_SOURCE_ROLE_NAME } from "../ops-agent-source-accounts.ts";

const OPS_AGENT_SPACE_NAME = "aws-ops";
const OPS_AGENT_SERVICE_PRINCIPAL = "aidevops.amazonaws.com";
const OPS_AGENT_ACCESS_POLICY = "AIDevOpsAgentAccessPolicy";
const OPS_AGENT_OPERATOR_APP_ACCESS_POLICY = "AIDevOpsOperatorAppAccessPolicy";

export type OpsAgentProps = {
  /** Account IDs this agent space observes. Each account has `DevOpsAgentRole-SecondaryAccount`. */
  readonly sourceAccountIds?: readonly string[];
};

/** AWS Ops Agent space for this account in the workload region. */
export class OpsAgent extends Construct {
  public readonly agentSpaceArn: string;

  constructor(scope: Construct, id: string, props: OpsAgentProps = {}) {
    super(scope, id);

    const stack = Stack.of(this);
    const { account } = stack;
    const operatorRole = new Role(this, "OperatorRole", {
      assumedBy: new ServicePrincipal(OPS_AGENT_SERVICE_PRINCIPAL),
      description: "Role AWS Ops Agent assumes for the operator web app.",
    });
    replaceAssumeRoleTrust(operatorRole, {
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { Service: OPS_AGENT_SERVICE_PRINCIPAL },
          Action: ["sts:AssumeRole", "sts:TagSession"],
          Condition: {
            StringEquals: {
              "aws:SourceAccount": account,
            },
            ArnLike: {
              "aws:SourceArn": stack.formatArn({
                service: "aidevops",
                resource: "agentspace/*",
                arnFormat: ArnFormat.NO_RESOURCE_NAME,
              }),
            },
          },
        },
      ],
    });
    operatorRole.addManagedPolicy(
      ManagedPolicy.fromAwsManagedPolicyName(OPS_AGENT_OPERATOR_APP_ACCESS_POLICY),
    );
    Validations.of(operatorRole).acknowledge({
      id: `AwsSolutions-IAM4[Policy::arn:<AWS::Partition>:iam::aws:policy/${OPS_AGENT_OPERATOR_APP_ACCESS_POLICY}]`,
      reason:
        "AWS Ops Agent requires the AWS-managed AIDevOpsOperatorAppAccessPolicy so operator web app permissions stay current.",
    });

    const agentSpace = new devopsagent.CfnAgentSpace(this, "AgentSpace", {
      name: OPS_AGENT_SPACE_NAME,
      operatorApp: {
        iam: {
          operatorAppRoleArn: operatorRole.roleArn,
        },
      },
    });
    this.agentSpaceArn = agentSpace.attrArn;
    const assumableRole = new Role(this, "AssumableRole", {
      assumedBy: new ServicePrincipal(OPS_AGENT_SERVICE_PRINCIPAL, {
        conditions: {
          StringEquals: {
            "aws:SourceAccount": account,
          },
          ArnEquals: {
            "aws:SourceArn": agentSpace.attrArn,
          },
        },
      }),
      description: "Role AWS Ops Agent assumes to investigate this account.",
    });
    assumableRole.addManagedPolicy(ManagedPolicy.fromAwsManagedPolicyName(OPS_AGENT_ACCESS_POLICY));
    Validations.of(assumableRole).acknowledge({
      id: `AwsSolutions-IAM4[Policy::arn:<AWS::Partition>:iam::aws:policy/${OPS_AGENT_ACCESS_POLICY}]`,
      reason:
        "AWS Ops Agent requires the AWS-managed AIDevOpsAgentAccessPolicy so investigation permissions stay current as AWS adds resource types.",
    });

    const monitorAssociation = new devopsagent.CfnAssociation(this, "MonitorAssociation", {
      agentSpaceId: agentSpace.attrAgentSpaceId,
      serviceId: "aws",
      configuration: {
        aws: {
          accountId: account,
          accountType: "monitor",
          assumableRoleArn: assumableRole.roleArn,
        },
      },
    });
    acknowledgeStaleRegionSchema(agentSpace);
    acknowledgeStaleRegionSchema(monitorAssociation);

    const sourceAccountIds = props.sourceAccountIds ?? [];
    if (sourceAccountIds.includes(account)) {
      throw new Error(
        "OPS_AGENT_SOURCE_ACCOUNTS lists this ops account. Source accounts are the other accounts the agent observes.",
      );
    }
    for (const sourceAccountId of sourceAccountIds) {
      const sourceAssociation = new devopsagent.CfnAssociation(this, `Source${sourceAccountId}`, {
        agentSpaceId: agentSpace.attrAgentSpaceId,
        serviceId: "aws",
        configuration: {
          sourceAws: {
            accountId: sourceAccountId,
            accountType: "source",
            assumableRoleArn: stack.formatArn({
              service: "iam",
              region: "",
              account: sourceAccountId,
              resource: "role",
              resourceName: OPS_AGENT_SOURCE_ROLE_NAME,
            }),
          },
        },
      });
      acknowledgeStaleRegionSchema(sourceAssociation);
    }
  }
}

type AssumeRoleTrustDocument = {
  Version: "2012-10-17";
  Statement: Array<{
    Effect: "Allow";
    Principal: { Service: string };
    Action: string | string[];
    Condition: Record<string, Record<string, string>>;
  }>;
};

function replaceAssumeRoleTrust(
  role: Role,
  assumeRolePolicyDocument: AssumeRoleTrustDocument,
): void {
  const resource = role.node.defaultChild;
  if (!(resource instanceof CfnRole)) {
    throw new Error("Operator role is not an IAM role.");
  }
  resource.assumeRolePolicyDocument = assumeRolePolicyDocument;
}

function acknowledgeStaleRegionSchema(resource: Construct): void {
  Validations.of(resource).acknowledge({
    id: "CloudFormation-Validate::F3006",
    reason:
      "AWS documents the Ops Agent in the workload region. The installed CloudFormation schema does not list those resource types there yet.",
  });
}
