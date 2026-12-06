import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vite-plus/test";

import { CdkAppStack } from "./cdk-app-stack.ts";

describe("CdkAppStack", () => {
  it("synthesizes no resources", () => {
    const app = new App({ analyticsReporting: false });
    const stack = new CdkAppStack(app, "CdkAppStack");
    const template = Template.fromStack(stack);

    expect(template.toJSON().Resources ?? {}).toEqual({});
  });
});
