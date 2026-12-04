"use client";

import { ChaiProvider as Provider, type ChaiProviderProps } from "@chai-ui/react";

/**
 * Chai's reasoning models (Enhance, model routing, text replies), as a
 * client component you can put in a server layout. Set your defaults here.
 */
const defaults: Partial<ChaiProviderProps> = {};

export function ChaiProvider(props: ChaiProviderProps) {
  return <Provider {...defaults} {...props} />;
}
