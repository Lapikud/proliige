declare module "eslint-plugin-jsx-a11y" {
  import type { Linter } from "eslint";

  const plugin: { flatConfigs: Record<"recommended" | "strict", { rules: Linter.RulesRecord }> };

  export default plugin;
}
