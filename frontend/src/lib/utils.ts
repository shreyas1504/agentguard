import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const REPO_URL = "https://github.com/shreyas1504/agentguard";
export const DOCS_URL = "https://shreyas1504.github.io/agentguard/";

export function repoFile(path: string): string {
  return `${REPO_URL}/blob/main/${path}`;
}
