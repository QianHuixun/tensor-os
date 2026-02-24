import { expect, Page, test } from "@playwright/test";

const AUTH_USER = {
  id: "e2e-user",
  email: "e2e-user@example.com",
  name: "E2E User",
  image: null,
  emailVerified: true,
  createdAt: new Date("2026-02-09T09:00:00.000Z").toISOString(),
  updatedAt: new Date("2026-02-09T09:00:00.000Z").toISOString(),
};

let mockedModelRepo: unknown[] = [];
let mockedDatasets: unknown[] = [];
let mockedDatasetVersions: unknown[] = [];

function seedMetadata() {
  mockedModelRepo = [];
  mockedDatasets = [];
  mockedDatasetVersions = [];
}

async function mockBackendApis(page: Page) {
  let favorites: Array<{ title: string; url: string; icon?: string; category?: string }> = [];

  await page.route("**/api/auth/**", async (route) => {
    const url = route.request().url();

    if (url.includes("/api/auth/get-session")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          session: {
            id: "session-1",
            userId: AUTH_USER.id,
            token: "session-token",
            expiresAt: new Date("2026-03-01T00:00:00.000Z").toISOString(),
            createdAt: new Date("2026-02-09T09:00:00.000Z").toISOString(),
            updatedAt: new Date("2026-02-09T09:00:00.000Z").toISOString(),
          },
          user: AUTH_USER,
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.route("**/api/favorites**", async (route) => {
    const method = route.request().method();
    const requestUrl = new URL(route.request().url());

    if (method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(favorites),
      });
      return;
    }

    if (method === "POST") {
      const body = route.request().postDataJSON() as {
        title: string;
        url: string;
        icon?: string;
        category?: string;
      };

      if (!favorites.some((item) => item.url === body.url)) {
        favorites.push(body);
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
      return;
    }

    if (method === "DELETE") {
      const targetUrl = requestUrl.searchParams.get("url");
      favorites = favorites.filter((item) => item.url !== targetUrl);

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.route("**/api/model-repo", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockedModelRepo),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });

  await page.route("**/api/datasets", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockedDatasets),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });

  await page.route("**/api/dataset-versions", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockedDatasetVersions),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
}

test.beforeEach(async ({ page }) => {
  seedMetadata();
  await mockBackendApis(page);

  await page.addInitScript(() => {
    localStorage.setItem("setShowTutorial", "false");
  });

  page.on("dialog", async (dialog) => {
    await dialog.accept();
  });
});

test("收藏功能 — 添加收藏后侧边栏显示，取消后恢复暂无收藏", async ({ page }) => {
  await page.goto("/workbench/datamanagement/dataset");

  const sidebar = page.locator('[data-sidebar="sidebar"]');
  const favSection = sidebar.locator('[title="我的收藏"]');
  const dataManageSection = sidebar.locator('[title="数据管理"]');

  // 1. 初始状态：我的收藏区显示"暂无收藏"
  await expect(favSection.getByText("暂无收藏")).toBeVisible();

  // 2. 鼠标悬停"数据集"菜单项，点击收藏按钮
  const datasetLink = dataManageSection.locator('a[href="/workbench/datamanagement/dataset"]');
  await datasetLink.hover();
  await datasetLink.getByRole("button", { name: "收藏" }).click();

  // 3. "暂无收藏"消失，我的收藏区出现"数据集"
  await expect(favSection.getByText("暂无收藏")).not.toBeVisible();
  await expect(favSection.getByText("数据集")).toBeVisible();

  // 4. 原位按钮变为"取消收藏"
  await datasetLink.hover();
  await expect(datasetLink.getByRole("button", { name: "取消收藏" })).toBeVisible();

  // 5. 取消收藏
  await datasetLink.getByRole("button", { name: "取消收藏" }).click();

  // 6. "暂无收藏"恢复
  await expect(favSection.getByText("暂无收藏")).toBeVisible();
  await expect(favSection.getByText("数据集")).not.toBeVisible();
});

test("收藏功能 — 可同时收藏多个菜单项", async ({ page }) => {
  await page.goto("/workbench/datamanagement/dataset");

  const sidebar = page.locator('[data-sidebar="sidebar"]');
  const favSection = sidebar.locator('[title="我的收藏"]');
  const dataManageSection = sidebar.locator('[title="数据管理"]');
  const modelSection = sidebar.locator('[title="模型定制"]');

  // 收藏"数据集"
  const datasetLink = dataManageSection.locator('a[href="/workbench/datamanagement/dataset"]');
  await datasetLink.hover();
  await datasetLink.getByRole("button", { name: "收藏" }).click();
  await expect(favSection.getByText("数据集")).toBeVisible();

  // 收藏"模型仓库"
  const modelRepoLink = modelSection.locator('a[href="/workbench/customization/modelrepo"]');
  await modelRepoLink.hover();
  await modelRepoLink.getByRole("button", { name: "收藏" }).click();
  await expect(favSection.getByText("模型仓库")).toBeVisible();

  // 两个收藏同时存在
  await expect(favSection.getByText("数据集")).toBeVisible();
  await expect(favSection.getByText("模型仓库")).toBeVisible();
});

test("收藏功能 — 从我的收藏区域取消收藏", async ({ page }) => {
  await page.goto("/workbench/datamanagement/dataset");

  const sidebar = page.locator('[data-sidebar="sidebar"]');
  const favSection = sidebar.locator('[title="我的收藏"]');
  const modelSection = sidebar.locator('[title="模型定制"]');

  // 先收藏"模型仓库"
  const modelRepoLink = modelSection.locator('a[href="/workbench/customization/modelrepo"]');
  await modelRepoLink.hover();
  await modelRepoLink.getByRole("button", { name: "收藏" }).click();
  await expect(favSection.getByText("模型仓库")).toBeVisible();

  // 从"我的收藏"区域中，悬停并取消收藏
  const favItem = favSection.locator('a[href="/workbench/customization/modelrepo"]');
  await favItem.hover();
  await favItem.getByRole("button", { name: "取消收藏" }).click();

  // 恢复"暂无收藏"
  await expect(favSection.getByText("暂无收藏")).toBeVisible();
});

test("收藏功能 — 页面导航后收藏状态保持", async ({ page }) => {
  await page.goto("/workbench/datamanagement/dataset");

  const sidebar = page.locator('[data-sidebar="sidebar"]');
  const favSection = sidebar.locator('[title="我的收藏"]');
  const dataManageSection = sidebar.locator('[title="数据管理"]');

  // 收藏"数据集"
  const datasetLink = dataManageSection.locator('a[href="/workbench/datamanagement/dataset"]');
  await datasetLink.hover();
  await datasetLink.getByRole("button", { name: "收藏" }).click();
  await expect(favSection.getByText("数据集")).toBeVisible();

  // 导航到另一个页面
  await page.goto("/workbench/myfavorites");

  // 收藏仍然在侧边栏
  await expect(favSection.getByText("数据集")).toBeVisible();

  // 原位按钮仍为"取消收藏"
  const datasetLinkAfterNav = dataManageSection.locator('a[href="/workbench/datamanagement/dataset"]');
  await datasetLinkAfterNav.hover();
  await expect(datasetLinkAfterNav.getByRole("button", { name: "取消收藏" })).toBeVisible();
});

test("收藏功能 — 删除部分收藏后剩余收藏不受影响", async ({ page }) => {
  await page.goto("/workbench/datamanagement/dataset");

  const sidebar = page.locator('[data-sidebar="sidebar"]');
  const favSection = sidebar.locator('[title="我的收藏"]');
  const dataManageSection = sidebar.locator('[title="数据管理"]');
  const modelSection = sidebar.locator('[title="模型定制"]');

  // 收藏两个项目
  const datasetLink = dataManageSection.locator('a[href="/workbench/datamanagement/dataset"]');
  await datasetLink.hover();
  await datasetLink.getByRole("button", { name: "收藏" }).click();

  const modelRepoLink = modelSection.locator('a[href="/workbench/customization/modelrepo"]');
  await modelRepoLink.hover();
  await modelRepoLink.getByRole("button", { name: "收藏" }).click();

  await expect(favSection.getByText("数据集")).toBeVisible();
  await expect(favSection.getByText("模型仓库")).toBeVisible();

  // 仅取消"数据集"
  await datasetLink.hover();
  await datasetLink.getByRole("button", { name: "取消收藏" }).click();

  // "数据集"消失，"模型仓库"保留
  await expect(favSection.getByText("模型仓库")).toBeVisible();
  // "暂无收藏"不应出现，因为还有一个收藏
  await expect(favSection.getByText("暂无收藏")).not.toBeVisible();
});
