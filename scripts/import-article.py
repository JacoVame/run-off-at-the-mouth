"""Import an author-approved Markdown article bundle into a site post.

Usage: python3 -I scripts/import-article.py <bundle_dir> <slug> scripts/articles/<slug>.json <repo_root>

The bundle holds <slug>.md (frontmatter + body) and img/. The JSON holds the author's frontmatter
decisions (title, description, publishedAt, draft, level, tags); the bundle's frontmatter is discarded.
Body text is kept verbatim except for two mechanical changes:
  1. the leading '# Title' line is dropped (the page layout renders the title);
  2. '![alt](img/<file>)' becomes an <img> served from /img/<slug>/ with intrinsic width/height (no CLS).
Images are copied to public/img/<slug>/. Only WebP, PNG and JPEG are accepted.
"""
import json, os, re, shutil, struct, sys

bundle, slug, fm_path, root = sys.argv[1:5]
src = open(os.path.join(bundle, f'{slug}.md'), encoding='utf-8').read()
fm = json.load(open(fm_path, encoding='utf-8'))

m = re.match(r'^---\n.*?\n---\n', src, re.S)
if not m:
    sys.exit('missing frontmatter')
body = src[m.end():].lstrip('\n')
body = re.sub(r'^# [^\n]+\n+', '', body, count=1)


def size(path):
    b = open(path, 'rb').read(64)
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP':
        kind = b[12:16]
        if kind == b'VP8X':
            return 1 + int.from_bytes(b[24:27], 'little'), 1 + int.from_bytes(b[27:30], 'little')
        if kind == b'VP8 ':
            w, h = struct.unpack('<HH', b[26:30])
            return w & 0x3FFF, h & 0x3FFF
        if kind == b'VP8L':
            v = int.from_bytes(b[21:25], 'little')
            return (v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1
    if b[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack('>II', b[16:24])
    if b[:2] == b'\xff\xd8':
        from subprocess import check_output
        out = check_output(['file', path]).decode()
        w, h = re.search(r', (\d+)x(\d+)', out).groups()
        return int(w), int(h)
    sys.exit(f'unsupported image: {path}')


out_dir = os.path.join(root, 'public', 'img', slug)
os.makedirs(out_dir, exist_ok=True)
first = [True]


def img(mo):
    alt, rel = mo.group(1), mo.group(2)
    if not rel.startswith('img/'):
        sys.exit(f'unexpected image path: {rel}')
    name = os.path.basename(rel)
    p = os.path.join(bundle, 'img', name)
    w, h = size(p)
    shutil.copyfile(p, os.path.join(out_dir, name))
    loading = 'eager' if first[0] else 'lazy'
    first[0] = False
    alt_attr = alt.replace('&', '&amp;').replace('"', '&quot;')
    return f'<img src="/img/{slug}/{name}" alt="{alt_attr}" width="{w}" height="{h}" loading="{loading}" decoding="async">'


body = re.sub(r'!\[([^\]]+)\]\(([^)\s]+)\)', img, body)

q = lambda s: json.dumps(s, ensure_ascii=False)
head = ['---', f'title: {q(fm["title"])}', f'description: {q(fm["description"])}', f'publishedAt: {fm["publishedAt"]}',
        f'draft: {str(fm["draft"]).lower()}', f'level: {fm["level"]}', f'tags: [{", ".join(q(t) for t in fm["tags"])}]',
        *(['relates:'] + [f'  - {{ to: {r["to"]}, type: {r["type"]} }}' for r in fm['relates']] if fm.get('relates') else []),
        '---', '']
dest = os.path.join(root, 'src', 'content', 'posts', f'{slug}.md')
open(dest, 'w', encoding='utf-8').write('\n'.join(head) + body)
print(f'{slug}: {len(body)} chars, images -> public/img/{slug}/ ({len(os.listdir(out_dir))})')
