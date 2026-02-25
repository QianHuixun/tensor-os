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

type StorageSeed = {
  modelRepo?: unknown[];
  datasets?: unknown[];
  datasetVersions?: unknown[];
  setShowTutorial?: string;
};

let mockedModelRepo: unknown[] = [];
let mockedDatasets: unknown[] = [];
let mockedDatasetVersions: unknown[] = [];

function seedMetadata(seed: StorageSeed) {
  mockedModelRepo = seed.modelRepo ? JSON.parse(JSON.stringify(seed.modelRepo)) : [];
  mockedDatasets = seed.datasets ? JSON.parse(JSON.stringify(seed.datasets)) : [];
  mockedDatasetVersions = seed.datasetVersions ? JSON.parse(JSON.stringify(seed.datasetVersions)) : [];
}

async function mockBackendApis(page: Page) {
  let signInAttempt = 0;
  let favorites: Array<{ title: string; url: string; icon?: string; category?: string }> = [];

  await page.route("**/api/auth/**", async (route) => {
    const url = route.request().url();

    if (url.includes("/api/auth/sign-up/email")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ token: "signup-token", user: AUTH_USER }),
      });
      return;
    }

    if (url.includes("/api/auth/sign-in/email")) {
      signInAttempt += 1;

      if (signInAttempt === 1) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ message: "邮箱或密码错误" }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ token: "signin-token", user: AUTH_USER }),
      });
      return;
    }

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

    if (url.includes("/api/auth/sign-out")) {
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

    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON() as { items?: unknown[] };
      mockedModelRepo = Array.isArray(body.items) ? body.items : [];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
      return;
    }

    await route.fulfill({ status: 405, contentType: "application/json", body: JSON.stringify({ error: "Method Not Allowed" }) });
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

    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON() as { items?: unknown[] };
      mockedDatasets = Array.isArray(body.items) ? body.items : [];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
      return;
    }

    await route.fulfill({ status: 405, contentType: "application/json", body: JSON.stringify({ error: "Method Not Allowed" }) });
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

    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON() as { items?: unknown[] };
      mockedDatasetVersions = Array.isArray(body.items) ? body.items : [];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
      return;
    }

    await route.fulfill({ status: 405, contentType: "application/json", body: JSON.stringify({ error: "Method Not Allowed" }) });
  });
}

async function seedStorage(page: Page, seed: StorageSeed) {
  seedMetadata(seed);

  await page.addInitScript((seedData: Pick<StorageSeed, "setShowTutorial">) => {
    if (seedData.setShowTutorial) {
      localStorage.setItem("setShowTutorial", seedData.setShowTutorial);
    }
  }, { setShowTutorial: seed.setShowTutorial });
}

test.beforeEach(async ({ page }) => {
  seedMetadata({});
  await mockBackendApis(page);

  page.on("dialog", async (dialog) => {
    await dialog.accept();
  });
});

test("登录和注册流程可用", async ({ page }) => {
  await page.goto("/signup");

  await page.getByLabel("Full Name").fill("回归测试用户");
  await page.getByLabel("Email").fill("e2e-user@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Passw0rd!");
  await page.getByLabel("Confirm Password").fill("Passw0rd!mismatch");
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page.getByText("密码不匹配")).toBeVisible();

  await page.getByLabel("Confirm Password").fill("Passw0rd!");
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).toHaveURL(/\/workbench\/concept/);

  await page.goto("/login?redirect=%2Fworkbench%2Fmyfavorites");
  await page.getByLabel("Email").fill("e2e-user@example.com");
  await page.getByLabel("Password").fill("wrong-pass");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByText("邮箱或密码错误")).toBeVisible();

  await page.getByLabel("Password").fill("Passw0rd!");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/workbench\/myfavorites/);
  await expect(page.getByRole("heading", { name: "我的收藏" })).toBeVisible();
});

test("模型仓库模块核心流程可用", async ({ page }) => {
  await seedStorage(page, {
    setShowTutorial: "false",
    modelRepo: [
      {
        id: "model-e2e-1",
        name: "E2E 模型",
        fileName: "model.safetensors",
        fileSize: 4096,
        status: "已上传",
        baseModel: "Qwen",
        source: "本地上传",
        uploadType: "manual",
        uploadMode: "folder",
        files: [
          {
            fileName: "model.safetensors",
            filePath: "weights/model.safetensors",
            fileSize: 4096,
            fileUrl: "https://example.com/model.safetensors",
            fileKey: "models/e2e/weights/model.safetensors",
          },
        ],
        createdAt: new Date("2026-02-09T09:00:00.000Z").toISOString(),
      },
    ],
  });

  await page.goto("/workbench/customization/modelrepo/model-e2e-1");
  await expect(page.getByText("E2E 模型")).toBeVisible();

  await page.getByRole("button", { name: "模型文件" }).click();
  await expect(page.getByText("model.safetensors")).toBeVisible();

  await page.goto("/workbench/customization/modelrepo/upload");
  await expect(page.getByRole("heading", { name: "模型上传" })).toBeVisible();
  await expect(page.getByText("模型名称")).toBeVisible();
  await expect(page.getByRole("button", { name: "确认" })).toBeVisible();
});

