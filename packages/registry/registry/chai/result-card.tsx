"use client";

import { ResultCard as ChaiResultCard, type ResultCardProps } from "@chai-ui/react";
import "./chai-theme";

/**
 * Your app's defaults for every ResultCard. Props passed where it's used win.
 * The component itself comes from @chai-ui/react: update it with npm.
 */
const defaults: Partial<ResultCardProps> = {};

export function ResultCard(props: ResultCardProps) {
  return <ChaiResultCard {...defaults} {...props} />;
}
