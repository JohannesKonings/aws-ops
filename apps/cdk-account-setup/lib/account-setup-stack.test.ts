import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vite-plus/test";

import { AccountSetupStack } from "./account-setup-stack.ts";

describe("AccountSetupStack", () => {
  it("synthesizes no resources", () => {
    const app = new App({ analyticsReporting: false });
    const stack = new AccountSetupStack(app, "AccountSetupStack");
    const template = Template.fromStack(stack);

    expect(template.toJSON().Resources ?? {}).toEqual({});
  });
});
