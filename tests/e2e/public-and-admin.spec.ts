import { test, expect } from '@playwright/test'

function futureDate() {
  const date = new Date()
  date.setDate(date.getDate() + 2)
  while (date.getDay() === 0) date.setDate(date.getDate() + 1)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const FB_URL = 'https://www.facebook.com/profile.php?id=61583007269622'

test('public site supports interactive browsing, live branch maps, and Facebook inquiry flow', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dental care, thoughtfully done.' })).toBeVisible()

  // Symptom matcher updates recommendations interactively
  await page.getByRole('tab', { name: 'I have tooth pain' }).click()
  await expect(page.getByRole('heading', { name: 'Root Canal Therapy' }).first()).toBeVisible()

  // Branch map explorer switches between Valley 1 and BF Homes
  await page.getByRole('tab', { name: 'BF Homes / Irineville' }).click()
  await expect(page.getByRole('heading', { name: 'BF Homes / Irineville Branch' })).toBeVisible()
  await expect(page.locator('iframe[title*="BF Homes"]')).toBeVisible()

  // Facebook inquiry page builder routes directly to official FB page
  await page.goto('/book?branch=valley-1&service=oral-prophylaxis')
  await expect(page.getByRole('heading', { name: 'Prepare your Facebook message' })).toBeVisible()
  await expect(page.locator('.inquiry-message-box')).toContainText('Valley 1 Branch')
  await expect(page.locator('.inquiry-message-box')).toContainText('Oral Prophylaxis')
  const fbLink = page.getByRole('link', { name: /Open Facebook Page/ }).first()
  await expect(fbLink).toHaveAttribute('href', FB_URL)
})

test('public navigation and Care Finder work on desktop and mobile', async ({ page }) => {
  await page.goto('/')
  const width = page.viewportSize()?.width || 1280
  if (width < 600) {
    await expect(page.getByRole('link', { name: /Prepare FB message/ }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /Find a branch/ })).toBeVisible()
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.getByRole('link', { name: 'Our Clinic' }).last()).toBeVisible()
    await page.goto('/book')
    await expect(page.locator('.mobile-action-bar-hidden')).toBeHidden()
  } else {
    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible()
    await page.getByRole('button', { name: 'Search clinic website' }).click()
    await page.getByRole('searchbox', { name: 'Search clinic website' }).fill('Root Canal')
    await expect(page.getByRole('dialog').getByText('Root Canal Therapy')).toBeVisible()
    await page.keyboard.press('Escape')
  }
})

