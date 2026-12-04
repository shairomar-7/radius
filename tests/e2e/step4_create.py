"""End-to-end test for Step 4 (host a new activity).
Usage: python3 tests/e2e/step4_create.py [base_url] [screenshot_dir|-] [reset_cmd]"""
import asyncio, subprocess, sys
from playwright.async_api import async_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
SHOTS = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "-" else None
RESET = sys.argv[3] if len(sys.argv) > 3 else None

async def run(viewport, label, mobile=False):
    if RESET: subprocess.run(RESET, shell=True, check=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile)
        pg = await ctx.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await pg.goto(f"{BASE}/login")
        await pg.click("text=Continue as Omar")
        await expect(pg).to_have_url(f"{BASE}/")

        # Open the form from the + button
        await pg.click("a[aria-label='Host an activity']")
        await expect(pg).to_have_url(f"{BASE}/create")
        await expect(pg.locator(".bottom-nav")).to_have_count(0)
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-create-empty.png")

        # Submitting empty shows field errors and keeps you on the form
        await pg.click("button:has-text('Publish Activity')")
        await expect(pg.locator(".field-error").first).to_be_visible()
        await expect(pg.locator(".form-error")).to_contain_text("fix the highlighted")
        await expect(pg).to_have_url(f"{BASE}/create")

        # Fill: title, category → place suggestions appear (best fit pre-selected)
        await pg.fill("input[name=title]", "Saturday Frisbee Jam")
        await expect(pg.locator(".form-error")).to_have_count(0)  # stale errors clear as you edit
        await pg.click("role=radio[name=/Sports/]")
        places = pg.locator(".place-option")
        await expect(places.first).to_contain_text("McCarren Park Soccer Field")
        await expect(places.first).to_have_attribute("aria-checked", "true")
        await pg.click("role=radio[name=/Pets/]")
        await expect(places.first).to_contain_text("Dog Run")
        await pg.click("role=radio[name=/Sports/]")
        await pg.fill("textarea[name=description]", "Bring a disc and a friend. All levels.")
        await pg.click("button[aria-label='Fewer people']")
        await pg.click("button[aria-label='Fewer people']")
        await expect(pg.locator("[data-testid=capacity]")).to_have_text("6 people")
        await pg.click("role=radio[name=/I approve requests/]")
        await pg.click(".toggle-row")  # repeat weekly
        if SHOTS:
            await pg.locator(".seg2").scroll_into_view_if_needed()
            await pg.screenshot(path=f"{SHOTS}/{label}-create-filled.png")

        # Custom place: drop a pin (then switch back to the suggested place)
        await pg.click("role=radio[name=/Somewhere else/]")
        picker = pg.locator("[data-testid=pin-picker]")
        await expect(picker).to_be_visible()
        await picker.click(position={"x": 120, "y": 100})
        await expect(pg.locator(".custom-place .field-hint")).to_contain_text("Pin dropped")
        await pg.locator(".place-option").first.click()

        # Publish → success screen → view → it's yours, approval-only, weekly
        await pg.click("button:has-text('Publish Activity')")
        await expect(pg.locator(".success-screen h1")).to_have_text("Your activity is live!")
        await expect(pg.locator("[data-testid=created-preview]")).to_contain_text("Saturday Frisbee Jam")
        await expect(pg.locator("[data-testid=created-preview]")).to_contain_text("Every Saturday")
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-created.png")
        await pg.click("text=View Activity")
        await expect(pg.locator(".detail-body h1")).to_have_text("Saturday Frisbee Jam")
        await expect(pg.locator(".going-pill")).to_contain_text("You’re hosting")
        await expect(pg.locator(".info-list")).to_contain_text("Every Saturday")
        await expect(pg.locator(".info-list")).to_contain_text("0 of 6 spots filled")
        await expect(pg.locator(".info-list")).to_contain_text("Host approves each request")

        # It's in Discover (first under "Newly added"), on the map, and under Hosting
        await pg.goto(f"{BASE}/")
        await expect(pg.locator(".map-pin.mine")).to_have_count(6)
        await expect(pg.locator(".section-heading h2")).to_have_text("31 activities")
        await pg.click("role=tab[name=List]")
        await pg.select_option("#sort", "newest")
        await expect(pg.locator("[data-testid=activity-card]").first.locator("h3")).to_have_text("Saturday Frisbee Jam")
        await pg.goto(f"{BASE}/activities")
        await expect(pg.locator("[data-testid=mine-hosting] [data-testid=mine-row]")).to_have_count(4)
        await expect(pg.locator("[data-testid=mine-hosting]")).to_contain_text("Saturday Frisbee Jam")

        assert not errors, errors
        await b.close()
        print(f"{label}: OK")

async def main():
    await run({"width": 1366, "height": 900}, "desktop")
    await run({"width": 390, "height": 844}, "mobile", mobile=True)

asyncio.run(main())
