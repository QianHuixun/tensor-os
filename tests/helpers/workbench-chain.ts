import { expect, Page } from "@playwright/test";
import { assertApiOk } from "./real-chain";

export type ModelRepoItem = {
  id: string;
  name: string;
  uploadType: string;
  giteaRepo?: {
    owner: string;
    repo: string;
    htmlUrl: string;
    cloneUrl: string;
  };
};

export type DatasetItem = {
  id: string;
  name: string;
  latestVersion: string;
};

export type DatasetVersionItem = {
  datasetId: string;
  version: string;
  uploadType: "local" | "link";
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function listModels(page: Page): Promise<ModelRepoItem[]> {
  const response = await page.request.get("/api/model-repo");
  await assertApiOk(response, "获取模型仓库");
  return (await response.json()) as ModelRepoItem[];
}

async function listDatasets(page: Page): Promise<DatasetItem[]> {
  const response = await page.request.get("/api/datasets");
  await assertApiOk(response, "获取数据集");
  return (await response.json()) as DatasetItem[];
}

export async function getDatasetVersions(page: Page): Promise<DatasetVersionItem[]> {
  const response = await page.request.get("/api/dataset-versions");
  await assertApiOk(response, "获取数据集版本");
  return (await response.json()) as DatasetVersionItem[];
}

export async function findModelByName(page: Page, modelName: string): Promise<ModelRepoItem | undefined> {
  const models = await listModels(page);
  return models.find((model) => model.name === modelName);
}

export async function findDatasetByName(page: Page, datasetName: string): Promise<DatasetItem | undefined> {
  const datasets = await listDatasets(page);
  return datasets.find((dataset) => dataset.name === datasetName);
}

export async function waitForModelByName(
  page: Page,
  modelName: string,
  timeout: number = 180_000,
): Promise<ModelRepoItem> {
  let target: ModelRepoItem | undefined;

  await expect
    .poll(
      async () => {
        target = await findModelByName(page, modelName);
        return !!target;
      },
      { timeout },
    )
    .toBeTruthy();

  if (!target) {
    throw new Error(`未找到模型: ${modelName}`);
  }
  return target;
}

export async function waitForDatasetByName(
  page: Page,
  datasetName: string,
  timeout: number = 120_000,
): Promise<DatasetItem> {
  let target: DatasetItem | undefined;

  await expect
    .poll(
      async () => {
        target = await findDatasetByName(page, datasetName);
        return !!target;
      },
      { timeout },
    )
    .toBeTruthy();

  if (!target) {
    throw new Error(`未找到数据集: ${datasetName}`);
  }
  return target;
}

export async function waitForDatasetVersion(
  page: Page,
  datasetId: string,
  version: string,
  timeout: number = 120_000,
): Promise<DatasetVersionItem> {
  let target: DatasetVersionItem | undefined;

  await expect
    .poll(
      async () => {
        const versions = await getDatasetVersions(page);
        target = versions.find((item) => item.datasetId === datasetId && item.version === version);
        return !!target;
      },
      { timeout },
    )
    .toBeTruthy();

  if (!target) {
    throw new Error(`未找到数据集版本: ${datasetId}/${version}`);
  }
  return target;
}

export async function waitForDatasetAbsent(
  page: Page,
  datasetName: string,
  timeout: number = 120_000,
): Promise<void> {
  await expect
    .poll(
      async () => {
        const dataset = await findDatasetByName(page, datasetName);
        return dataset ? "present" : "absent";
      },
      { timeout },
    )
    .toBe("absent");
}

export async function waitForModelAbsent(
  page: Page,
  modelName: string,
  timeout: number = 120_000,
): Promise<void> {
  await expect
    .poll(
      async () => {
        const model = await findModelByName(page, modelName);
        return model ? "present" : "absent";
      },
      { timeout },
    )
    .toBe("absent");
}

export async function uploadModelByPublicLink(
  page: Page,
  modelName: string,
  publicLink: string,
): Promise<ModelRepoItem> {
  await page.goto("/workbench/customization/modelrepo/upload");
  await expect(page.getByRole("heading", { name: "模型上传" })).toBeVisible();

  await page.locator("#model-name").fill(modelName);
  await page.getByRole("button", { name: "公共链接匹配" }).click();
  await page.getByPlaceholder("请输入公共链接地址").fill(publicLink);
  await page.getByRole("button", { name: "确认" }).click();

  await expect(page).toHaveURL(/\/workbench\/customization\/modelrepo$/, { timeout: 180_000 });
  await expect(page.getByText(modelName).first()).toBeVisible({ timeout: 120_000 });

  return waitForModelByName(page, modelName);
}

export async function uploadModelByLocalDirectory(
  page: Page,
  modelName: string,
  uploadDirectory: string,
): Promise<ModelRepoItem> {
  await page.goto("/workbench/customization/modelrepo/upload");
  await expect(page.getByRole("heading", { name: "模型上传" })).toBeVisible();

  await page.locator("#model-name").fill(modelName);
  await page.getByRole("button", { name: "本地上传" }).click();
  await page.locator("input[type='file']").first().setInputFiles(uploadDirectory);
  await expect(page.getByText("已选择文件夹")).toBeVisible();

  await page.getByRole("button", { name: "确认" }).click();

  await expect(page).toHaveURL(/\/workbench\/customization\/modelrepo$/, { timeout: 120_000 });
  await expect(page.getByText(modelName).first()).toBeVisible({ timeout: 120_000 });

  return waitForModelByName(page, modelName);
}

export async function deleteModelFromList(page: Page, modelName: string): Promise<void> {
  await page.goto("/workbench/customization/modelrepo");

  const modelNameHeading = page.getByRole("heading", { name: modelName, exact: true }).first();
  await expect(modelNameHeading).toBeVisible({ timeout: 120_000 });

  const modelCard = modelNameHeading.locator("xpath=ancestor::div[contains(@class,'cursor-')][1]");
  await modelCard.getByRole("button", { name: "删除" }).click();

  await expect(modelNameHeading).toHaveCount(0, { timeout: 120_000 });
}

export async function createDatasetByLocalUpload(
  page: Page,
  options: {
    datasetName: string;
    description?: string;
    uploadDirectory: string;
  },
): Promise<{ dataset: DatasetItem; initialVersion: DatasetVersionItem }> {
  await page.goto("/workbench/datamanagement/dataset/create-dataset");
  await expect(page.getByRole("heading", { name: "创建数据集" })).toBeVisible();

  await page.locator("#datasetName").fill(options.datasetName);
  if (options.description) {
    await page.locator("#description").fill(options.description);
  }

  await page.getByRole("button", { name: "本地上传" }).first().click();
  await page.locator("input[type='file']").first().setInputFiles(options.uploadDirectory);
  await expect(page.getByText("已选择文件夹")).toBeVisible();

  await page.getByRole("button", { name: "创建数据集" }).click();
  await expect(page).toHaveURL(/\/workbench\/datamanagement\/dataset$/, { timeout: 120_000 });
  await expect(page.getByText(options.datasetName).first()).toBeVisible({ timeout: 120_000 });

  const dataset = await waitForDatasetByName(page, options.datasetName);
  const initialVersion = await waitForDatasetVersion(page, dataset.id, "V1");

  return { dataset, initialVersion };
}

export async function createNewDatasetVersionByLocalUpload(
  page: Page,
  options: {
    datasetId: string;
    description?: string;
    uploadDirectory: string;
  },
): Promise<{ version: string }> {
  await page.goto(`/workbench/datamanagement/dataset/dataset-details/${options.datasetId}`);
  await expect(page).toHaveURL(new RegExp(`/workbench/datamanagement/dataset/dataset-details/${escapeRegExp(options.datasetId)}`));
  await page.getByRole("button", { name: "新建版本" }).first().click();
  await expect(page).toHaveURL(
    new RegExp(`/workbench/datamanagement/dataset/create-new-version\\?datasetId=${escapeRegExp(options.datasetId)}`),
  );
  await expect(page.getByRole("heading", { name: "新建版本" })).toBeVisible();

  const versionInput = page.locator("#version");
  await expect(versionInput).toBeVisible();
  const nextVersion = (await versionInput.inputValue()).trim();

  if (options.description) {
    await page.locator("#description").fill(options.description);
  }

  await page.getByRole("button", { name: "上传数据集" }).click();
  await page.locator("input[type='file']").first().setInputFiles(options.uploadDirectory);
  await page.getByRole("button", { name: "新建" }).click();

  await expect(page).toHaveURL(new RegExp(`/workbench/datamanagement/dataset/dataset-details/${escapeRegExp(options.datasetId)}`), {
    timeout: 120_000,
  });
  await expect(page.getByText(nextVersion).first()).toBeVisible({ timeout: 120_000 });

  return { version: nextVersion };
}

export async function deleteDatasetVersionFromDetails(
  page: Page,
  options: {
    datasetId: string;
    version: string;
  },
): Promise<void> {
  await page.goto(`/workbench/datamanagement/dataset/dataset-details/${options.datasetId}`);
  const versionLabel = page.locator("span.font-medium.text-foreground", { hasText: options.version }).first();
  await expect(versionLabel).toBeVisible({ timeout: 120_000 });

  const versionCard = versionLabel.locator("xpath=ancestor::div[contains(@class,'rounded-lg')][1]");
  await versionCard.locator("button").first().click();
  await page.getByRole("menuitem", { name: "删除版本" }).click();
  await page.getByRole("button", { name: "确定删除" }).click();

  await expect(versionLabel).toHaveCount(0, { timeout: 120_000 });
}

export async function deleteDatasetFromList(page: Page, datasetName: string): Promise<void> {
  await page.goto("/workbench/datamanagement/dataset");
  await page.getByPlaceholder("请输入").first().fill(datasetName);

  const row = page.locator("tr", { has: page.getByText(datasetName) }).first();
  await expect(row).toBeVisible({ timeout: 120_000 });

  await row.locator("button").last().click();
  await page.getByRole("menuitem", { name: "删除" }).click();

  await expect(row).toHaveCount(0, { timeout: 120_000 });
}

export function createUniqueName(prefix: string): string {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${suffix}`;
}
