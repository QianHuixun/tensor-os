import { APIResponse, Browser, expect, Page } from "@playwright/test";

export type E2ELoginCredentials = {
  name: string;
  email: string;
  password: string;
};

const LOGIN_EMAIL_LABEL = /^(Email|邮箱)$/i;
const LOGIN_PASSWORD_LABEL = /^(Password|密码)$/i;
const LOGIN_SUBMIT_BUTTON = /^(Login|登录)$/i;
const E2E_BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:3100";

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createUniqueSuffix(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createE2ELoginCredentials(): E2ELoginCredentials {
  const suffix = createUniqueSuffix();
  return {
    name: `E2E User ${suffix}`,
    email: `e2e_${suffix}@example.com`,
    password: `Passw0rd!${suffix.slice(-8)}`,
  };
}

export async function prepareClientState(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem("setShowTutorial", "false");
    localStorage.removeItem("sidebar-groups-open");
  });
}

export async function registerE2EUser(page: Page, credentials: E2ELoginCredentials): Promise<void> {
  await page.context().clearCookies();
  const response = await page.request.post("/api/auth/sign-up/email", {
    data: {
      name: credentials.name,
      email: credentials.email,
      password: credentials.password,
    },
  });
  if (!response.ok()) {
    const body = await response.text();
    throw new Error(`注册失败: ${response.status()} ${body}`);
  }
}

export async function loginWithCredentialsToPath(
  page: Page,
  path: string,
  credentials: E2ELoginCredentials,
): Promise<void> {
  await page.context().clearCookies();
  await page.goto(`/login?redirect=${encodeURIComponent(path)}`);
  await page.getByLabel(LOGIN_EMAIL_LABEL).fill(credentials.email);
  await page.getByLabel(LOGIN_PASSWORD_LABEL).fill(credentials.password);
  await page.getByRole("button", { name: LOGIN_SUBMIT_BUTTON }).click();
  await expect(page).toHaveURL(new RegExp(escapeRegExp(path)), { timeout: 15_000 });
}

export async function loginToPath(page: Page, path: string): Promise<E2ELoginCredentials> {
  const credentials = createE2ELoginCredentials();
  await registerE2EUser(page, credentials);
  await loginWithCredentialsToPath(page, path, credentials);
  return credentials;
}

export async function assertApiOk(response: APIResponse, action: string): Promise<void> {
  if (!response.ok()) {
    const body = await response.text();
    throw new Error(`${action}失败: ${response.status()} ${body}`);
  }
}

export async function getFavoriteUrls(page: Page): Promise<string[]> {
  const response = await page.request.get("/api/favorites");
  await assertApiOk(response, "获取收藏");
  const favorites = (await response.json()) as Array<{ url: string }>;
  return favorites.map((item) => item.url).sort();
}

export async function expectFavoriteUrls(page: Page, expectedUrls: string[]): Promise<void> {
  await expect.poll(async () => getFavoriteUrls(page)).toEqual([...expectedUrls].sort());
}

export async function assertFavoritesPersistInNewContext(
  browser: Browser,
  credentials: E2ELoginCredentials,
  expectedUrls: string[],
): Promise<void> {
  const context = await browser.newContext({ baseURL: E2E_BASE_URL });
  const page = await context.newPage();

  try {
    await prepareClientState(page);
    await loginWithCredentialsToPath(page, "/workbench/myfavorites", credentials);
    await expectFavoriteUrls(page, expectedUrls);
  } finally {
    await context.close();
  }
}

export async function clearFavorites(page: Page): Promise<void> {
  const response = await page.request.get("/api/favorites");
  if (!response.ok()) {
    throw new Error(`获取收藏失败: ${response.status()} ${response.statusText()}`);
  }

  const favorites = (await response.json()) as Array<{ url: string }>;
  for (const item of favorites) {
    const deleteResponse = await page.request.delete(`/api/favorites?url=${encodeURIComponent(item.url)}`);
    if (!deleteResponse.ok()) {
      throw new Error(`删除收藏失败: ${deleteResponse.status()} ${deleteResponse.statusText()}`);
    }
  }
}

export async function resetAvatar(page: Page): Promise<void> {
  const response = await page.request.delete("/api/user/avatar");
  if (!response.ok()) {
    throw new Error(`重置头像失败: ${response.status()} ${response.statusText()}`);
  }
}
