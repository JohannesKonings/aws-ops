import cdkToolbox from "@jaykingson/cdk-toolbox/vite-plus-base";
import { defineApplicationConfig } from "@jaykingson/vite-plus-base";

export default defineApplicationConfig({
  bingo: {
    plugins: [cdkToolbox.preset()],
  },
  run: {
    tasks: {
      synth: {
        command: "cdk synth",
        cache: false,
      },
      diff: {
        command: "cdk diff",
        cache: false,
      },
      deploy: {
        command: "cdk deploy --all",
        cache: false,
      },
      "check-synth": {
        command: "cdk synth",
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
});
