"""End-to-end test for Step 3 (RSVP, request, cancel/withdraw, host approve/decline, My Activities).
Usage: python3 tests/e2e/step3_join.py [base_url] [screenshot_dir] [reset_cmd]
The database must be freshly reset (select app_reset_demo();) before each viewport run — pass reset_cmd."""
import asyncio, subprocess, sys
from playwright.async_api import async_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
SHOTS = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "-" else None
RESET = sys.argv[3] if len(sys.argv) > 3 else None

async def open_activity(pg, name):
    await pg.goto(f"{BASE}/")
    await pg.click("role=tab[name=List]")
    await pg.fill("input[aria-label=Search]", name)
    await pg.locator("[data-testid=activity-card]").first.click()
    await expect(pg.locator(".detail-body h1")).to_have_text(name)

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
        bar = pg.locator("[data-testid=action-bar]")
        toast = pg.locator("[data-testid=toast]")

        # 1) RSVP to an open activity
        await open_activity(pg, "Dog Walk & Coffee")
        await expect(pg.locator(".info-row", has_text="spots filled")).to_contain_text("5 of 10")
        await bar.get_by_role("button", name="RSVP").click()
        await expect(toast).to_contain_text("You’re in!")
        await expect(pg.locator(".going-pill")).to_contain_text("You’re going")
        await expect(pg.locator(".info-row", has_text="spots filled")).to_contain_text("6 of 10")
        await expect(bar.get_by_role("button", name="Cancel RSVP")).to_be_visible()
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-rsvp.png")

        # 2) It shows on My Activities → Going
        await pg.goto(f"{BASE}/activities")
        await expect(pg.locator("[data-testid=mine-going] [data-testid=mine-row]")).to_have_count(3)
        await expect(pg.locator("[data-testid=mine-going]")).to_contain_text("Dog Walk & Coffee")

        # 3) Cancel RSVP (two taps), spot released
        await open_activity(pg, "Dog Walk & Coffee")
        await bar.get_by_role("button", name="Cancel RSVP").click()
        await bar.get_by_role("button", name="Tap to confirm").click()
        await expect(toast).to_contain_text("released")
        await expect(bar.get_by_role("button", name="RSVP")).to_be_visible()
        await expect(pg.locator(".info-row", has_text="spots filled")).to_contain_text("5 of 10")

        # 4) Request to join an approval-only activity, then withdraw
        await open_activity(pg, "Neighborhood Supper Club")
        await bar.get_by_role("button", name="Request to join").click()
        await expect(toast).to_contain_text("Request sent")
        await expect(pg.locator(".going-pill")).to_contain_text("Request pending")
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-requested.png")
        await pg.goto(f"{BASE}/activities")
        await expect(pg.locator("[data-testid=mine-requested]")).to_contain_text("Neighborhood Supper Club")
        await open_activity(pg, "Neighborhood Supper Club")
        await bar.get_by_role("button", name="Withdraw request").click()
        await bar.get_by_role("button", name="Tap to confirm").click()
        await expect(bar.get_by_role("button", name="Request to join")).to_be_visible()
        # and request again so it stays pending for the rest of the demo
        await bar.get_by_role("button", name="Request to join").click()
        await expect(pg.locator(".going-pill")).to_contain_text("Request pending")

        # 5) Host side: review and approve / decline requests on Chess & Coffee
        await pg.goto(f"{BASE}/activities")
        review = pg.locator("[data-testid=to-review]")
        await expect(review).to_contain_text("3 requests to review")
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-my-activities.png")
        await review.locator("[data-testid=mine-row]").first.click()
        await expect(pg.locator(".detail-body h1")).to_have_text("Chess & Coffee")
        going_before = await pg.locator(".person-chip").count()
        await bar.get_by_role("link", name="Review requests").click()
        rows = pg.locator("[data-testid=request-row]")
        await expect(rows).to_have_count(3)
        first_name = (await rows.first.locator("strong").inner_text()).split(" ")[0]
        await rows.first.get_by_role("button", name="Approve").click()
        await expect(toast).to_contain_text(f"{first_name} is in")
        await expect(rows).to_have_count(2)
        await rows.first.get_by_role("button", name="Decline").click()
        await expect(toast).to_contain_text("declined")
        await expect(rows).to_have_count(1)
        await expect(pg.locator(".person-chip, .more-avatar")).not_to_have_count(0)
        assert await pg.locator(".person-chip").count() >= min(going_before + 1, 5)
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-host-approve.png")
        await pg.goto(f"{BASE}/activities")
        await expect(pg.locator("[data-testid=to-review]")).to_contain_text("1 request to review")

        assert not errors, errors
        await b.close()
        print(f"{label}: OK")

async def main():
    await run({"width": 1366, "height": 900}, "desktop")
    await run({"width": 390, "height": 844}, "mobile", mobile=True)

asyncio.run(main())
