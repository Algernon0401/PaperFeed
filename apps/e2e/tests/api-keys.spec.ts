// apps/e2e/tests/api-keys.spec.ts
import { test, expect, Page } from '@playwright/test';

const OPENAI_URL = 'https://api.openai.com/v1';

function uniqueSuffix() {
    return Date.now().toString().slice(-6);
}

/** 登录 test@makerkit.dev */
async function loginAsTestUser(page: Page) {
    await page.goto('/auth/sign-in', {
        waitUntil: 'domcontentloaded',
        timeout: 60_000,
    });

    await page.getByLabel(/email/i).fill('test@makerkit.dev');
    await page.getByLabel(/password/i).fill('testingpassword');
    await page.getByRole('button', { name: /sign in with email/i }).click();

    await page.waitForURL('**/home**', { timeout: 30_000 }).catch(() => { });
}

/** 从 Personal 切到任意一个 Team */
async function switchToAnyTeam(page: Page) {
    await page.getByText(/personal account/i).first().click();

    const yourTeamsHeader = page.getByText(/your teams/i);
    await expect(yourTeamsHeader).toBeVisible();

    const teamsContainer = yourTeamsHeader.locator('..');
    const firstTeamItem = teamsContainer
        .locator('button, [role="menuitem"], [role="option"]')
        .first();

    await firstTeamItem.click();
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => { });
    await page.waitForTimeout(500);
}

/** 在当前账号下创建一条 API key，返回 displayName / priority */
async function createApiKeyForCurrentAccount(page: Page, priority: number) {
    const suffix = uniqueSuffix();
    const displayName = `E2E Key ${suffix}`;
    const apiKey = `sk-test-${suffix}`;

    // 进入 API Keys 页面
    await page.getByRole('link', { name: /api keys/i }).click();

    // 打开创建弹窗
    await page.getByRole('button', { name: /\+?\s*create key/i }).first().click();

    const dialog = page.getByRole('dialog', { name: /create api key/i });
    await expect(dialog).toBeVisible();

    // 填表单（都限定在 dialog 里，防止页面上有同名控件）
    await dialog.getByLabel(/name/i).fill(displayName);
    await dialog.getByRole('textbox', { name: /api key/i }).fill(apiKey);

    const priorityInputCreate = dialog.getByLabel(/priority/i);
    await priorityInputCreate.clear();
    await priorityInputCreate.fill(String(priority));

    await dialog.getByLabel(/custom api url/i).fill(OPENAI_URL);
    await dialog.getByLabel(/allowed models/i).fill('gpt-4.1-mini, gpt-4o-mini');

    // 点击 Create key
    await dialog.getByRole('button', { name: /create key/i }).click();

    //等待成功提示（弹窗内部的绿色条）
    await expect(
        dialog.getByText(/api key created successfully/i)
    ).toBeVisible({ timeout: 10_000 });

    // 主动关闭弹窗
    await dialog
        .getByRole('button', { name: /close/i })
        .first()   // 或 .nth(0)
        .click();

    await expect(dialog).toBeHidden({ timeout: 10_000 });

    await expect(dialog).toBeHidden({ timeout: 10_000 });

    return { displayName, priority };
}



/* ========= 1. personal 创建 ========= */

test('personal account: can create API key', async ({ page }) => {
    await loginAsTestUser(page);

    const { displayName, priority } = await createApiKeyForCurrentAccount(page, 3);

    const row = page.getByRole('row', { name: new RegExp(displayName) });

    await expect(row).toBeVisible();
    await expect(row).toContainText(String(priority));
});

/* ========= 2. team 创建 ========= */

test('team account: can create API key', async ({ page }) => {
    await loginAsTestUser(page);
    await switchToAnyTeam(page);

    const { displayName, priority } = await createApiKeyForCurrentAccount(page, 5);

    const row = page.getByRole('row', { name: new RegExp(displayName) });

    await expect(row).toBeVisible();
    await expect(row).toContainText(String(priority));
});

/* ========= 3. team 编辑 ========= */

test('team account: can edit existing API key', async ({ page }) => {
    await loginAsTestUser(page);
    await switchToAnyTeam(page);

    const { displayName } = await createApiKeyForCurrentAccount(page, 5);

    const row = page.getByRole('row', { name: new RegExp(displayName) });
    await expect(row).toBeVisible();

    await row.getByRole('button').last().click();
    await page.getByRole('menuitem', { name: /^edit$/i }).click();

    const dialog = page.getByRole('dialog', { name: /edit api key/i });
    await expect(dialog).toBeVisible();

    const newDisplayName = `${displayName}-edited`;
    const newPriority = 9;
    const newModels = 'gpt-4.1-mini, gpt-4o-mini, gpt-4.1-nano';

    // 所有 textboxes：0 = Display Name, 1 = Custom URL, 2 = Allowed Models
    const textInputs = dialog.getByRole('textbox');

    // 1）Display Name
    await textInputs.nth(0).fill(newDisplayName);

    // 2）Priority：用文字“Priority”找到那一块，再找里面的 input
    const priorityInput = dialog
        .getByText(/priority/i)
        .locator('..')        // Priority 这一行的容器
        .locator('input');    // 容器里的 <input>

    await priorityInput.fill(String(newPriority));

    // 3）Allowed Models
    const modelsInput = textInputs.nth(2);
    await modelsInput.fill(newModels);

    // 保存
    await dialog.getByRole('button', { name: /save/i }).click();
    await expect(dialog).toBeHidden({ timeout: 10_000 });

    const updatedRow = page.getByRole('row', { name: new RegExp(newDisplayName) });
    await expect(updatedRow).toBeVisible();
    await expect(updatedRow).toContainText(String(newPriority));
});

/* ========= 4. team 删除 ========= */

test('team account: can delete API key', async ({ page }) => {
    await loginAsTestUser(page);
    await switchToAnyTeam(page);

    const { displayName } = await createApiKeyForCurrentAccount(page, 4);

    const row = page.getByRole('row', { name: new RegExp(displayName) });
    await expect(row).toBeVisible();

    // 打开操作菜单
    await row.getByRole('button').last().click();

    // 点击菜单中的 Remove / Delete
    await page.getByRole('menuitem', { name: /remove|delete/i }).click();

    await page.waitForTimeout(300);

    // 大多数项目里确认框是 AlertDialog（role="alertdialog"）
    const confirmDialog = page
        .getByRole('alertdialog')
        .filter({ hasText: /remove api key|delete api key|are you sure/i })
        .first();

    if (await confirmDialog.count()) {
        await confirmDialog
            .getByRole('button', { name: /remove|delete|confirm/i })
            .click();

        await expect(confirmDialog).toBeHidden({ timeout: 10_000 }).catch(() => { });
    }

    // 断言：这一行已经不存在
    await expect(
        page.getByRole('row', { name: new RegExp(displayName) }),
    ).toHaveCount(0);
});