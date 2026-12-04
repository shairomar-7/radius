"""End-to-end test for Step 5 (reset demo) + a screenshot sweep of every screen at phone sizes.
Usage: python3 tests/e2e/step5_demo.py [base_url] [screenshot_dir|-] [reset_cmd]"""
import asyncio, subprocess, sys
from playwright.async_api import async_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
SHOTS = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "-" else None
RESET = sys.argv[3] if len(sys.argv) > 3 else None

async def login(pg):
    await pg.goto(f"{BASE}/login")
    await pg.click("text=Continue as Omar")
    await expect(pg).to_have_url(f"{BASE}/")

async def reset_flow(b):
    ctx = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pg = await ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    await login(pg)
    # Rehearsal: RSVP to the dog walk and publish an activity
    await pg.click("role=tab[name=List]")
    await pg.fill("input[aria-label=Search]", "Dog Walk")
    await pg.locator("[data-testid=activity-card]").first.click()
    await pg.locator("[data-testid=action-bar]").get_by_role("button", name="RSVP").click()
    await expect(pg.locator(".going-pill")).to_contain_text("You’re going")
    await pg.goto(f"{BASE}/create")
    await pg.fill("input[name=title]", "Rehearsal Run")
    await pg.click("role=radio[name=/Fitness/]")
    await pg.click("button:has-text('Publish Activity')")
    await expect(pg.locator(".success-screen h1")).to_have_text("Your activity is live!")
    # Reset from Profile (two taps)
    await pg.goto(f"{BASE}/profile")
    btn = pg.locator("[data-testid=reset-demo]")
    await btn.click()
    await expect(btn).to_contain_text("Tap again to reset")
    await btn.click()
    await expect(pg).to_have_url(f"{BASE}/?reset=1")
    await expect(pg.locator("[data-testid=reset-notice]")).to_contain_text("Demo data reset")
    await expect(pg.locator(".section-heading h2")).to_have_text("30 activities")  # still logged in, rehearsal event gone
    await pg.click("role=tab[name=List]")
    await pg.fill("input[aria-label=Search]", "Rehearsal Run")
    await expect(pg.locator("[data-testid=activity-card]")).to_have_count(0)
    await pg.fill("input[aria-label=Search]", "Dog Walk")
    await pg.locator("[data-testid=activity-card]").first.click()
    await expect(pg.locator("[data-testid=action-bar]").get_by_role("button", name="RSVP")).to_be_visible()
    await expect(pg.locator(".info-row", has_text="spots filled")).to_contain_text("5 of 10")
    assert not errors, errors
    await ctx.close()
    print("reset: OK")

async def sweep(b, w, h):
    """Every screen at a phone size: check nothing overflows horizontally, save screenshots."""
    ctx = await b.new_context(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True)
    pg = await ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    screens = [("login", f"{BASE}/login", None)]
    for name, url, prep in screens:
        await pg.goto(url)
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{w}-{name}.png")
    await login(pg)
    chess = None
    for name, url in [("discover-map", "/"), ("profile", "/profile"), ("activities", "/activities"), ("create", "/create")]:
        await pg.goto(BASE + url)
        await pg.wait_for_timeout(600)
        over = await pg.evaluate("() => { const f = document.querySelector('.phone-frame'); return f ? f.scrollWidth - f.clientWidth : 0; }")
        assert over <= 1, f"{name} overflows horizontally by {over}px at {w}px"
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{w}-{name}.png")
    await pg.goto(BASE + "/")
    await pg.click("role=tab[name=List]")
    if SHOTS: await pg.screenshot(path=f"{SHOTS}/{w}-discover-list.png")
    await pg.fill("input[aria-label=Search]", "Chess & Coffee")
    await pg.locator("[data-testid=activity-card]").first.click()
    over = await pg.evaluate("() => { const f = document.querySelector('.phone-frame'); return f.scrollWidth - f.clientWidth; }")
    assert over <= 1, f"detail overflows by {over}px at {w}px"
    if SHOTS: await pg.screenshot(path=f"{SHOTS}/{w}-detail.png")
    assert not errors, errors
    await ctx.close()
    print(f"sweep {w}x{h}: OK")

async def main():
    if RESET: subprocess.run(RESET, shell=True, check=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        await reset_flow(b)
        for w, h in [(390, 844), (360, 740), (430, 932)]:
            await sweep(b, w, h)
        await b.close()

asyncio.run(main())
