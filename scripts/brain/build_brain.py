#!/usr/bin/env python3
"""Leggi brain (spec LEGGI3): build the wireframe asset and the cube positions from BodyParts3D.

Inputs (downloaded by hand from https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html, checked by sha256):
  partof_BP3D_4.0_obj_99.zip, partof_element_parts.txt (element files and FMA preferred names of each compound)
Outputs:
  public/brain/cervello.bin   lines of the brain (format below), fetched by src/scripts/leggi3d.ts
  src/data/brain-cubes.json   candidate cube centres inside the brain, imported by the page script

Steps (measured on the trial, see the spec): group the element files of «brain» (FMA50801) by region, decimate each
region to a face count proportional to its area, mark the faces on the outer surface (a ray escapes every region),
keep the outer edges (wire), the borders of each region's outer patch as smooth polylines (fine and coarse), and
sample points whose winding number for the union is > 0.5 at the centre and at the 8 corners of a cube.

Binary format, little-endian: b'BRN2', uint32 header length, header JSON (UTF-8, padded with spaces to a multiple of 4),
then the vertices as three planes (all x, all y, all z) of int16 deltas (each value minus the previous one in its plane,
wrapping at 16 bits; world = q * radius / 32767), the uint8 region of each vertex (nv, padded to an even length), and
for each set named in the header, in its order, its vertex indices (pairs, flattened) as uint16 deltas wrapping at 16
bits. Deltas make the file compress about a quarter better (LEGGI3-9 budget).

Usage: python3 scripts/brain/build_brain.py <folder with the two inputs>
"""
import collections, hashlib, io, json, os, struct, sys, zipfile
import numpy as np, trimesh, fast_simplification

SHA = {
    'partof_BP3D_4.0_obj_99.zip': '1fba9424c85fafa28ccebf939fd4a6b36cce216f51ae5936f790b0419cccee11',
    'partof_element_parts.txt': '3f5f6df1028eb122b30de77c711597b6bb8e5541658e5985859fd228adbf88ea',
}
BRAIN = 'FMA50801'
FACES = 12000            # «C2», medium density (author 2026-12-28)
RADIUS = 200.0           # world units of the brain's largest half-extent (the sphere's radius in leggi3d.ts)
YAW = 105.0              # degrees: front-left three-quarter view at the page's default azimuth
SIDE = 26.0              # cube side in world units (leggi3d.ts)
NPTS = 600               # candidate cube centres
SEED = 20261228
FINE = (0.9, 8.0, 2)     # Douglas-Peucker tolerance (mm), minimum length (mm), Chaikin iterations
COARSE = (2.2, 18.0, 1)
DEEP = 0.1               # regions with fewer outer faces than this fraction are deep and not drawn

# Lobes, from the BodyParts3D PART-OF tree; the parahippocampal gyrus goes to limbic on both sides (the tree puts the
# left one under the temporal lobe and the right one under the limbic lobe). Index = position in LOBES of brain.ts.
LOBE = {'superior frontal gyrus': 0, 'middle frontal gyrus': 0, 'inferior frontal gyrus': 0, 'precentral gyrus': 0,
        'postcentral gyrus': 1, 'supramarginal gyrus': 1, 'angular gyrus': 1, 'superior parietal lobule': 1,
        'middle temporal gyrus': 2, 'inferior temporal gyrus': 2, 'fusiform gyrus': 2, 'occipital lobe': 3, 'insula': 4,
        'parahippocampal gyrus': 5, 'cingulate gyrus': 5, 'hippocampus': 5, 'cerebellum': 6, 'pons': 7,
        'medulla oblongata': 7, 'midbrain': 7, 'superior colliculus': 7, 'inferior colliculus': 7, 'hypothalamus': 8,
        'intermediate hypothalamic region': 8, 'habenula': 8, 'pineal body': 8, 'third ventricle': 9,
        'fourth ventricle': 9, 'cerebral aqueduct': 9, 'lateral ventricle': 9, 'internal capsule': 9,
        'subcortex of cerebral hemisphere': 9}

def base_name(en):
    if en.startswith('subcortex of '): return 'subcortex of cerebral hemisphere'
    return en[5:] if en.startswith('left ') else en[6:] if en.startswith('right ') else en

def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

def regions_of(src):
    """Element file -> region name: the smallest compound inside «brain» that contains the element."""
    el, name = collections.defaultdict(set), {}
    for line in open(os.path.join(src, 'partof_element_parts.txt'), encoding='utf-8'):
        p = line.rstrip('\n').split('\t')
        if len(p) == 3 and p[0].startswith('FMA'): el[p[0]].add(p[2]); name[p[0]] = p[1]
    brain = el[BRAIN]
    inside = [c for c in el if el[c] <= brain]
    return {e: name[min((c for c in inside if e in el[c]), key=lambda c: (len(el[c]), c))] for e in sorted(brain)}

