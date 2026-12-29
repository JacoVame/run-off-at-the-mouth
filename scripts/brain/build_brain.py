#!/usr/bin/env python3
"""Leggi brain (specs LEGGI3, LEGGI4): build the brain asset and the neuron positions from BodyParts3D.

Inputs (downloaded by hand from https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html, checked by sha256):
  partof_BP3D_4.0_obj_99.zip, partof_element_parts.txt (element files and FMA preferred names of each compound)
Outputs:
  public/brain/cervello.bin   lines of the brain (format below), fetched by src/scripts/leggi3d.ts
  src/data/brain-cells.json   ordered neuron positions inside the brain, imported by the page script

Steps (measured on the trial, see the spec): group the element files of «brain» (FMA50801) by region, decimate each
region to a face count proportional to its area, mark the faces on the outer surface (a ray escapes every region),
keep the outer edges (wire) and the borders of each region's outer patch as smooth polylines (fine and coarse).
LEGGI4: voxelise the union (1 mm), close its folds (hull), mesh the hull and give each face the lobe of the nearest
atlas surface (votes smoothed over the mesh, islands absorbed); the sulci are the centre lines of the concave strips of
the unclosed surface; the neurons sit at voxels deep enough in the hull, in farthest-point order.

Binary format, little-endian: b'BRN3', uint32 header length, header JSON (UTF-8, padded with spaces to a multiple of 4),
then the vertices as three planes (all x, all y, all z) of int16 deltas (each value minus the previous one in its plane,
wrapping at 16 bits; world = q * radius / 32767), the uint8 region of each vertex (nv, padded to an even length), and
for each set named in the header, in its order, its vertex indices (pairs, flattened) as uint16 deltas wrapping at 16
bits. Then (LEGGI4, counts in the header) the hull: vertex planes (int16 deltas), faces (uint16 deltas, flattened) and one
lobe per face (uint8, padded to an even length); the sulci: point planes (int16 deltas), three planes of outward normals
(int8, padded to an even length) and the number of points of each line (uint16).

Usage: python3 scripts/brain/build_brain.py <folder with the two inputs>
"""
import collections, hashlib, io, json, os, struct, sys, zipfile
import numpy as np, trimesh, fast_simplification, networkx as nx
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import measure, morphology

SHA = {
    'partof_BP3D_4.0_obj_99.zip': '1fba9424c85fafa28ccebf939fd4a6b36cce216f51ae5936f790b0419cccee11',
    'partof_element_parts.txt': '3f5f6df1028eb122b30de77c711597b6bb8e5541658e5985859fd228adbf88ea',
}
BRAIN = 'FMA50801'
FACES = 12000            # «C2», medium density (author 2026-12-28)
RADIUS = 200.0           # world units of the brain's largest half-extent (the sphere's radius in leggi3d.ts)
YAW = 105.0              # degrees: front-left three-quarter view at the page's default azimuth
CELLS = 600              # neuron positions stored (the page uses the first n, one per article)
CELL_DEPTH = 26.0        # world units between a neuron's centre and the hull: its dendrites stay inside
SEED = 20261229
# The first positions are those of the trial the author approved on 2026-12-29 («I neuroni sono perfetti»).
CELLS_FIRST = [
    (-49.0, -93.3, -80.7), (-55.9, 55.2, 90.9), (76.4, 64.3, 107.4), (-105.1, -58.9, 64.8), (37.3, -81.2, 57.1), (-112.5, 68.6, -30.1),
    (34.8, 90.2, -44.3), (138.8, -24.3, 63.1), (-65.3, 4.1, -99.6), (-147.5, -82.4, -30.9), (-32.2, -76.7, 138.2)]
PAD = 16                 # voxels (1 mm) around the brain
CLOSE = 7.0              # mm: folds narrower than twice this are closed in the hull
HULL_FACES = 2400
SULCUS = (0.07, 9.0, 14) # curvature threshold (1/mm), depth under the hull (mm), minimum length (voxels)
OUTER = {0, 1, 2, 3, 5, 6, 7}  # lobes seen on the outside: no insula, diencephalon, white matter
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

def planes(a, t='<u2'):
    """int16 deltas along each column, wrapping, column after column."""
    return (np.diff(np.asarray(a, np.int64).T, axis=1, prepend=0) & 0xFFFF).astype(t).tobytes()

def even(b): return b + b'\0' * (len(b) % 2)

