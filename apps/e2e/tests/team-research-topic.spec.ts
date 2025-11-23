import { test, expect, Page } from '@playwright/test';

// 每个用例最多 60 秒，避免 arxiv 请求太慢
test.setTimeout(60_000);

async function loginAsTestUser(page: Page) {
  await page.goto('/auth/sign-in', { waitUntil: 'domcontentloaded' });

  await page.getByLabel(/email address/i).fill('test@makerkit.dev');
  await page.getByLabel(/password/i).fill('testingpassword');

  await page.getByRole('button', { name: /sign in with email/i }).click();

  // 登录后会跳到 /home
  await page.waitForURL('**/home**', { timeout: 20_000 });
}

// 切到任意一个 team（这里我们点开下拉，选 Makerkit）
async function switchToMakerkitTeam(page: Page) {
  // 打开左上角的账户切换，下拉里有 Personal Account / Makerkit
  await page.getByText(/personal account|makerkit/i).first().click();

  await page.getByText(/^makerkit$/i).click();

  // 点左侧导航的 Dashboard（会带上 /home/makerkit）
  await page.getByRole('link', { name: /^dashboard$/i }).click();

  await expect(page.getByText(/team research topic/i)).toBeVisible({
    timeout: 20_000,
  });
}

// 帮助函数：打开“Set Topic”或“Edit Topic”表单
async function openSetTopicForm(page: Page) {
  const setBtn = page.getByRole('button', { name: /set topic/i });
  const editBtn = page.getByRole('button', { name: /edit topic/i });

  if (await setBtn.isVisible().catch(() => false)) {
    await setBtn.click();
  } else {
    await editBtn.click();
  }

  // 出现顶部蓝色的 "Set Team Research Topic" 区块
  await expect(page.getByText(/set team research topic/i)).toBeVisible();
}

test.describe('Team research topic - Makerkit team dashboard', () => {
  test('can set a topic and fetch papers', async ({ page }) => {
    const topicName = 'llm-e2e';

    // 1. 登录 + 切到 Makerkit team 的 Dashboard
    await loginAsTestUser(page);
    await switchToMakerkitTeam(page);

    // 2. 打开设置 topic 的表单（Set Topic 或 Edit Topic）
    await openSetTopicForm(page);

    // 3. 输入 topic 名称并保存
    const topicInput = page.getByPlaceholder(/enter team research topic/i);
    await topicInput.fill(topicName);

    await page.getByRole('button', { name: /^save$/i }).click();

    // 4. 保存后，顶部应显示当前 topic
    await expect(
      page.getByText(new RegExp(`current topic:\\s*${topicName}`, 'i')),
    ).toBeVisible({ timeout: 20_000 });

    // 并且出现 "Ready to search papers about: xxx"
    await expect(
      page.getByText(
        new RegExp(`ready to search papers about:\\s*${topicName}`, 'i'),
      ),
    ).toBeVisible();

    // 5. 点击 Search Papers
    await page.getByRole('button', { name: /search papers/i }).click();

    // 6. 等待 Saved Papers 区域出现
    await expect(page.getByText(/saved papers/i)).toBeVisible({
      timeout: 60_000,
    });

    // 7. 至少有一条 paper（比如有 PDF 按钮）
    const pdfButton = page.getByRole('link', { name: /^pdf$/i }).first();
    await expect(pdfButton).toBeVisible();

  });
});

