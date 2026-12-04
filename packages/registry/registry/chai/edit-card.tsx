"use client";

import { EditCard as ChaiEditCard, type EditCardProps } from "@chai-ui/react";
import "./chai-theme";

/**
 * Your app's defaults for every EditCard. Props passed where it's used win.
 * The component itself comes from @chai-ui/react: update it with npm.
 */
const defaults: Partial<EditCardProps> = {};

export function EditCard(props: EditCardProps) {
  return <ChaiEditCard {...defaults} {...props} />;
}
