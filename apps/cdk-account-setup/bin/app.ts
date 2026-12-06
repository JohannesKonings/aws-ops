#!/usr/bin/env node
import { App } from "aws-cdk-lib";

import { AccountSetupStack } from "../lib/account-setup-stack.ts";

const app = new App({ analyticsReporting: false });
new AccountSetupStack(app, "AccountSetupStack");
