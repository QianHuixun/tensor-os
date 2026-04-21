import path from "node:path";
import { expect, Page, test } from "@playwright/test";
import { assertApiOk, loginToPath, prepareClientState, resetAvatar } from "./helpers/real-chain";

const AVATAR_IMAGE_A_PATH = path.resolve(process.cwd(), "tests/public/巡巡.jpg");
const AVATAR_IMAGE_B_PATH = path.resolve(process.cwd(), "tests/public/xunxun.png");
const AVATAR_KEY_PARAM = "key";

async function loginAndOpenWorkbench(page: Page) {
  await loginToPath(page, "/workbench/customization/modelrepo/upload");
}

async function openAvatarDialog(page: Page) {
  const userMenuTrigger = page.getByRole("button", { name: "用户菜单" });
  await expect(userMenuTrigger).toBeVisible();
  await userMenuTrigger.click();
  await page.getByRole("menuitem", { name: "设置头像" }).click();
  await expect(page.getByRole("dialog", { name: "设置头像" })).toBeVisible();
}

function parseAvatarKeyFromUrl(url: string): string {
  const absoluteUrl = url.startsWith("http") ? url : `http://127.0.0.1:3100${url}`;
  const key = new URL(absoluteUrl).searchParams.get(AVATAR_KEY_PARAM);
  if (!key) {
    throw new Error(`头像地址缺少 ${AVATAR_KEY_PARAM} 参数: ${url}`);
  }
  return key;
}

async function uploadAvatarAndGetKey(page: Page, filePath: string): Promise<string> {
  await openAvatarDialog(page);
  await page.locator("#avatar-file-input").setInputFiles(filePath);
  await page.getByRole("button", { name: "上传头像" }).click();
  await expect(page.getByRole("dialog", { name: "设置头像" })).toHaveCount(0);

  const avatarImage = page.getByTestId("user-avatar-image");
  await expect(avatarImage).toHaveAttribute("src", /\/api\/user\/avatar\/file\?key=/);
  await expect
    .poll(async () => {
      return avatarImage.evaluate((node) => {
        const imageElement = node as HTMLImageElement;
        return imageElement.complete && imageElement.naturalWidth > 0;
      });
    })
    .toBeTruthy();

  const src = await avatarImage.getAttribute("src");
  if (!src) {
    throw new Error("头像图片 src 为空");
  }
  return parseAvatarKeyFromUrl(src);
}

test("头像设置真实链路可用（上传后右上角显示头像）", async ({ page }) => {
  await prepareClientState(page);
  await loginAndOpenWorkbench(page);
  await resetAvatar(page);

  await uploadAvatarAndGetKey(page, AVATAR_IMAGE_A_PATH);

  await openAvatarDialog(page);
  await page.getByRole("button", { name: "恢复默认头像" }).click();
  await expect(page.getByTestId("user-avatar-fallback")).toBeVisible();
  await resetAvatar(page);
});

test("头像替换会覆盖数据库记录并删除旧对象", async ({ page }) => {
  await prepareClientState(page);
  await loginAndOpenWorkbench(page);
  await resetAvatar(page);

  const oldAvatarKey = await uploadAvatarAndGetKey(page, AVATAR_IMAGE_A_PATH);
  const newAvatarKey = await uploadAvatarAndGetKey(page, AVATAR_IMAGE_B_PATH);

  expect(newAvatarKey).not.toBe(oldAvatarKey);

  const avatarResponse = await page.request.get("/api/user/avatar");
  await assertApiOk(avatarResponse, "获取当前头像");
  const avatarPayload = (await avatarResponse.json()) as { image: string | null };
  expect(avatarPayload.image).toContain(encodeURIComponent(newAvatarKey));

  const newAvatarFileResponse = await page.request.get(`/api/user/avatar/file?key=${encodeURIComponent(newAvatarKey)}`);
  expect(newAvatarFileResponse.status()).toBe(200);

  await expect
    .poll(async () => {
      const oldAvatarFileResponse = await page.request.get(`/api/user/avatar/file?key=${encodeURIComponent(oldAvatarKey)}`);
      return oldAvatarFileResponse.status();
    })
    .toBe(404);

  await resetAvatar(page);
});
