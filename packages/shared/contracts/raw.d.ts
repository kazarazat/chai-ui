/** Vite's `?raw` imports: a file's text, for tests that add a stylesheet themselves. */
declare module "*.css?raw" {
  const text: string;
  export default text;
}
