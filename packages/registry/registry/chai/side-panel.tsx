"use client";

import { SidePanel as ChaiSidePanel, type SidePanelProps } from "@chai-ui/react";
import "./chai-theme";

/**
 * Your app's defaults for every SidePanel. Props passed where it's used win.
 * The component itself comes from @chai-ui/react: update it with npm.
 */
const defaults: Partial<SidePanelProps> = {};

export function SidePanel(props: SidePanelProps) {
  return <ChaiSidePanel {...defaults} {...props} />;
}
