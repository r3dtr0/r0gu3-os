#!/usr/bin/env python3
"""Build the self-contained R0GU3 OS USB installer archive after `npm run build`."""
from pathlib import Path
import argparse
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', default='release', help='Release directory relative to the project')
    args = parser.parse_args()
    dist = ROOT / 'dist'
    if not (dist / 'index.html').is_file():
        raise SystemExit('dist/index.html is missing. Run npm run build first.')
    release = (ROOT / args.output).resolve()
    if release == ROOT or ROOT not in release.parents:
        raise SystemExit('The release directory must be inside the project.')
    bundle = release / 'R0GU3-OS-v5'
    if bundle.exists():
        shutil.rmtree(bundle)
    payload = bundle / 'payload' / 'R0GU3-OS'
    release.mkdir(parents=True, exist_ok=True)
    shutil.copytree(dist, payload)
    shutil.copytree(ROOT / 'usb', bundle, dirs_exist_ok=True)

    index = payload / 'index.html'
    html = index.read_text(encoding='utf-8')

    def embed_js(match: re.Match[str]) -> str:
        code = (payload / 'assets' / match.group(1)).read_text(encoding='utf-8')
        return '<script type="module">' + code.replace('</script', '<\\/script') + '</script>'

    def embed_css(match: re.Match[str]) -> str:
        return '<style>' + (payload / 'assets' / match.group(1)).read_text(encoding='utf-8') + '</style>'

    html = re.sub(r'<script type="module" crossorigin src="\./assets/([^"]+\.js)"></script>', embed_js, html)
    html = re.sub(r'<link rel="stylesheet" crossorigin href="\./assets/([^"]+\.css)">', embed_css, html)
    if 'src="./assets/' in html or 'href="./assets/' in html:
        raise SystemExit('Asset embedding failed; inspect the Vite index template.')
    index.write_text(html, encoding='utf-8')
    (payload / 'r0gu3-config.js').write_text(
        '// Replaced by the installer. Manual copies use an open Guest profile.\n'
        'window.R0GU3_CONFIG = { requireAuth: false, username: "Guest" };\n',
        encoding='utf-8',
    )
    archive = shutil.make_archive(str(release / 'R0GU3-OS-v5-USB-Installer'), 'zip', release, bundle.name)
    print(f'USB bundle: {bundle}')
    print(f'ZIP archive: {archive}')


if __name__ == '__main__':
    main()
