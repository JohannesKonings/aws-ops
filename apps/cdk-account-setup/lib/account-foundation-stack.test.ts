import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vite-plus/test";

import { AccountFoundationStack } from "./account-foundation-stack.ts";

const ACCOUNT_ID = "123456789012";
const WORKLOAD_REGION = "us-east-2";

describe("AccountFoundationStack", () => {
  it("keeps the account key, alias, and envs secret on their current logical ids", () => {
    const app = new App({
      analyticsReporting: false,
      context: {
        "@aws-cdk/core:enablePartitionLiterals": true,
      },
    });
    const stack = new AccountFoundationStack(app, "AccountFoundationStack", {
      env: {
        account: ACCOUNT_ID,
        region: WORKLOAD_REGION,
      },
    });
    const template = Template.fromStack(stack);
    const keyLogicalId = "AccountKeyA70E2A1C";

    expect(template.findResources("AWS::KMS::Key")).toHaveProperty(keyLogicalId);
    template.hasResourceProperties("AWS::KMS::Key", {
      EnableKeyRotation: true,
      Description: "Account key for this workload region.",
      KeyPolicy: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: "AllowStackRefactorDescribeKey",
            Effect: "Allow",
            Action: "kms:DescribeKey",
            Resource: "*",
            Principal: {
              AWS: [
                `arn:aws:iam::${ACCOUNT_ID}:role/cdk-hnb659fds-deploy-role-${ACCOUNT_ID}-${WORKLOAD_REGION}`,
                `arn:aws:iam::${ACCOUNT_ID}:role/cdk-hnb659fds-cfn-exec-role-${ACCOUNT_ID}-${WORKLOAD_REGION}`,
              ],
              Service: "cloudformation.amazonaws.com",
            },
          }),
        ]),
      },
    });
    expect(template.findResources("AWS::KMS::Alias")).toHaveProperty("AccountKeyAlias7BF6A84E");
    template.hasResource("AWS::KMS::Alias", {
      DeletionPolicy: "Retain",
      UpdateReplacePolicy: "Retain",
      Properties: {
        AliasName: "alias/account",
        TargetKeyId: { "Fn::GetAtt": [keyLogicalId, "Arn"] },
      },
    });

    expect(template.findResources("AWS::SecretsManager::Secret")).toHaveProperty(
      "EnvsSecret13077683",
    );
    template.hasResource("AWS::SecretsManager::Secret", {
      DeletionPolicy: "Retain",
      UpdateReplacePolicy: "Retain",
      Properties: {
        Name: "envs",
        Description: "Account environment values. JSON object keyed by variable name.",
        KmsKeyId: { "Fn::GetAtt": [keyLogicalId, "Arn"] },
        SecretString: Match.absent(),
        GenerateSecretString: {
          SecretStringTemplate: "{}",
          GenerateStringKey: "initial",
        },
      },
    });
  });
});
