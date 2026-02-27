import { expect, Page, test } from "@playwright/test";
import {
  assertFavoritesPersistInNewContext,
  clearFavorites,
  expectFavoriteUrls,
  loginToPath,
  prepareClientState,
  type E2ELoginCredentials,
} from "./helpers/real-chain";

const DATASET_PATH = "/workbench/datamanagement/dataset";
const MODEL_REPO_PATH = "/workbench/customization/modelrepo";

let credentials: E2ELoginCredentials;

function sidebarSection(page: Page, title: string) {
  return page.locator('[data-sidebar="sidebar"]').locator(`[title="${title}"]`);
}

async function addFavoriteFromSection(page: Page, sectionTitle: string, url: string) {
  const link = sidebarSection(page, sectionTitle).locator(`a[href="${url}"]`);
  await link.hover();
  await link.getByRole("button", { name: "收藏" }).click();
}

async function removeFavoriteFromSection(page: Page, sectionTitle: string, url: string) {
  const link = sidebarSection(page, sectionTitle).locator(`a[href="${url}"]`);
  await link.hover();
  await link.getByRole("button", { name: "取消收藏" }).click();
}

test.beforeEach(async ({ page }) => {
  await prepareClientState(page);
  page.on("dialog", async (dialog) => {
    await dialog.accept();
  });

  credentials = await loginToPath(page, DATASET_PATH);
  await clearFavorites(page);
  await page.goto(DATASET_PATH);
  await expect(page.getByRole("heading", { name: "数据集" })).toBeVisible();
  await expectFavoriteUrls(page, []);
});

test.afterEach(async ({ page }) => {
  try {
    await clearFavorites(page);
  } catch {
    // Ignore cleanup failures to avoid masking assertion errors.
  }
});

test("收藏功能 — 添加收藏后侧边栏显示，取消后恢复暂无收藏", async ({ page }) => {
  const favSection = sidebarSection(page, "我的收藏");

  await expect(favSection.getByText("暂无收藏")).toBeVisible();

  await addFavoriteFromSection(page, "数据管理", DATASET_PATH);

  await expect(favSection.getByText("暂无收藏")).not.toBeVisible();
  await expect(favSection.getByText("数据集")).toBeVisible();
  await expectFavoriteUrls(page, [DATASET_PATH]);

  await removeFavoriteFromSection(page, "数据管理", DATASET_PATH);

  await expect(favSection.getByText("暂无收藏")).toBeVisible();
  await expect(favSection.getByText("数据集")).not.toBeVisible();
  await expectFavoriteUrls(page, []);
});

test("收藏功能 — 从我的收藏区域取消收藏", async ({ page }) => {
  const favSection = sidebarSection(page, "我的收藏");

  await addFavoriteFromSection(page, "模型定制", MODEL_REPO_PATH);
  const favItem = favSection.locator(`a[href="${MODEL_REPO_PATH}"]`);
  await expect(favItem).toBeVisible();
  await expectFavoriteUrls(page, [MODEL_REPO_PATH]);

  await favItem.hover();
  await favItem.getByRole("button", { name: "取消收藏" }).click();

  await expect(favSection.getByText("暂无收藏")).toBeVisible();
  await expectFavoriteUrls(page, []);
});

test("收藏功能 — 页面导航后收藏状态保持", async ({ browser, page }) => {
  await addFavoriteFromSection(page, "数据管理", DATASET_PATH);
  await expectFavoriteUrls(page, [DATASET_PATH]);

  await page.goto("/workbench/myfavorites");
  await expectFavoriteUrls(page, [DATASET_PATH]);
  await assertFavoritesPersistInNewContext(browser, credentials, [DATASET_PATH]);
});

test("收藏功能 — 删除部分收藏后剩余收藏不受影响", async ({ page }) => {
  const favSection = sidebarSection(page, "我的收藏");

  await addFavoriteFromSection(page, "数据管理", DATASET_PATH);
  await addFavoriteFromSection(page, "模型定制", MODEL_REPO_PATH);
  await expectFavoriteUrls(page, [DATASET_PATH, MODEL_REPO_PATH]);

  await removeFavoriteFromSection(page, "数据管理", DATASET_PATH);

  await expect(favSection.getByText("模型仓库")).toBeVisible();
  await expectFavoriteUrls(page, [MODEL_REPO_PATH]);

  await page.reload();
  await expectFavoriteUrls(page, [MODEL_REPO_PATH]);
});
