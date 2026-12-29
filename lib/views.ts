export const VIEWS = [
  ["overview", "Overview"], ["ideas", "Ideas"], ["content", "Content"], ["audience", "Audience"],
  ["companies", "Companies"], ["results", "Results"], ["rules", "Rules"], ["claude", "Claude"],
] as const;
export type View = (typeof VIEWS)[number][0];
export const isView = (v: string): v is View => VIEWS.some(([k]) => k === v);
