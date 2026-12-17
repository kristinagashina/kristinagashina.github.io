#!/usr/bin/env python3
"""Download unmodified source logo assets; run where external network access is available.
This script downloads source files; it does not grant trademark usage rights.
"""
from pathlib import Path
import json
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parent
folder = root / 'assets' / 'logos'
sources = json.loads((folder/'logo_sources.json').read_text(encoding='utf-8'))
errors = []
for brand, item in sources.items():
    dest=folder/item['filename']
    try:
        req=Request(item['source'], headers={'User-Agent':'PersonalPortfolioAssetPreparation/1.0 (file validation)'})
        with urlopen(req, timeout=30) as f:
            raw=f.read()
        if item['format']=='SVG':
            if b'<svg' not in raw[:1500]: raise ValueError('not an SVG file')
            ET.fromstring(raw)
            if any(part in raw.lower() for part in (b'<script',b'javascript:',b'<foreignobject')): raise ValueError('SVG contains potentially unsafe elements; inspect manually')
        else:
            if not raw.startswith(b'\x89PNG\r\n\x1a\n'): raise ValueError('not a PNG file')
        dest.write_bytes(raw)
        print(f'OK {brand}: {dest} ({len(raw)} bytes)')
    except Exception as e:
        errors.append((brand,str(e)))
        print(f'FAILED {brand}: {e}')
if errors:
    print('Some files unavailable; use official brand pages or provided references, do not invent artwork.')
    raise SystemExit(1)
print('All source files saved. Inspect logos visually and check brand usage conditions.')
