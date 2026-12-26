# Makes the My Inner Mind app pins (assets/pins/app-*.jpg) from the full-size app screenshots in tools/app-shots/.
# Run: python3 tools/make-app-pins.py
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = lambda n, s: ImageFont.truetype(os.path.join(ROOT, "tools", "fonts", n), s)
CREAM, BROWN, SOFT = "#FBF3E8", "#4A2812", "#8A5A36"
PINS = [("app-today", "app-pin-today"), ("app-booth", "app-pin-booth"), ("app-challenges", "app-pin-challenges")]
for src, out in PINS:
    shot = Image.open(os.path.join(ROOT, "tools", "app-shots", src + ".jpg")).convert("RGB")
    W, H = 1000, 1500
    img = Image.new("RGB", (W, H), CREAM)
    # top of the screenshot (its headline and the start of the phone), scaled to fill the width
    crop = shot.crop((0, 0, shot.width, int(shot.width * 1.22)))
    crop = crop.resize((W, int(crop.height * W / crop.width)), Image.LANCZOS)
    img.paste(crop, (0, 0))
    # soft fade into the footer
    fade = Image.new("L", (W, 160), 0)
    for y in range(160):
        ImageDraw.Draw(fade).line([(0, y), (W, y)], fill=int(255 * y / 159))
    img.paste(Image.new("RGB", (W, 160), CREAM), (0, crop.height - 160), fade)
    d = ImageDraw.Draw(img)
    y = crop.height + 18
    serif = F("Lora-Variable.ttf", 64)
    try: serif.set_variation_by_name("SemiBold")
    except Exception: pass
    t = "My Inner Mind"
    d.text(((W - d.textlength(t, font=serif)) / 2, y), t, font=serif, fill=BROWN)
    sub = F("DMSans_400Regular.ttf", 34)
    s = "Free to start · iPhone or online"
    d.text(((W - d.textlength(s, font=sub)) / 2, y + 92), s, font=sub, fill=SOFT)
    s2 = "halliewho.com/my-inner-mind"
    m = F("DMSans_500Medium.ttf", 32)
    d.text(((W - d.textlength(s2, font=m)) / 2, y + 148), s2, font=m, fill=BROWN)
    img.save(os.path.join(ROOT, "assets", "pins", out + ".jpg"), quality=86)
    print(out, crop.height)
