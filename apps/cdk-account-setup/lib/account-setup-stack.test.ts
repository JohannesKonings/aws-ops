import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vite-plus/test";

import { AccountSetupStack } from "./account-setup-stack.ts";

const ACCOUNT_ID = "123456789012";
const WORKLOAD_REGION = "us-east-2";

describe("AccountSetupStack", () => {
  it("creates an Ops Agent space with IAM operator sign-in and a monitor association for this account", () => {
    const app = new App({
      analyticsReporting: false,
      context: {
        "@aws-cdk/core:enablePartitionLiterals": true,
      },
    });
    const stack = new AccountSetupStack(app, "AccountSetupStack", {
      env: {
        account: ACCOUNT_ID,
        region: WORKLOAD_REGION,
      },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs("AWS::DevOpsAgent::AgentSpace", 1);
    template.hasResource("AWS::DevOpsAgent::AgentSpace", {
      Properties: {
        Name: "aws-ops",
        OperatorApp: {
          Iam: {
            OperatorAppRoleArn: Match.anyValue(),
          },
          Idc: Match.absent(),
          Idp: Match.absent(),
        },
        KmsKeyArn: Match.absent(),
      },
    });

    template.resourceCountIs("AWS::DevOpsAgent::Association", 1);
    const [association] = resourceProperties(template, "AWS::DevOpsAgent::Association");
    expect(association?.ServiceId).toBe("aws");
    expect(association?.Configuration).toEqual({
      Aws: {
        AccountId: ACCOUNT_ID,
        AccountType: "monitor",
        AssumableRoleArn: expect.any(Object),
      },
    });

    const [agentSpaceLogicalId] = Object.keys(
      template.findResources("AWS::DevOpsAgent::AgentSpace"),
    );
    const roles = iamRolesByLogicalId(template);
    const configuration = isRecord(association?.Configuration)
      ? association.Configuration
      : undefined;
    const awsConfiguration = isRecord(configuration?.Aws) ? configuration.Aws : undefined;
    const assumableRole = roles.get(roleLogicalId(awsConfiguration?.AssumableRoleArn) ?? "");
    expect(assumableRole?.AssumeRolePolicyDocument).toEqual({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Action: "sts:AssumeRole",
          Principal: {
            Service: "aidevops.amazonaws.com",
          },
          Condition: {
            StringEquals: {
              "aws:SourceAccount": ACCOUNT_ID,
            },
            ArnEquals: {
              "aws:SourceArn": { "Fn::GetAtt": [agentSpaceLogicalId, "Arn"] },
            },
          },
        },
      ],
    });
    expect(assumableRole?.ManagedPolicyArns).toEqual([
      {
        "Fn::Join": [
          "",
          ["arn:", { Ref: "AWS::Partition" }, ":iam::aws:policy/AIDevOpsAgentAccessPolicy"],
        ],
      },
    ]);
    expect(assumableRole).not.toHaveProperty("Policies");

    const [agentSpace] = resourceProperties(template, "AWS::DevOpsAgent::AgentSpace");
    const operatorApp = isRecord(agentSpace?.OperatorApp) ? agentSpace.OperatorApp : undefined;
    const iamSignIn = isRecord(operatorApp?.Iam) ? operatorApp.Iam : undefined;
    const operatorRole = roles.get(roleLogicalId(iamSignIn?.OperatorAppRoleArn) ?? "");
    expect(operatorRole?.AssumeRolePolicyDocument).toEqual({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Action: ["sts:AssumeRole", "sts:TagSession"],
          Principal: {
            Service: "aidevops.amazonaws.com",
          },
          Condition: {
            StringEquals: {
              "aws:SourceAccount": ACCOUNT_ID,
            },
            ArnLike: {
              "aws:SourceArn": `arn:aws:aidevops:${WORKLOAD_REGION}:${ACCOUNT_ID}:agentspace/*`,
            },
          },
        },
      ],
    });
    expect(operatorRole?.ManagedPolicyArns).toEqual([
      {
        "Fn::Join": [
          "",
          ["arn:", { Ref: "AWS::Partition" }, ":iam::aws:policy/AIDevOpsOperatorAppAccessPolicy"],
        ],
      },
    ]);
  });

  it("associates each source account through DevOpsAgentRole-SecondaryAccount", () => {
    const template = Template.fromStack(
      stack({ sourceAccountIds: ["111111111111", "222222222222"] }),
    );

    template.resourceCountIs("AWS::DevOpsAgent::Association", 3);
    const associations = resourceProperties(template, "AWS::DevOpsAgent::Association");
    expect(associations.map((association) => association.Configuration)).toEqual(
      expect.arrayContaining([
        {
          SourceAws: {
            AccountId: "111111111111",
            AccountType: "source",
            AssumableRoleArn: "arn:aws:iam::111111111111:role/DevOpsAgentRole-SecondaryAccount",
          },
        },
        {
          SourceAws: {
            AccountId: "222222222222",
            AccountType: "source",
            AssumableRoleArn: "arn:aws:iam::222222222222:role/DevOpsAgentRole-SecondaryAccount",
          },
        },
      ]),
    );
  });

  it("rejects the ops account as a source account", () => {
    expect(() => stack({ sourceAccountIds: [ACCOUNT_ID] })).toThrow(
      "OPS_AGENT_SOURCE_ACCOUNTS lists this ops account",
    );
  });
});

function stack(props: { sourceAccountIds?: readonly string[] } = {}) {
  const app = new App({
    analyticsReporting: false,
    context: {
      "@aws-cdk/core:enablePartitionLiterals": true,
    },
  });
  return new AccountSetupStack(app, "AccountSetupStack", {
    env: {
      account: ACCOUNT_ID,
      region: WORKLOAD_REGION,
    },
    sourceAccountIds: props.sourceAccountIds,
  });
}

function resourceProperties(template: Template, type: string): Array<Record<string, unknown>> {
  return Object.values(template.findResources(type)).map((resource) => {
    const properties = isRecord(resource.Properties) ? resource.Properties : {};
    return properties;
  });
}

function iamRolesByLogicalId(template: Template): Map<string, Record<string, unknown>> {
  const roles = new Map<string, Record<string, unknown>>();
  for (const [logicalId, resource] of Object.entries(template.findResources("AWS::IAM::Role"))) {
    if (isRecord(resource) && isRecord(resource.Properties)) {
      roles.set(logicalId, resource.Properties);
    }
  }
  return roles;
}

function roleLogicalId(value: unknown): string | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const getAtt = value["Fn::GetAtt"];
  if (Array.isArray(getAtt) && typeof getAtt[0] === "string") {
    return getAtt[0];
  }
  if (typeof getAtt === "string") {
    return getAtt.split(".")[0];
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
