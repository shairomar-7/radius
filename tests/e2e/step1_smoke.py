"""End-to-end smoke test for Step 1 (login + profile).
Usage: python3 tests/e2e/step1_smoke.py [base_url] [screenshot_dir]
Needs a running app wired to a database with supabase/app.sql + seed.sql loaded."""
import asyncio, sys
from playwright.async_api import async_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
CHROME = "/usr/bin/google-chrome"

async def run(viewport, label, mobile=False):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        ctx = await b.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile)
        pg = await ctx.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))

        # Logged-out visitors are sent to /login
        await pg.goto(f"{BASE}/profile")
        await expect(pg).to_have_url(f"{BASE}/login")
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-login.png")

        # Wrong password is rejected with a friendly message
        await pg.fill("input[name=email]", "omar@radius.demo")
        await pg.fill("input[name=password]", "nope-nope")
        await pg.click("button[type=submit]")
        await expect(pg.locator(".form-error")).to_contain_text("don't match")

        # One-tap demo login lands on Discover; Profile is one tap away
        await pg.click("text=Continue as Omar")
        await expect(pg).to_have_url(f"{BASE}/")
        await pg.click(".nav-item:has-text('Profile')")
        await expect(pg).to_have_url(f"{BASE}/profile")
        await expect(pg.locator("h1")).to_have_text("Omar Shair")
        await expect(pg.locator(".rating-card").first).to_contain_text("As a host")
        await expect(pg.locator(".stat-grid")).to_contain_text("Hosted")
        await expect(pg.locator(".history-row")).to_have_count(8)
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-profile.png", full_page=False)
        await pg.click("role=tab[name=/Attended/]")
        await expect(pg.locator(".history-row")).to_have_count(10)
        await expect(pg.locator(".review").first).to_be_visible()
        if SHOTS:
            await pg.locator(".history-list").scroll_into_view_if_needed()
            await pg.screenshot(path=f"{SHOTS}/{label}-attended.png")

        # Session survives a full reload
        await pg.reload()
        await expect(pg.locator("h1")).to_have_text("Omar Shair")

        # Log out → back to /login, profile protected again
        await pg.click("text=Log out")
        await expect(pg).to_have_url(f"{BASE}/login")
        await pg.goto(f"{BASE}/profile")
        await expect(pg).to_have_url(f"{BASE}/login")

        # Old experiment page still works at /experiment
        await pg.goto(f"{BASE}/experiment")
        await expect(pg.locator("h1")).to_contain_text("regular")

        assert not errors, errors
        await b.close()
        print(f"{label}: OK")

async def main():
    await run({"width": 1366, "height": 900}, "desktop")
    await run({"width": 390, "height": 844}, "mobile", mobile=True)

asyncio.run(main())
