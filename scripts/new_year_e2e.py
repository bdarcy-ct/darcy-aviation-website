"""Smoke-test the local New Year theme. Run with uv run --with playwright python scripts/new_year_e2e.py."""
import os
from datetime import datetime
from playwright.sync_api import sync_playwright

base = "http://127.0.0.1:2027"
errors = []

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME_BIN", "/usr/bin/google-chrome"))
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(8000)
    for date, theme, promo in [
        ("2026-12-25", ".holiday-site", False),
        ("2026-12-26", ".ny-site", True),
        ("2027-01-01", ".ny-site", True),
        ("2027-01-07", ".ny-site", False),
        ("2027-01-08", ".hero-classic", False),
    ]:
        page.clock.set_fixed_time(datetime.fromisoformat(date + "T15:00:00+00:00"))
        page.goto(base)
        page.locator(theme).wait_for()
        assert page.locator(".ny-gift strong").is_visible() == promo
        if theme == ".ny-site":
            assert page.locator(".ny-year").inner_text() == "2027"
            assert not page.locator(".holiday-site, .banner-plane, video").count()
    page.goto(base + "/?holiday=newyear", wait_until="networkidle")
    aircraft = page.get_by_role("img", name="Darcy Aviation’s Cessna 172N, N6475D")
    aircraft.wait_for()
    fleet = page.request.get(base + "/api/fleet").json()
    photo = next(a["image_url"] for a in fleet if "N6475D" in a["name"])
    assert aircraft.locator("image").get_attribute("href") == photo
    assert page.request.get(base + photo).headers["content-type"].startswith("image/")
    canvas = page.locator(".ny-fireworks")
    def changed():
        first = canvas.evaluate("c=>c.toDataURL()")
        page.wait_for_timeout(250)
        return first != canvas.evaluate("c=>c.toDataURL()")
    assert changed()
    page.get_by_label("Pause fireworks").click()
    page.wait_for_timeout(120)
    assert not changed()
    page.reload(wait_until="networkidle")
    page.get_by_label("Play fireworks").click()
    assert changed()
    assert page.locator(".ny-gift").get_attribute("href").startswith("https://www.flightcircle.com/")
    page.locator(".ny-actions a").first.click()
    page.wait_for_url(base + "/experiences")
    page.locator(".ny-site .glass-card-hover").first.wait_for()
    page.goto(base + "/?holiday=off")
    page.locator(".hero-classic").wait_for()
    assert not canvas.count()
    phone = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True,
                             has_touch=True, reduced_motion="reduce")
    phone.on("pageerror", lambda e: errors.append(str(e)))
    phone.goto(base + "/?holiday=newyear", wait_until="networkidle")
    phone.get_by_label("Play fireworks").wait_for()
    for width in (320, 390, 768, 800, 1024, 1366, 1920):
        phone.set_viewport_size({"width": width, "height": 844})
        assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    phone.set_viewport_size({"width": 390, "height": 844})
    phone.get_by_label("Open menu").tap()
    phone.get_by_label("Close menu").tap()
    phone.locator(".ny-actions a").last.tap()
    phone.wait_for_url(base + "/training")
    phone.locator(".ny-site .glass-card-hover").first.wait_for()
    # The inner pages share a single sky and respect the visitor's choice.
    phone.get_by_label("Play fireworks").tap()
    phone.get_by_label("Pause fireworks").tap()
    phone.locator(".ny-passes a").first.tap()
    phone.wait_for_url(base + "/training/discovery")
    phone.get_by_label("Play fireworks").wait_for()
    for route in ("experiences", "training", "training/ppl", "training/instrument",
                  "training/multi-engine", "training/commercial", "training/simulator",
                  "fleet", "maintenance", "about", "contact", "faq", "copilot", "sop"):
        phone.goto(base + "/" + route)
        phone.locator(".ny-banner canvas").wait_for()
        phone.evaluate("document.fonts.ready")
        assert phone.locator(".ny-fireworks").count() == 1
        assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth"), route
    phone.goto(base + "/experiences?holiday=off")
    phone.locator(".page-header h1").wait_for()
    assert not phone.locator(".ny-banner").count()
    browser.close()
    assert not errors, errors
    print("Passed: seasonal boundaries, overrides, fireworks, reduced motion, layout and navigation.")
