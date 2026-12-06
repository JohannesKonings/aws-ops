import cdkToolbox from "@jaykingson/cdk-toolbox/vite-plus-base";
import { defineApplicationConfig } from "@jaykingson/vite-plus-base";

// A binding, so tsrs accepts Vite+ fields that PackageConfig does not list.
const config = {
  bingo: {
    plugins: [cdkToolbox.preset()],
  },
  run: {
    tasks: {
      synth: {
        command: "varlock run -- cdk synth",
        cache: false,
      },
      diff: {
        command: "varlock run -- cdk diff",
        cache: false,
      },
      deploy: {
        command: "varlock run -- cdk deploy --all",
        cache: false,
      },
      "check-synth": {
        command: "varlock run -- cdk synth",
        cache: false,
      },
      "check-all": {
        command: "vp run check-synth",
        cache: false,
      },
    },
  },
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts"],
    exclude: ["**/node_modules/**", "**/.git/**", "cdk.out/**"],
    passWithNoTests: true,
  },
};

export default defineApplicationConfig(config);
