"""Resizes a card picture to the game's 750x1050 and saves it as a compact JPEG.

Usage (needs Pillow):  python3 tools/prepare_art.py SOURCE DEST
Example:               python3 tools/prepare_art.py ~/Desktop/king.png art/christmas/KH.jpg

Card art should be 5 wide by 7 tall. Pictures of another shape are stretched to
fit, so the script warns about them.
"""
import sys
from pathlib import Path
from PIL import Image

SIZE = (750, 1050)

if len(sys.argv) != 3:
    sys.exit(__doc__)
src, dest = Path(sys.argv[1]).expanduser(), Path(sys.argv[2])
im = Image.open(src).convert('RGB')
shape = (im.width / im.height) / (SIZE[0] / SIZE[1])
if abs(shape - 1) > 0.02:
    print(f'warning: {src.name} is {im.width}x{im.height}, not card-shaped (5:7); it will look stretched')
dest.parent.mkdir(parents=True, exist_ok=True)
im.resize(SIZE, Image.LANCZOS).save(dest, 'JPEG', quality=90, optimize=True, progressive=True)
print(dest)
