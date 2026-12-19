"""Pictures and video for the WayLetter page, taken from the app's own repository.

  python scripts/wayletter-assets.py <path to a clone of WayLetter>

Screens and artwork are only resized and compressed. The thirty stamps go into one sheet, six across, in the order
of Milestones.all in JourneyRules.kt, so the page makes one request for them.
"""
import sys, os, shutil
from PIL import Image
repo = sys.argv[1]; art = f"{repo}/app/src/main/res/drawable-nodpi"; media = f"{repo}/docs/media"; to = "src/wayletter/art"; public = "public/wayletter"
os.makedirs(to, exist_ok=True); os.makedirs(public, exist_ok=True)
STAMPS = "first_steps three_days_running week_of_stories part_of_the_city perfect_day seven_perfect_days explorer wanderer cartographer first_letter pen_pal hidden_treasure treasure_hunter city_discovery journey circle_time special_event first_keepsake photo_walk live_event art_creativity cafe_trail book_club volunteer festival winter_event historic_site nature_escape stargazing picnic".split()
def kb(p): return round(os.path.getsize(p) / 1024)
for s in ("discover", "weather", "plans", "reminder", "invitation", "ticket", "stamps", "passport"):
    i = Image.open(f"{media}/{s}.jpg").convert("RGB"); i.save(f"{to}/{s}.webp", quality=82, method=6); i.resize((960, 540), Image.LANCZOS).save(f"{to}/{s}-sm.webp", quality=80, method=6); print(s, kb(f"{to}/{s}.webp"), kb(f"{to}/{s}-sm.webp"))
W, H = 240, 222; sheet = Image.new("RGB", (W * 6, H * 5), "#f3e6d2")
for k, s in enumerate(STAMPS):
    i = Image.open(f"{art}/passport_stamp_{s}.webp").convert("RGBA"); f = min(W / i.width, H / i.height); i = i.resize((round(i.width * f), round(i.height * f)), Image.LANCZOS); sheet.paste(i, ((k % 6) * W + (W - i.width) // 2, (k // 6) * H + (H - i.height) // 2), i)
sheet.save(f"{to}/stamp-sheet.webp", quality=84, method=6); print("stamps", kb(f"{to}/stamp-sheet.webp"))
Image.open(f"{art}/passport_cover_burgundy.webp").convert("RGB").resize((737, 1024), Image.LANCZOS).save(f"{to}/cover.webp", quality=84, method=6)
Image.open(f"{art}/passport_page_parchment.webp").convert("RGB").resize((768, 1024), Image.LANCZOS).save(f"{to}/page.webp", quality=82, method=6)
for c in ("bath", "cambridge", "bristol"): Image.open(f"{art}/{c}.webp").convert("RGBA").save(f"{to}/{c}.webp", quality=84, method=6)
shutil.copy(f"{media}/wayletter.mp4", f"{public}/wayletter.mp4"); shutil.copy(f"{media}/wayletter.vtt", f"{public}/wayletter.vtt")
print({f: kb(f"{to}/{f}") for f in sorted(os.listdir(to))})
