import path from "node:path";
import { expect, Page, test } from "@playwright/test";
import { loginToPath, prepareClientState, resetAvatar } from "./helpers/real-chain";

const TEST_AVATAR_IMAGE_PATH = path.resolve(process.cwd(), "tests/public/巡巡.jpg");

async function loginAndOpenWorkbench(page: Page) {
  await loginToPath(page, "/workbench/customization/modelrepo/upload");
}

test("头像设置真实链路可用（上传后右上角显示头像）", async ({ page }) => {
  await prepareClientState(page);
  await loginAndOpenWorkbench(page);
  await resetAvatar(page);

  const userMenuTrigger = page.getByRole("button", { name: "用户菜单" });
  await expect(userMenuTrigger).toBeVisible();

  await userMenuTrigger.click();
  await page.getByRole("menuitem", { name: "设置头像" }).click();
  await expect(page.getByRole("dialog", { name: "设置头像" })).toBeVisible();

  await page.locator("#avatar-file-input").setInputFiles(TEST_AVATAR_IMAGE_PATH);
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

  await userMenuTrigger.click();
  await page.getByRole("menuitem", { name: "设置头像" }).click();
  await page.getByRole("button", { name: "恢复默认头像" }).click();
  await expect(page.getByTestId("user-avatar-fallback")).toBeVisible();
  await resetAvatar(page);
});