test('admin logs Facebook visit, handles reschedule proposed actions, updates BF inventory, and exports formula-safe report', async ({ page, browserName, request }) => {
  test.skip(browserName !== 'chromium', 'Full admin workflow runs once in Chromium.')
  await request.post('http://localhost:3001/api/test/reset', { headers: { 'x-mab-test-reset': 'local-only' } })

  // Unauthenticated API returns 401
  const unauthRes = await request.get('http://localhost:3001/api/appointments')
  expect(unauthRes.status()).toBe(401)

  // Admin robots.txt blocks crawlers
  const robots = await request.get('http://localhost:3001/robots.txt')
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toContain('Disallow: /')

  await page.goto('http://localhost:3001/login')
  await page.getByLabel('Email').fill('local-staff@example.com')
  const password = page.getByLabel('Password')
  await password.fill('local-only')
  await page.getByRole('button', { name: 'Show' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Hide' }).click()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/dashboard/)

  // Sidebar accurately shows local file store mode
  await expect(page.getByText('Local file store')).toBeVisible()

  // Log a pending appointment confirmed via Facebook
  await page.getByRole('button', { name: 'Log appointment' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Patient name').fill('=Formula Test Patient')
  await dialog.getByLabel('Mobile number').fill('09171234567')
  await dialog.getByLabel('Initial status').selectOption('PENDING_REVIEW')
  await dialog.getByLabel('Date').fill(futureDate())
  await dialog.getByRole('button', { name: 'Save appointment' }).click()
  await expect(page.getByText('Appointment logged.')).toBeVisible()

  // Dashboard See all link pre-filters /appointments?status=PENDING_REVIEW
  await page.getByRole('link', { name: /See all/ }).click()
  await expect(page).toHaveURL(/status=PENDING_REVIEW/)
  await expect(page.getByLabel('Filter by status')).toHaveValue('PENDING_REVIEW')

  // Open detail and exercise RESCHEDULE_PROPOSED actions
  await page.locator('table tbody tr a.table-primary').first().click()
  await expect(page).toHaveURL(/\/appointments\//)
  await page.getByRole('button', { name: 'Suggest new time' }).click()
  const schedDialog = page.getByRole('dialog')
  await schedDialog.locator('input[type="datetime-local"]').fill(`${futureDate()}T14:00`)
  await schedDialog.getByRole('button', { name: 'Save schedule' }).click()
  await expect(page.getByRole('button', { name: 'Confirm proposed time' })).toBeVisible()
  await page.getByRole('button', { name: 'Confirm proposed time' }).click()
  await expect(page.getByRole('button', { name: 'Check in' })).toBeVisible()

  // BF Homes inventory movement works directly
  await page.goto('http://localhost:3001/inventory')
  await page.getByRole('button', { name: 'Add item' }).click()
  await page.getByLabel('Item name').fill('Surgical Gloves')
  await page.getByLabel('SKU (optional)').fill('GLV-01')
  await page.getByRole('button', { name: 'Create item' }).click()
  await page.getByRole('button', { name: 'Stock in Surgical Gloves at BF Homes / Irineville' }).click()
  const invDialog = page.getByRole('dialog')
  await invDialog.getByLabel('Quantity').fill('15')
  await invDialog.getByRole('button', { name: 'Save movement' }).click()
  await expect(page.getByText('15')).toBeVisible()

  // Live Admin service edit reflects immediately on public website
  await page.goto('http://localhost:3001/services')
  await page.getByRole('button', { name: 'Edit' }).first().click()
  await page.getByLabel('Short description').fill('Updated live from clinic admin workspace.')
  await page.getByRole('button', { name: 'Save service' }).click()
  await expect(page.getByText('Service details updated.')).toBeVisible()
  await page.goto('http://localhost:3000/services')
  await expect(page.getByText('Updated live from clinic admin workspace.')).toBeVisible()

  // Formula-injection neutralization on Excel export
  const exportRes = await page.request.get('http://localhost:3001/api/reports/export?range=ALL&branchId=ALL&status=ALL')
  expect(exportRes.status()).toBe(200)
  const xlsText = await exportRes.text()
  expect(xlsText).toContain("&#39;=Formula Test Patient")

  // API input validation guards reject NaN inventory and javascript: URLs
  const badInvRes = await page.request.post('http://localhost:3001/api/inventory', {
    data: { itemId: 'bad', branchId: 'bad', type: 'IN', quantity: 'abc', reason: 'test' },
  })
  expect(badInvRes.status()).toBe(400)

  const badBranchRes = await page.request.patch('http://localhost:3001/api/branches/11111111-1111-4111-8111-111111111111', {
    data: { mapsUrl: 'javascript:alert(1)' },
  })
  expect(badBranchRes.status()).toBe(400)
})

test('admin mobile navigation keeps core work one tap away', async ({ page }) => {
  test.skip((page.viewportSize()?.width || 1280) >= 600, 'Verified on iPhone 13 viewport.')
  await page.goto('http://localhost:3001/login')
  await page.waitForLoadState('networkidle')
  const email = page.locator('input[type="email"]')
  const password = page.locator('input[type="password"]')
  await email.click()
  await email.fill('local-staff@example.com')
  await password.click()
  await password.fill('local-only')
  await expect(email).toHaveValue('local-staff@example.com')
  await expect(password).toHaveValue('local-only')
  await page.getByRole('button', { name: /Sign in/ }).click()
  await expect(page).toHaveURL(/dashboard/)
  const mobileNav = page.getByRole('navigation', { name: 'Mobile primary navigation' })
  await expect(mobileNav).toBeVisible()
  await mobileNav.getByRole('button', { name: 'More' }).click()
  await expect(page.getByRole('link', { name: 'Services' })).toBeVisible()
})