def voxels(raw, rng):
    """The union of the meshes as a filled 1 mm voxel mask, and the world position of voxel (0, 0, 0)."""
    V = np.concatenate([m.vertices for _, m in raw]); lo = V.min(0) - PAD
    B = np.zeros(np.ceil(V.max(0) - V.min(0)).astype(int) + 2 * PAD, bool)
    for _, m in raw:
        n = np.ceil(m.area_faces * 8).astype(int) + 2
        B[tuple(np.floor(on_faces(m, np.repeat(np.arange(len(n)), n), rng) - lo).astype(int).T)] = True
    B = ndi.binary_fill_holes(B)
    for ax in range(3):  # cavities open to the outside through a leak: closed slice by slice
        for k in range(B.shape[ax]):
            sl = [slice(None)] * 3; sl[ax] = k; B[tuple(sl)] = ndi.binary_fill_holes(B[tuple(sl)])
    return B, lo

def on_faces(m, i, rng):
    u = rng.random((len(i), 2)); k = u.sum(1) > 1; u[k] = 1 - u[k]; T = m.vertices[m.faces[i]]
    return T[:, 0] + u[:, :1] * (T[:, 1] - T[:, 0]) + u[:, 1:] * (T[:, 2] - T[:, 0])

def hull_mesh(E, lo, raw, rng):
    """Mesh of the closed volume, with the lobe of the nearest atlas surface on each face."""
    v, f, _, _ = measure.marching_cubes(ndi.gaussian_filter(E.astype(float), 1.6), 0.5)
    v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int64), target_reduction=1 - HULL_FACES / len(f))
    m = trimesh.Trimesh(v, f, process=True); m = max(m.split(only_watertight=False), key=lambda x: len(x.faces)); trimesh.repair.fix_normals(m)
    if m.volume < 0: m.invert()
    P, L = [], []
    for n, r in raw:
        lobe = LOBE.get(base_name(n))
        if lobe not in OUTER: continue
        a = r.area_faces; i = rng.choice(len(a), int(r.area * 2) + 10, p=a / a.sum()); P.append(on_faces(r, i, rng)); L.append(np.full(len(i), lobe))
    P, L = np.concatenate(P), np.concatenate(L); C = m.triangles_center + lo + 0.5
    d, i = cKDTree(P).query(C, k=25); w = np.zeros((len(C), 10)); adj = m.face_adjacency
    for k in range(25): np.add.at(w, (np.arange(len(C)), L[i[:, k]]), 1 / (d[:, k] + 1))
    for _ in range(4):
        z = w.copy(); np.add.at(z, adj[:, 0], w[adj[:, 1]]); np.add.at(z, adj[:, 1], w[adj[:, 0]]); w = z / z.sum(1, keepdims=True)
    lab = w.argmax(1); near = collections.defaultdict(list)
    for a, b in adj: near[a].append(b); near[b].append(a)
    for _ in range(3):  # patches under 1.2% of the faces join the lobe around them
        G = nx.Graph(); G.add_nodes_from(range(len(lab))); G.add_edges_from((a, b) for a, b in adj if lab[a] == lab[b])
        for comp in list(nx.connected_components(G)):
            o = [lab[y] for x in comp for y in near[x] if y not in comp]
            if len(comp) < 0.012 * len(lab) and o: lab[sorted(comp)] = np.bincount(o).argmax()
    return np.asarray(m.vertices) + lo + 0.5, np.asarray(m.faces), lab

def sulci_lines(B, E, lo):
    """Centre lines of the concave strips of the brain's surface: [(points mm, outward normals)]."""
    dist = lambda M: ndi.distance_transform_edt(M) - ndi.distance_transform_edt(~M)
    sd, sb = ndi.gaussian_filter(dist(E), 1.2), ndi.gaussian_filter(dist(B), 1.3)
    g = np.stack(np.gradient(sb), -1); g /= np.linalg.norm(g, axis=-1, keepdims=True) + 1e-6
    curv = sum(np.gradient(g[..., k], axis=k) for k in range(3)); th, depth, minlen = SULCUS
    band = ndi.binary_closing((np.abs(sb) < 1.3) & (curv > th) & (sd < depth))
    lab, n = ndi.label(band); band = np.isin(lab, np.nonzero(np.bincount(lab.ravel()) > 40)[0][1:])
    P = np.argwhere(morphology.skeletonize(band) > 0); idx = {tuple(p): j for j, p in enumerate(P)}
    off = [(a, b, c) for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) if (a, b, c) > (0, 0, 0)]
    G = nx.Graph(); G.add_nodes_from(range(len(P)))
    for j, p in enumerate(P):
        for o in off:
            k = idx.get((p[0] + o[0], p[1] + o[1], p[2] + o[2]))
            if k is not None: G.add_edge(j, k, w=float(np.linalg.norm(o)))
    H = nx.minimum_spanning_tree(G, weight='w')
    def chains():
        seen, out = set(), []
        for a in [n for n in H if H.degree(n) != 2]:
            for b in sorted(H[a]):
                if (a, b) in seen: continue
                path = [a, b]
                while H.degree(path[-1]) == 2: path.append(next(x for x in H[path[-1]] if x != path[-2]))
                seen |= {(path[0], path[1]), (path[-1], path[-2])}; out.append(path)
        return out
    for _ in range(4):  # prune the short side branches of the skeleton
        cut = 0
        for p in chains():
            a, b = H.degree(p[0]), H.degree(p[-1])
            if (a == 1) != (b == 1) and len(p) < 6: H.remove_nodes_from(p[:-1] if a == 1 else p[1:]); cut += 1
        if not cut: break
    grad, out = np.stack(np.gradient(sd), -1), []
    for p in chains():
        if len(p) < minlen: continue
        L = P[p].astype(float)
        for _ in range(6): L[1:-1] = 0.25 * L[:-2] + 0.5 * L[1:-1] + 0.25 * L[2:]
        L = dp(L, 0.35); n = -np.stack([ndi.map_coordinates(grad[..., k], L.T, order=1) for k in range(3)], -1)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; out.append((L + 0.6 * n + lo + 0.5, n))
    return out

