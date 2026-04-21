import { expect, test } from "@playwright/test";
import {
  assertApiOk,
  createE2ELoginCredentials,
  loginWithCredentialsToPath,
  loginToPath,
  prepareClientState,
  registerE2EUser,
} from "./helpers/real-chain";

type ModelRepoItem = {
  id: string;
  name: string;
};

type DatasetItem = {
  id: string;
  name: string;
};

const LOGIN_EMAIL_LABEL = /^(Email|邮箱)$/i;
const LOGIN_PASSWORD_LABEL = /^(Password|密码)$/i;
const LOGIN_SUBMIT_BUTTON = /^(Login|登录)$/i;
const E2E_BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:3100";

test.beforeEach(async ({ page }) => {
  await prepareClientState(page);

  page.on("dialog", async (dialog) => {
    await dialog.accept();
  });
});

test("登录流程可用", async ({ browser, page }) => {
  const credentials = createE2ELoginCredentials();
  await registerE2EUser(page, credentials);
  await page.context().clearCookies();

  await page.goto("/login?redirect=%2Fworkbench%2Fmyfavorites");

  await page.getByLabel(LOGIN_EMAIL_LABEL).fill(credentials.email);
  await page.getByLabel(LOGIN_PASSWORD_LABEL).fill("wrong-pass");
  await page.getByRole("button", { name: LOGIN_SUBMIT_BUTTON }).click();

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByLabel(LOGIN_EMAIL_LABEL)).toBeVisible();
  const unauthorizedBeforeLogin = await page.request.get("/api/favorites");
  expect(unauthorizedBeforeLogin.status()).toBe(401);

  await loginWithCredentialsToPath(page, "/workbench/myfavorites", credentials);
  await expect(page.getByRole("heading", { name: "我的收藏" })).toBeVisible();
  const authedFavorites = await page.request.get("/api/favorites");
  await assertApiOk(authedFavorites, "登录后读取收藏");

  await page.context().clearCookies();
  const unauthorizedAfterClear = await page.request.get("/api/favorites");
  expect(unauthorizedAfterClear.status()).toBe(401);

  const guestContext = await browser.newContext({ baseURL: E2E_BASE_URL });
  const guestPage = await guestContext.newPage();
  try {
    await prepareClientState(guestPage);
    await guestPage.goto("/workbench/myfavorites");
    const guestFavorites = await guestPage.request.get("/api/favorites");
    expect(guestFavorites.status()).toBe(401);
  } finally {
    await guestContext.close();
  }
});

test("模型仓库模块核心流程可用", async ({ page }) => {
  await loginToPath(page, "/workbench/customization/modelrepo");

  await expect(page.getByRole("heading", { name: "模型仓库" })).toBeVisible();
  await expect(page.getByRole("button", { name: "模型上传" })).toBeVisible();

  const modelResponse = await page.request.get("/api/model-repo");
  expect(modelResponse.ok()).toBeTruthy();
  const modelItems = (await modelResponse.json()) as ModelRepoItem[];

  if (modelItems.length === 0) {
    await expect(page.getByText("暂无模型数据")).toBeVisible();
  } else {
    await expect(page.getByText(modelItems[0].name).first()).toBeVisible();
    await page.goto(`/workbench/customization/modelrepo/${modelItems[0].id}`);
    await expect(page.getByText(modelItems[0].name).first()).toBeVisible();
  }

  await page.goto("/workbench/customization/modelrepo/upload");
  await expect(page.getByRole("heading", { name: "模型上传" })).toBeVisible();
  await expect(page.getByText("模型名称")).toBeVisible();
  await expect(page.getByRole("button", { name: "确认" })).toBeVisible();
});

test("数据集模块基础功能可用", async ({ page }) => {
  await loginToPath(page, "/workbench/datamanagement/dataset");

  await expect(page.getByRole("heading", { name: "数据集" })).toBeVisible();
  await expect(page.getByRole("button", { name: "创建数据集" })).toBeVisible();

  const datasetResponse = await page.request.get("/api/datasets");
  expect(datasetResponse.ok()).toBeTruthy();
  const datasetItems = (await datasetResponse.json()) as DatasetItem[];

  if (datasetItems.length === 0) {
    await expect(page.getByText("暂无数据")).toBeVisible();
    return;
  }

  const targetDataset = datasetItems[0];
  await expect(page.getByRole("cell", { name: targetDataset.name }).first()).toBeVisible();

  await page.getByPlaceholder("请输入").first().fill(targetDataset.name.slice(0, 3));
  await expect(page.getByRole("cell", { name: targetDataset.name }).first()).toBeVisible();

  await page
    .locator(`a[href="/workbench/datamanagement/dataset/dataset-details/${targetDataset.id}"]`)
    .first()
    .click();
  await expect(page).toHaveURL(new RegExp(`/workbench/datamanagement/dataset/dataset-details/${targetDataset.id}`));
  await expect(page.getByRole("heading", { name: targetDataset.name })).toBeVisible();

  await page.getByRole("button", { name: "新建版本" }).first().click();
  await expect(page).toHaveURL(new RegExp(`/workbench/datamanagement/dataset/create-new-version\\?datasetId=${targetDataset.id}`));
  await expect(page.locator("#version")).toHaveValue(/V\d+/);
});

test("模型调优模块 — 创建调优任务按钮可跳转到创建页", async ({ page }) => {
  await loginToPath(page, "/workbench/customization/finetuning");

  await expect(page.getByRole("heading", { name: "模型调优" })).toBeVisible();

  await page.getByRole("button", { name: "创建调优任务" }).click();

  await expect(page).toHaveURL(/\/workbench\/customization\/finetuning\/create-tunwork/);
  await expect(page.getByRole("heading", { name: "创建调优任务" })).toBeVisible();
  await expect(page.getByRole("button", { name: "开始训练" })).toBeVisible();

  const taskNameInput = page.getByPlaceholder("请输入任务名称");
  await expect(taskNameInput).toBeVisible();
  await taskNameInput.fill("测试任务");
  await expect(page.getByText("4 / 50")).toBeVisible();

  const sftCard = page.getByRole("button", { name: /SFT 微调训练/ });
  await expect(page.getByText("已选择 SFT 微调训练")).toBeVisible();
  await sftCard.click();
  await expect(page.getByText("点击选择")).toBeVisible();
  await sftCard.click();
  await expect(page.getByText("已选择 SFT 微调训练")).toBeVisible();
});
