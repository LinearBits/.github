// Target shared oxlint config for LinearBits TS/JS repositories.
// Repos co-located beside ../linear-bits should import createOxlintConfig directly.
import { createOxlintConfig } from '../linear-bits/packages/oxlint-config/shared.mjs';

export default createOxlintConfig({
  extraIgnores: [],
  extraRules: {},
});
