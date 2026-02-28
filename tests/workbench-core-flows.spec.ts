import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  createE2ELoginCredentials,
  loginWithCredentialsToPath,
  prepareClientState,
  registerE2EUser,
  type E2ELoginCredentials,
} from "./helpers/real-chain";
import {
  createDatasetByLocalUpload,
  createNewDatasetVersionByLocalUpload,
  createUniqueName,
  deleteModelFromList,
  deleteDatasetFromList,
  deleteDatasetVersionFromDetails,
  findDatasetByName,
  findModelByName,
  getDatasetVersions,
  type DatasetItem,
  waitForModelAbsent,
  uploadModelByLocalDirectory,
  uploadModelByPublicLink,
  waitForDatasetAbsent,
} from "./helpers/workbench-chain";
import { cleanupE2EStorageArtifacts } from "./helpers/storage-cleanup";

const MODEL_PUBLIC_LINK = "https://www.modelscope.cn/Qwen/Qwen3-0.6B.git";
const MODEL_LOCAL_DIRECTORY = path.resolve(process.cwd(), "tests/public");

// 当前执行环境是 Linux，Windows 路径不可直接访问，这里复用仓库内已有文件做本地上传链路验证。
const DATASET_CREATE_DIRECTORY = path.resolve(process.cwd(), "tests/public");
const DATASET_NEW_VERSION_DIRECTORY = path.resolve(process.cwd(), "docs");

