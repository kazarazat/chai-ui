"use client";

import { InteractiveResponse as ChaiInteractiveResponse, type InteractiveResponseProps } from "@chai-ui/react";
import "./chai-theme";

/**
 * Your app's defaults for every InteractiveResponse. Props passed where it's used win.
 * The component itself comes from @chai-ui/react: update it with npm.
 */
const defaults: Partial<InteractiveResponseProps> = {};

export function InteractiveResponse(props: InteractiveResponseProps) {
  return <ChaiInteractiveResponse {...defaults} {...props} />;
}
