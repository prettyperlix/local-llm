"""Recomprime el .pptx (pptxgenjs lo escribe sin compresión)."""

import sys
import zipfile

src = sys.argv[1]
tmp = src + ".tmp"
with zipfile.ZipFile(src) as zin, zipfile.ZipFile(
    tmp, "w", zipfile.ZIP_DEFLATED, compresslevel=9
) as zout:
    for item in zin.infolist():
        if item.filename.endswith("/"):
            continue
        zout.writestr(item.filename, zin.read(item.filename))

import os

os.replace(tmp, src)
print("recomprimido:", src)