test.describe.serial("工作台核心链路回归（真实链路）", () => {
  let suiteCredentials: E2ELoginCredentials;
  const createdModelNames = new Set<string>();
  const createdDatasetNames = new Set<string>();
  let createdDataset: DatasetItem | null = null;
  let createdVersion: string | null = null;

  test.beforeAll(async ({ browser }) => {
    const preCleanup = await cleanupE2EStorageArtifacts();
    if (preCleanup.remainingKeys.length > 0) {
      throw new Error(`测试开始前检测到未清理对象: ${preCleanup.remainingKeys.join(", ")}`);
    }

    const context = await browser.newContext({ baseURL: process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:3100" });
    const page = await context.newPage();
    try {
      await prepareClientState(page);
      suiteCredentials = createE2ELoginCredentials();
      await registerE2EUser(page, suiteCredentials);
    } finally {
      await context.close();
    }
  });

  test.beforeEach(async ({ page }) => {
    await prepareClientState(page);
    page.on("dialog", async (dialog) => {
      await dialog.accept();
    });
  });

  test.afterAll(async ({ browser }) => {
    if (!suiteCredentials) {
      return;
    }

    const context = await browser.newContext({ baseURL: process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:3100" });
    const page = await context.newPage();

    try {
      await prepareClientState(page);
      page.on("dialog", async (dialog) => {
        await dialog.accept();
      });

      for (const modelName of createdModelNames) {
        try {
          await loginWithCredentialsToPath(page, "/workbench/customization/modelrepo", suiteCredentials);
          const model = await findModelByName(page, modelName);
          if (!model) {
            continue;
          }
          await deleteModelFromList(page, modelName);
          await waitForModelAbsent(page, modelName);
        } catch (error) {
          console.warn(`清理模型失败: ${modelName}`, error);
        }
      }

      for (const datasetName of createdDatasetNames) {
        try {
          await loginWithCredentialsToPath(page, "/workbench/datamanagement/dataset", suiteCredentials);
          const dataset = await findDatasetByName(page, datasetName);
          if (!dataset) {
            continue;
          }
          await deleteDatasetFromList(page, datasetName);
          await waitForDatasetAbsent(page, datasetName);
        } catch (error) {
          console.warn(`清理数据集失败: ${datasetName}`, error);
        }
      }

      const cleanupResult = await cleanupE2EStorageArtifacts();
      if (cleanupResult.remainingKeys.length > 0) {
        throw new Error(`测试结束后仍有对象未删除: ${cleanupResult.remainingKeys.join(", ")}`);
      }

    } finally {
      await context.close();
    }
  });

  test("模型上传：本地上传确认提交流程可用并写入模型仓库", async ({ page }) => {
    test.setTimeout(180_000);
    await loginWithCredentialsToPath(page, "/workbench/customization/modelrepo/upload", suiteCredentials);

    const modelName = createUniqueName("E2E-Model");
    const createdModel = await uploadModelByLocalDirectory(page, modelName, MODEL_LOCAL_DIRECTORY);
    createdModelNames.add(modelName);

    expect(createdModel.uploadType).toBe("local");
    expect(createdModel.giteaRepo).toBeUndefined();
  });

  test("模型详情：分支切换、文件下载、提交记录查看可用", async ({ page }) => {
    test.setTimeout(240_000);
    await loginWithCredentialsToPath(page, "/workbench/customization/modelrepo/upload", suiteCredentials);
    const modelName = createUniqueName("E2E-Model-Link");
    const createdModel = await uploadModelByPublicLink(page, modelName, MODEL_PUBLIC_LINK);
    createdModelNames.add(modelName);

    await loginWithCredentialsToPath(page, `/workbench/customization/modelrepo/${createdModel.id}`, suiteCredentials);
    await expect(page).toHaveURL(new RegExp(`/workbench/customization/modelrepo/${createdModel.id}$`));

    const branchButton = page.locator("button:has(svg.lucide-git-branch)").first();
    await expect(branchButton).toBeVisible({ timeout: 120_000 });

    await branchButton.click();
    const branchMenu = page.locator("div.absolute.top-full.left-0.mt-1").first();
    await expect(branchMenu).toBeVisible();
    const branchOption = branchMenu.locator("button").first();
    const selectedBranch = ((await branchOption.textContent()) || "").trim();
    await branchOption.click();
    await expect(branchButton).toContainText(selectedBranch);

    const commitsButton = page.getByRole("button", { name: /条提交/ }).first();
    await expect(commitsButton).toBeVisible();
    await commitsButton.click();
    await expect(page.getByRole("dialog").getByText("提交记录")).toBeVisible();

    const detailButton = page.getByRole("button", { name: "详情" }).first();
    const noCommitsText = page.getByText("暂无提交记录");

    await expect
      .poll(async () => (await detailButton.count()) + (await noCommitsText.count()), {
        timeout: 120_000,
      })
      .toBeGreaterThan(0);

    if (await detailButton.count()) {
      await expect(detailButton).toBeVisible({ timeout: 120_000 });
      const [popup] = await Promise.all([page.waitForEvent("popup"), detailButton.click()]);
      await expect(popup).toHaveURL(/\/commit\//);
      await popup.close();
    } else {
      await expect(page.getByText("暂无提交记录")).toBeVisible();
    }

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "提交记录" })).toHaveCount(0);

    await page.getByRole("button", { name: "模型文件" }).click();
    const downloadButton = page.getByRole("button", { name: "下载" }).first();
    await expect(downloadButton).toBeVisible({ timeout: 120_000 });

    const [downloadResponse] = await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().includes("/api/model-repo/download") && response.request().method() === "GET",
      ),
      downloadButton.click(),
    ]);
    expect(downloadResponse.ok()).toBeTruthy();
  });

  test("创建数据集：本地上传提交后写入数据集与 V1 版本", async ({ page }) => {
    test.setTimeout(180_000);
    await loginWithCredentialsToPath(page, "/workbench/datamanagement/dataset/create-dataset", suiteCredentials);

    const datasetName = createUniqueName("E2E-Dataset");
    const { dataset, initialVersion } = await createDatasetByLocalUpload(page, {
      datasetName,
      description: "用于 E2E 真实链路验证的数据集",
      uploadDirectory: DATASET_CREATE_DIRECTORY,
    });

    createdDataset = dataset;
    createdDatasetNames.add(dataset.name);
    expect(initialVersion.version).toBe("V1");
    expect(initialVersion.uploadType).toBe("local");
  });

  test("新建数据集版本：本地上传提交流程可用并更新最新版本", async ({ page }) => {
    test.setTimeout(180_000);
    if (!createdDataset) {
      throw new Error("前置数据集不存在，无法执行新建版本链路测试");
    }

    await loginWithCredentialsToPath(page, `/workbench/datamanagement/dataset/dataset-details/${createdDataset.id}`, suiteCredentials);
    const { version } = await createNewDatasetVersionByLocalUpload(page, {
      datasetId: createdDataset.id,
      description: "E2E 新建版本",
      uploadDirectory: DATASET_NEW_VERSION_DIRECTORY,
    });

    createdVersion = version;

    const datasetAfter = await findDatasetByName(page, createdDataset.name);
    expect(datasetAfter?.latestVersion).toBe(version);
  });

  test("数据集 destructive 回归：版本删除与数据集删除都能生效", async ({ page }) => {
    test.setTimeout(240_000);
    if (!createdDataset || !createdVersion) {
      throw new Error("前置数据集版本不存在，无法执行删除链路测试");
    }

    await loginWithCredentialsToPath(page, `/workbench/datamanagement/dataset/dataset-details/${createdDataset.id}`, suiteCredentials);
    await deleteDatasetVersionFromDetails(page, {
      datasetId: createdDataset.id,
      version: createdVersion,
    });

    const versionsAfterDeleteVersion = await getDatasetVersions(page);
    expect(
      versionsAfterDeleteVersion.some(
        (version) => version.datasetId === createdDataset?.id && version.version === createdVersion,
      ),
    ).toBe(false);

    const datasetAfterDeleteVersion = await findDatasetByName(page, createdDataset.name);
    let deleteDatasetName = createdDataset.name;
    let deleteDatasetId = createdDataset.id;

    if (datasetAfterDeleteVersion) {
      expect(datasetAfterDeleteVersion.latestVersion).toBe("V1");
    } else {
      const fallbackDeleteDatasetName = createUniqueName("E2E-Dataset-Delete");
      const fallbackDataset = await createDatasetByLocalUpload(page, {
        datasetName: fallbackDeleteDatasetName,
        description: "用于删除链路回归验证",
        uploadDirectory: DATASET_CREATE_DIRECTORY,
      });
      deleteDatasetName = fallbackDataset.dataset.name;
      deleteDatasetId = fallbackDataset.dataset.id;
      createdDatasetNames.add(deleteDatasetName);
    }

    await deleteDatasetFromList(page, deleteDatasetName);
    await waitForDatasetAbsent(page, deleteDatasetName);
    createdDatasetNames.delete(deleteDatasetName);

    const versionsAfterDeleteDataset = await getDatasetVersions(page);
    expect(versionsAfterDeleteDataset.some((version) => version.datasetId === deleteDatasetId)).toBe(false);
  });
});