def rays(n, k=5, a=0.6):
    t = np.cross(n, [0.3, 0.5, 0.81]); t /= np.linalg.norm(t, axis=1, keepdims=True); b = np.cross(n, t)
    return [n] + [n * np.cos(a) + np.sin(a) * (np.cos(s) * t + np.sin(s) * b) for s in np.arange(k) * 2 * np.pi / k]

def dp(P, tol):
    if len(P) < 3: return P
    a, b = P[0], P[-1]; ab = b - a; L = np.linalg.norm(ab)
    d = np.linalg.norm(P - a, axis=1) if L < 1e-9 else np.linalg.norm(np.cross(P - a, ab), axis=1) / L
    i = int(np.argmax(d))
    return np.vstack([dp(P[:i + 1], tol)[:-1], dp(P[i:], tol)]) if d[i] > tol else np.vstack([a, b])

def chaikin(P, closed, it):
    for _ in range(it):
        n = len(P); Q = [] if closed else [P[0]]
        for i in (range(n) if closed else range(n - 1)):
            p, q = P[i], P[(i + 1) % n]; Q += [0.75 * p + 0.25 * q, 0.25 * p + 0.75 * q]
        if not closed: Q.append(P[-1])
        P = np.array(Q)
    return P

def borders(m, outer, tol, minlen, it):
    """Boundary of the outer faces as chained, simplified, smoothed polylines (mm)."""
    cnt = collections.Counter()
    for fi in np.nonzero(outer)[0]:
        f = m.faces[fi]
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): cnt[(min(a, b), max(a, b))] += 1
    bd = sorted(k for k, c in cnt.items() if c == 1)
    adj = collections.defaultdict(list)
    for a, b in bd: adj[a].append(b); adj[b].append(a)
    for k in adj: adj[k].sort()
    used, out = set(), []
    for a, b in bd:
        if (a, b) in used: continue
        path = [a, b]; used.add((a, b))
        for end in (0, 1):
            while True:
                cur = path[-1] if end == 0 else path[0]
                nxt = next((w for w in adj[cur] if (min(cur, w), max(cur, w)) not in used), None)
                if nxt is None: break
                used.add((min(cur, nxt), max(cur, nxt)))
                path.append(nxt) if end == 0 else path.insert(0, nxt)
        P = m.vertices[path]
        if np.linalg.norm(np.diff(P, axis=0), axis=1).sum() < minlen: continue
        out.append(chaikin(dp(P, tol), path[0] == path[-1], it))
    return out

def winding(F, P):
    w = np.zeros(len(P))
    for s in range(0, len(F), 2000):
        T = F[None, s:s + 2000] - P[:, None, None, :]; a, b, c = T[..., 0, :], T[..., 1, :], T[..., 2, :]
        la, lb, lc = (np.linalg.norm(x, axis=-1) for x in (a, b, c))
        num = np.einsum('ptk,ptk->pt', a, np.cross(b, c))
        den = la * lb * lc + np.einsum('ptk,ptk->pt', a, b) * lc + np.einsum('ptk,ptk->pt', b, c) * la + np.einsum('ptk,ptk->pt', c, a) * lb
        w += 2 * np.arctan2(num, den).sum(1)
    return w / (4 * np.pi)

def encode(q, vreg, sets):
    """Planes of int16 deltas, uint8 regions, uint16 index deltas (format in the module docstring)."""
    planes = q.T.astype(np.int64)
    d = (np.diff(planes, axis=1, prepend=0) & 0xFFFF).astype('<u2').tobytes()
    r = bytes(vreg) + (b'\0' if len(vreg) % 2 else b'')
    e = b''.join(((np.diff(np.array(s, np.int64).reshape(-1), prepend=0)) & 0xFFFF).astype('<u2').tobytes() for s in sets)
    return d + r + e

