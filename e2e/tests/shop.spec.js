const { test, expect } = require('@playwright/test');

async function register(page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Create a new account' }).click();
  await page.getByLabel('Name').fill('E2E Shopper');
  await page.getByLabel('Email').fill(`e2e-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
}

test('a new shopper can order a product up to payment', async ({ page }) => {
  await register(page);

  await page.goto('/shop?category=accessory');
  await page.locator('a.card').first().click();
  await page.locator('.sizes button:not([disabled])').first().click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.getByRole('link', { name: 'View cart' }).click();

  await page.getByRole('link', { name: 'Proceed to checkout' }).click();
  await page.getByLabel('Street address').fill('1 Test Road');
  await page.getByLabel('City').fill('Bengaluru');
  await page.getByLabel('State').fill('Karnataka');
  await page.getByLabel('Pincode').fill('560001');
  await page.getByRole('button', { name: 'Save address' }).click();
  await page.getByRole('button', { name: 'Deliver here' }).click();

  await expect(page).toHaveURL(/\/orders\/\d+$/);
  await expect(page.getByText('Waiting for payment')).toBeVisible();
  // Razorpay's own window is not automated; pay by hand to test that part
  await expect(page.getByRole('button', { name: /^Pay/ })).toBeVisible();
});

test('a shopper cannot use the admin page', async ({ page }) => {
  await register(page);
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0);
  await page.goto('/admin');
  await expect(page.getByText('Admins only')).toBeVisible();
});

test('a wrong password is refused', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Wrong email or password.');
});

test('the shop assistant finds products', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open shop assistant' }).click();
  await expect(page.getByText(/^Hi! I can find products/)).toBeVisible();
  await page.getByLabel('Message').fill('kitsune jerseys under 2000');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText(/found: Kitsune jerseys/)).toBeVisible();
});