test("数据集模块基础功能可用", async ({ page }) => {
  const datasetId = "dataset-e2e-1";

  await seedStorage(page, {
    datasets: [
      {
        id: datasetId,
        name: "E2E 数据集",
        dataFormat: "文本生成-SFT",
        latestVersion: "V2",
        dataVolume: 2,
        updateTime: "2026-02-09 10:00:00",
        createTime: "2026-02-09 09:00:00",
        creator: "当前用户",
        description: "回归测试数据",
        uploadType: "manual",
      },
    ],
    datasetVersions: [
      {
        datasetId,
        version: "V2",
        description: "新增训练样本",
        uploadType: "local",
        createTime: "2026-02-09 10:00:00",
        updateTime: "2026-02-09 10:00:00",
        files: [
          {
            fileName: "train-v2.jsonl",
            filePath: "train-v2.jsonl",
            fileSize: 1024,
            fileUrl: "https://example.com/train-v2.jsonl",
            fileKey: "datasets/e2e/V2/train-v2.jsonl",
          },
        ],
      },
      {
        datasetId,
        version: "V1",
        description: "初始版本",
        uploadType: "local",
        createTime: "2026-02-09 09:00:00",
        updateTime: "2026-02-09 09:00:00",
        files: [
          {
            fileName: "train-v1.jsonl",
            filePath: "train-v1.jsonl",
            fileSize: 512,
            fileUrl: "https://example.com/train-v1.jsonl",
            fileKey: "datasets/e2e/V1/train-v1.jsonl",
          },
        ],
      },
    ],
  });

  await page.goto("/workbench/datamanagement/dataset");

  await expect(page.getByRole("heading", { name: "数据集" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "E2E 数据集" })).toBeVisible();

  await page.getByPlaceholder("请输入").first().fill("E2E");
  await expect(page.getByRole("cell", { name: "E2E 数据集" })).toBeVisible();

  await page.getByRole("link", { name: "E2E 数据集 dataset-e2e-1" }).click();
  await expect(page).toHaveURL(new RegExp(`/workbench/datamanagement/dataset/dataset-details/${datasetId}`));
  await expect(page.getByRole("heading", { name: "E2E 数据集" })).toBeVisible();
  await expect(page.getByText("共2版本")).toBeVisible();

  await page.getByRole("button", { name: "新建版本" }).first().click();
  await expect(page).toHaveURL(new RegExp(`/workbench/datamanagement/dataset/create-new-version\\?datasetId=${datasetId}`));
  await expect(page.locator("#version")).toHaveValue("V3");

  await page.goto("/workbench/datamanagement/dataset");
  const row = page.locator("tr", { hasText: "E2E 数据集" });
  await row.getByRole("button").nth(1).click();
  await page.getByRole("menuitem", { name: "删除" }).click();
  await expect(page.getByText("暂无数据")).toBeVisible();
});

test("模型调优模块 — 创建调优任务按钮可跳转到创建页", async ({ page }) => {
  await page.goto("/workbench/customization/finetuning");

  await expect(page.getByRole("heading", { name: "模型调优" })).toBeVisible();

  await page.getByRole("button", { name: "创建调优任务" }).click();

  await expect(page).toHaveURL(/\/workbench\/customization\/finetuning\/create-tunwork/);
  await expect(page.getByRole("heading", { name: "创建调优任务" })).toBeVisible();
  await expect(page.getByRole("button", { name: "创建任务" })).toBeVisible();

  // 基本信息 - 任务名称长度统计
  const taskNameInput = page.getByPlaceholder("请输入任务名称");
  await expect(taskNameInput).toBeVisible();
  await taskNameInput.fill("测试任务");
  await expect(page.getByText("4 / 50")).toBeVisible();

  // 训练方式 - SFT 微调训练卡片点击后状态文案变化
  const sftCard = page.getByRole("button", { name: /SFT 微调训练/ });
  await expect(page.getByText("已选择 SFT 微调训练")).toBeVisible();
  await sftCard.click();
  await expect(page.getByText("点击选择")).toBeVisible();
  await sftCard.click();
  await expect(page.getByText("已选择 SFT 微调训练")).toBeVisible();
});
