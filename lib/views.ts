export const VIEWS = [
  ["overview", "Overview"], ["audience", "Audience"], ["companies", "Companies"], ["ideas", "Ideas"],
  ["content", "Content"], ["results", "Results"], ["rules", "Rules"], ["claude", "Claude"], ["preview", "Preview"],
] as const;
export type View = (typeof VIEWS)[number][0];
export const isView = (v: string): v is View => VIEWS.some(([k]) => k === v);
