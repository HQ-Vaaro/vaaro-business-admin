import manifest from "../../../../feature-flags.json";

// Build-time view of tech/feature-flags.json for the read-only admin flags page (TE-11, Task 21).
// There is no database flag table and no toggle: changing a flag is a manifest edit plus a store build.
export type FeatureFlag = {
  key: string;
  description: string;
  owner: string;
  default: boolean;
  reviewRef: string; // rule ID or review note that disclosed the flag
  introduced: string; // YYYY-MM-DD
  removeBy: string; // YYYY-MM-DD
  unusedReason?: string;
};
export type FlagManifest = { version: number; flags: FeatureFlag[] };

export const flagManifest: FlagManifest = manifest;
