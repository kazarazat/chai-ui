"use client";

import { Composer as ChaiComposer, type ComposerProps } from "@chai-ui/react";
import "./chai-theme";

/**
 * Your app's defaults for every Composer. Props passed where it's used win.
 * The component itself comes from @chai-ui/react: update it with npm.
 */
const defaults: Partial<ComposerProps> = {};

export function Composer(props: ComposerProps) {
  return <ChaiComposer {...defaults} {...props} />;
}
