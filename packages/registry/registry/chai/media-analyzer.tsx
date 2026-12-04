"use client";

import { MediaAnalyzer as ChaiMediaAnalyzer, type MediaAnalyzerProps } from "@chai-ui/react";
import "./chai-theme";

/**
 * Your app's defaults for every MediaAnalyzer. Props passed where it's used win.
 * The component itself comes from @chai-ui/react: update it with npm.
 */
const defaults: Partial<MediaAnalyzerProps> = {};

export function MediaAnalyzer(props: MediaAnalyzerProps) {
  return <ChaiMediaAnalyzer {...defaults} {...props} />;
}
