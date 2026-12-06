import { defineWorkspaceConfig } from "@jaykingson/vite-plus-base";

// A binding, so tsrs accepts Vite+ fields that WorkspaceConfig does not list.
const config = {
  bingo: {
    blockPackageJson: { name: "aws-ops" },
  },
  create: {
    defaultTemplate: "@jaykingson",
  },
  test: {
    passWithNoTests: true,
  },
};

export default defineWorkspaceConfig(config);
