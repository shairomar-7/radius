"""End-to-end test for Step 2 (Discover, filters, map, activity detail).
Usage: python3 tests/e2e/step2_discover.py [base_url] [screenshot_dir]"""
import asyncio, sys
from playwright.async_api import async_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None

async def set_radius(pg, miles):
    # Log-scale slider (0..1000 ↔ 0.1..10 mi). React-controlled: use the native setter so onChange fires.
    await pg.evaluate("""(mi) => { const v = Math.round(Math.log(mi / 0.1) / Math.log(100) * 1000);
      const el = document.querySelector('#radius');
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); }""", miles)
    await pg.wait_for_timeout(700)  # zoom animation + debounce

async def pin_gap(pg, title):
    """Pixel distance between the home marker and an activity pin (shrinks when the map zooms out)."""
    return await pg.evaluate("""(t) => { const h = document.querySelector('.home-pin').getBoundingClientRect();
      const p = document.querySelector(`.leaflet-marker-icon[title="${t}"]`).getBoundingClientRect();
      // anchor points: home icon centre; pin tip (bottom centre)
      return Math.hypot((h.x + h.width / 2) - (p.x + p.width / 2), (h.y + h.height / 2) - (p.y + p.height - 2)); }""", title)

async def login(pg):
    await pg.goto(f"{BASE}/login")
    await pg.click("text=Continue as Omar")
    await expect(pg).to_have_url(f"{BASE}/")

