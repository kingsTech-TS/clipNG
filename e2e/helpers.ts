import { expect, type Page } from "@playwright/test";

export const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
export const PASSWORD = "Clipng-e2e-2026";

/** Registers a fresh account directly against the API (example.com addresses pass email validation). */
export async function register(role: "creator" | "advertiser") {
  const tag = `${role.slice(0, 3)}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const body = {
    full_name: role === "creator" ? "Ada Test" : "Bola Brand",
    email: `${tag}@example.com`,
    username: tag,
    password: PASSWORD,
    confirm_password: PASSWORD,
    role,
    ...(role === "advertiser" ? { company_name: "Test Foods Ltd" } : {}),
  };
  const res = await fetch(`${API}/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`register failed: ${res.status} ${await res.text()}`);
  return body;
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return () => expect(errors, errors.join("\n")).toEqual([]);
}