def cell_order(E, lo, world, depth_mm, rng):
    """CELLS positions inside the hull: the approved first ones, then always the voxel farthest from those taken."""
    C = np.argwhere(ndi.distance_transform_edt(E) >= depth_mm); C = C[rng.choice(len(C), 30000, replace=False)]
    W = np.round(world(C + lo + 0.5), 1); out = [np.array(p) for p in CELLS_FIRST]
    d = np.min([np.linalg.norm(W - p, axis=1) for p in out], axis=0)
    while len(out) < CELLS:
        k = int(d.argmax()); out.append(W[k]); d = np.minimum(d, np.linalg.norm(W - W[k], axis=1))
    return np.array(out)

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
    # LEGGI4: the outer shape, its lobes and sulci, and the neurons' places.
    rng = np.random.default_rng(SEED); B, lo = voxels(raw, rng)
    E = B | (ndi.distance_transform_edt(ndi.distance_transform_edt(~B) <= CLOSE) > CLOSE)
    hv, hf, hl = hull_mesh(E, lo, raw, rng); lines = sulci_lines(B, E, lo)
    sp, sn = np.concatenate([a for a, _ in lines]), np.concatenate([b for _, b in lines]) @ Rz.T
    cells = cell_order(E, lo, world, CELL_DEPTH / RADIUS * scale, rng)
    quant = lambda P: np.clip(np.round(world(P) / RADIUS * 32767), -32767, 32767).astype(int)
    hq = quant(hv); reach = round(float(np.linalg.norm(np.concatenate([q.astype(int), hq]), axis=1).max()) * RADIUS / 32767, 1)
    volume = round(float(E.sum()) * (RADIUS / scale) ** 3)  # hull, world units³
    more = planes(hq) + planes(hf.reshape(-1, 1)) + even(bytes(hl.tolist())) + planes(quant(sp))
    more += even(np.round(sn * 127).astype('i1').T.tobytes()) + np.array([len(a) for a, _ in lines], '<u2').tobytes()
    print('hull', len(hv), 'vertices', len(hf), 'faces, per lobe', np.bincount(hl, minlength=10).tolist(), '; sulci', len(lines), 'lines', len(sp), 'points', file=sys.stderr)
    header = {'format': 'BRN3', 'source': 'BodyParts3D 4.0, PART-OF tree, partof_BP3D_4.0_obj_99.zip',
              'attribution': 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International',
              'licence': 'https://creativecommons.org/licenses/by/4.0/', 'changes': 'simplified; outer shape and sulci derived (specs LEGGI3, LEGGI4)',
              'radius': RADIUS, 'yaw': YAW, 'nv': len(verts), 'regions': header_regions,
              'sets': [[k, len(sets[k])] for k in ('wire', 'fine', 'coarse')],
              'hull': [len(hv), len(hf)], 'sulci': [len(sp), len(lines)]}
    hb = json.dumps(header, ensure_ascii=False, separators=(',', ':')).encode('utf-8'); hb += b' ' * (-len(hb) % 4)
    out = b'BRN3' + struct.pack('<I', len(hb)) + hb + encode(q, vreg, [sets[k] for k in ('wire', 'fine', 'coarse')]) + more
    for d in ('public/brain', 'src/data'): os.makedirs(os.path.join(root, d), exist_ok=True)
    open(os.path.join(root, 'public/brain/cervello.bin'), 'wb').write(out)
    with open(os.path.join(root, 'src/data/brain-cells.json'), 'w') as f:
        json.dump({'source': header['attribution'], 'radius': RADIUS, 'reach': reach, 'volume': volume, 'points': np.round(cells).astype(int).tolist()}, f, separators=(',', ':')); f.write('\n')
    print('cervello.bin', len(out), 'bytes,', len(verts), 'vertices,', {k: len(v) for k, v in sets.items()}, file=sys.stderr)

if __name__ == '__main__':
    # Optional second argument: another output root (to check that two runs are byte-identical).
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
