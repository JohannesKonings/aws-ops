#!/usr/bin/env node
import { App } from "aws-cdk-lib";

import { CdkAppStack } from "../lib/cdk-app-stack.ts";

const app = new App({ analyticsReporting: false });
new CdkAppStack(app, "CdkAppStack");