async def run(viewport, label, mobile=False):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile)
        pg = await ctx.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await login(pg)

        cards = pg.locator("[data-testid=activity-card]")
        # Default radius: 2 mi from The Berkley → exactly the 30 Williamsburg activities
        await expect(pg.locator(".location-button")).to_contain_text("223 N 8th St")
        await expect(pg.locator("[data-testid=radius-value]")).to_have_text("2 mi")
        # Map is the default view
        await expect(pg.locator("role=tab[name=Map]")).to_have_attribute("aria-selected", "true")
        await expect(pg.locator("[data-testid=activity-map]")).to_be_visible()
        await expect(cards).to_have_count(0)
        await expect(pg.locator(".section-heading h2")).to_have_text("30 activities")
        await expect(pg.locator(".map-hint")).to_contain_text("8 more farther out")
        await expect(pg.locator(".home-pin")).to_be_visible()
        await expect(pg.locator(".map-pin")).to_have_count(30)
        await expect(pg.locator(".map-pin.mine")).to_have_count(5)
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-discover-map.png")

        # Switch to List: same 30
        await pg.click("role=tab[name=List]")
        await expect(cards).to_have_count(30)
        await expect(pg.locator(".farther-hint")).to_contain_text("8 more")
        await expect(pg.locator("[data-testid=activity-map]")).to_be_hidden()
        await expect(pg.locator(".day-label").first).to_be_visible()
        await expect(pg.locator(".badge", has_text="You're hosting")).to_have_count(3)
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-discover-list.png")

        # Category filter
        await pg.click(".chip:has-text('Pets')")
        await expect(cards).to_have_count(2)  # dog walk + puppy social
        await pg.click(".chip:has-text('All')")
        # Search
        await pg.fill("input[aria-label=Search]", "chess")
        await expect(cards).to_have_count(1)
        await pg.fill("input[aria-label=Search]", "zzzz")
        await expect(pg.locator(".empty-state")).to_be_visible()
        await pg.click("text=Clear filters")
        await expect(cards).to_have_count(30)
        # When filter
        await pg.click(".mini-chip:has-text('This weekend')")
        n_weekend = await cards.count()
        assert 0 < n_weekend < 30, n_weekend
        await pg.click(".mini-chip:has-text('Anytime')")

        # Sorting (List view)
        first_title = lambda: cards.first.locator("h3").inner_text()
        await pg.select_option("#sort", "closest")
        await expect(cards).to_have_count(30)
        assert await first_title() in ("Sunday Morning Run Club", "Track Intervals", "Picnic & Frisbee", "Morning Yoga in the Park"), await first_title()
        await pg.select_option("#sort", "popular")
        await pg.select_option("#sort", "rating")
        await expect(cards.first.locator(".host-rating")).to_be_visible()
        await pg.select_option("#sort", "spots")
        await expect(cards.first.locator(".meta-line").first).to_contain_text(",")  # flat list shows the day too
        await pg.select_option("#sort", "soonest")
        await expect(pg.locator(".day-label").first).to_be_visible()

        # Radius is shared: set 0.1 mi on the Map, then List shows only those activities
        await pg.click("role=tab[name=Map]")
        await expect(pg.locator("[data-testid=activity-map]")).to_be_visible()
        await set_radius(pg, 0.1)
        await pg.click("role=tab[name=List]")
        await expect(cards).to_have_count(2)
        await set_radius(pg, 10)                      # and the other way round
        await expect(cards).to_have_count(38)
        await pg.click("role=tab[name=Map]")
        await expect(pg.locator(".map-pin")).to_have_count(38)
        await set_radius(pg, 2)

        # Radius slider: wider → more activities and the map zooms out; narrower → zooms in
        await pg.locator(".map-wrap").scroll_into_view_if_needed()
        gap2 = await pin_gap(pg, "Neighborhood Supper Club")
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-map-2mi.png")
        await set_radius(pg, 10)
        await expect(pg.locator("[data-testid=radius-value]")).to_have_text("10 mi")
        await expect(pg.locator(".map-pin")).to_have_count(38)
        gap10 = await pin_gap(pg, "Neighborhood Supper Club")
        assert gap10 < gap2 * 0.5, (gap2, gap10)   # zoomed out
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-map-10mi.png")
        await set_radius(pg, 1)
        n1 = await pg.locator(".map-pin").count()
        assert n1 <= 30, n1
        gap1 = await pin_gap(pg, "Neighborhood Supper Club")
        assert gap1 > gap2, (gap1, gap2)            # zoomed in
        await set_radius(pg, 0.1)                    # right on your block
        await expect(pg.locator("[data-testid=radius-value]")).to_have_text("0.1 mi")
        await expect(pg.locator(".map-pin")).to_have_count(2)
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-map-0.1mi.png")
        await set_radius(pg, 3)
        await pg.wait_for_timeout(900)              # debounced save
        await pg.reload()
        await expect(pg.locator("[data-testid=radius-value]")).to_have_text("3 mi")  # remembered
        await pg.locator(".map-pin").first.wait_for()
        await pg.wait_for_timeout(300)
        n3 = await pg.locator(".map-pin").count()
        assert 30 < n3 < 38, n3
        await set_radius(pg, 2)
        await pg.wait_for_timeout(900)
        await expect(pg.locator(".map-pin")).to_have_count(30)

        # Tap a pin → popup links to the activity
        await pg.locator('.leaflet-marker-icon[title="Walk in the Park"]').click()  # Cooper Park, away from other pins
        await expect(pg.locator(".map-pop")).to_be_visible()
        await expect(pg.locator(".map-pop")).to_contain_text("Walk in the Park")

        # Detail: open-to-all demo target
        await pg.click("role=tab[name=List]")
        await pg.fill("input[aria-label=Search]", "Dog Walk")
        await cards.first.click()
        await expect(pg.locator(".detail-body h1")).to_have_text("Dog Walk & Coffee")
        await expect(pg.locator(".sticky-action button")).to_have_text("RSVP")
        await expect(pg.locator(".bottom-nav")).to_have_count(0)
        await expect(pg.locator(".person-chip")).to_have_count(5)
        # Walking distance under the title: real route if the router answers, else a labelled estimate
        walk = pg.locator("[data-testid=walk-line]")
        await expect(walk).to_be_visible()
        txt = await walk.inner_text()
        assert ("walk ·" in txt and "from home" in txt) or "straight line" in txt, txt
        if "EXPECT_WALK" in __import__("os").environ:
            assert "0.62 mi walk · 12 min from home" in txt, txt
        await expect(pg.locator(".host-card")).to_contain_text("Sam Lopez")
        if SHOTS: await pg.screenshot(path=f"{SHOTS}/{label}-detail.png")
        await pg.click(".floating-back")
        await expect(pg).to_have_url(f"{BASE}/")

        # Detail: request-only target and Omar's own (host view with requests)
        await pg.click("role=tab[name=List]")
        await pg.fill("input[aria-label=Search]", "Supper Club")
        await cards.first.click()
        await expect(pg.locator(".sticky-action button")).to_have_text("Request to join")
        await pg.goto(f"{BASE}/")
        await pg.click("role=tab[name=List]")
        await pg.fill("input[aria-label=Search]", "Chess & Coffee")
        await cards.first.click()
        await expect(pg.locator(".sticky-action").get_by_role("link", name="Review requests")).to_be_visible()
        await expect(pg.locator(".request-row")).to_have_count(3)
        if SHOTS:
            await pg.locator(".request-list").scroll_into_view_if_needed()
            await pg.screenshot(path=f"{SHOTS}/{label}-host-detail.png")

        # Unknown activity → 404
        r = await pg.goto(f"{BASE}/activity/00000000-0000-5000-8000-000000000000")
        assert r.status == 404, r.status

        assert not errors, errors
        await b.close()
        print(f"{label}: OK")

async def main():
    await run({"width": 1366, "height": 900}, "desktop")
    await run({"width": 390, "height": 844}, "mobile", mobile=True)

asyncio.run(main())