def main(src, root):
    for f, h in SHA.items():
        got = sha256(os.path.join(src, f)); print(f, got, file=sys.stderr)
        if got != h: sys.exit(f'{f}: sha256 {got} is not the one in the spec')
    own = regions_of(src)
    zf = zipfile.ZipFile(os.path.join(src, 'partof_BP3D_4.0_obj_99.zip'))
    groups = collections.defaultdict(list)
    for e, n in own.items(): groups[n].append(e)
    raw = []
    for n in sorted(groups):
        parts = [trimesh.load(io.BytesIO(zf.read(f'partof_BP3D_4.0_obj_99/{e}.obj')), file_type='obj', process=True) for e in sorted(groups[n])]
        m = trimesh.util.concatenate(parts); m.merge_vertices(); raw.append((n, m))
    RV = np.concatenate([m.vertices for _, m in raw]); centre = (RV.min(0) + RV.max(0)) / 2; scale = float(np.abs(RV - centre).max())
    area = sum(m.area for _, m in raw)
    regs = []
    for n, m in raw:
        keep = max(16, int(FACES * m.area / area))
        v, f = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int64), target_reduction=max(0.0, 1 - keep / len(m.faces)))
        r = trimesh.Trimesh(v, f, process=True); trimesh.repair.fix_normals(r); regs.append((n, r))
    U = trimesh.util.concatenate([r for _, r in regs]); ray = U.ray
    yaw = np.radians(YAW); Rz = np.array([[np.cos(yaw), -np.sin(yaw), 0], [np.sin(yaw), np.cos(yaw), 0], [0, 0, 1]])
    world = lambda P: ((np.asarray(P) - centre) / scale * RADIUS) @ Rz.T
    verts, vreg, sets, header_regions = [], [], {'wire': [], 'fine': [], 'coarse': []}, []
    for n, m in regs:
        c, nrm = m.triangles_center, m.face_normals; outer = np.zeros(len(c), bool)
        for sgn in (1, -1):
            for d in rays(sgn * nrm): outer |= ~ray.intersects_any(c + d * 0.02, d)
        deep = outer.mean() < DEEP and not n.startswith('subcortex')
        print(f'{n:40s} faces {len(m.faces):5d} outer {int(outer.sum()):5d}{"  deep" if deep else ""}', file=sys.stderr)
        if deep: continue
        ri = len(header_regions); header_regions.append({'en': n, 'lobe': LOBE[base_name(n)]})
        base = len(verts); used = {}
        def vid(i):
            if i not in used: used[i] = len(verts); verts.append(m.vertices[i]); vreg.append(ri)
            return used[i]
        seen = set()
        for fi in np.nonzero(outer)[0]:
            f = m.faces[fi]
            for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
                k = (min(a, b), max(a, b))
                if k not in seen: seen.add(k); sets['wire'].append((vid(k[0]), vid(k[1])))
        for key, (tol, minlen, it) in (('fine', FINE), ('coarse', COARSE)):
            for line in borders(m, outer, tol, minlen, it):
                s = len(verts); verts.extend(line); vreg.extend([ri] * len(line))
                sets[key].extend((s + i, s + i + 1) for i in range(len(line) - 1))
    if len(verts) > 65535: sys.exit('too many vertices for uint16 indices')
    q = np.clip(np.round(world(verts) / RADIUS * 32767), -32767, 32767).astype('<i2')
    # Cube centres: uniform in the bounding box, inside the union at the centre and at the 8 corners.
    F = U.triangles; rng = np.random.default_rng(SEED); lo, hi = RV.min(0), RV.max(0)
    half = SIDE / 2 / RADIUS * scale
    corners = np.array([[i, j, k] for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]) * half
    pts, tried, inside = [], 0, 0
    while len(pts) < NPTS:
        P = rng.uniform(lo, hi, (120, 3)); P = P[np.abs(winding(F, P)) > 0.5]
        tried += 120; inside += len(P)
        if not len(P): continue
        ok = (np.abs(winding(F, (P[:, None, :] + corners[None]).reshape(-1, 3))).reshape(len(P), 8) > 0.5).all(1)
        pts += list(P[ok])
    cubes = np.round(world(pts[:NPTS]), 1).tolist()
    volume = round(float(np.prod(hi - lo)) * inside / tried * (RADIUS / scale) ** 3)  # world units³, Monte Carlo
    header = {'format': 'BRN2', 'source': 'BodyParts3D 4.0, PART-OF tree, partof_BP3D_4.0_obj_99.zip',
              'attribution': 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International',
              'licence': 'https://creativecommons.org/licenses/by/4.0/', 'changes': 'simplified (spec LEGGI3)',
              'radius': RADIUS, 'yaw': YAW, 'nv': len(verts), 'regions': header_regions,
              'sets': [[k, len(sets[k])] for k in ('wire', 'fine', 'coarse')]}
    hb = json.dumps(header, ensure_ascii=False, separators=(',', ':')).encode('utf-8'); hb += b' ' * (-len(hb) % 4)
    out = b'BRN2' + struct.pack('<I', len(hb)) + hb + encode(q, vreg, [sets[k] for k in ('wire', 'fine', 'coarse')])
    for d in ('public/brain', 'src/data'): os.makedirs(os.path.join(root, d), exist_ok=True)
    open(os.path.join(root, 'public/brain/cervello.bin'), 'wb').write(out)
    with open(os.path.join(root, 'src/data/brain-cubes.json'), 'w') as f:
        reach = round(float(np.linalg.norm(q.astype(float), axis=1).max()) * RADIUS / 32767, 1)  # bounding sphere radius
        json.dump({'source': header['attribution'], 'side': SIDE, 'radius': RADIUS, 'reach': reach, 'volume': volume, 'points': cubes}, f, separators=(',', ':')); f.write('\n')
    print('cervello.bin', len(out), 'bytes,', len(verts), 'vertices,', {k: len(v) for k, v in sets.items()}, file=sys.stderr)

if __name__ == '__main__':
    # Optional second argument: another output root (to check that two runs are byte-identical).
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
