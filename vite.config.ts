import { defineWorkspaceConfig } from "@jaykingson/vite-plus-base";

export default defineWorkspaceConfig({
  bingo: {
    blockPackageJson: { name: "aws-ops" },
  },
  create: {
    defaultTemplate: "@jaykingson",
  },
  test: {
    passWithNoTests: true,
  },
});
