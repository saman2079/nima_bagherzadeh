#!/usr/bin/env python3
"""Shrink a glTF binary without any external tool (no network needed).

- de-duplicates identical meshes (same shape at different places share one copy, placed by node translation)
- drops UVs (the materials have no textures)
- merges vertices of over-tessellated small objects (grid clustering)
- quantizes positions (uint16 + per-node scale/translation), normals (int8), UVs (uint16) -> KHR_mesh_quantization
- 16-bit indices where possible

Usage: python3 scripts/optimize-glb.py in.glb out.glb
"""
import hashlib, json, struct, sys
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
d = open(src, "rb").read()
jl = struct.unpack("<I", d[12:16])[0]
j = json.loads(d[20:20 + jl])
bin_ = d[20 + jl + 8:]
acc, bvs = j["accessors"], j["bufferViews"]
CT = {5120: "i1", 5121: "u1", 5122: "i2", 5123: "u2", 5125: "u4", 5126: "f4"}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read(ai):
    a = acc[ai]
    v = bvs[a["bufferView"]]
    n = NC[a["type"]]
    dt = np.dtype(CT[a["componentType"]])
    off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = v.get("byteStride")
    if stride and stride != dt.itemsize * n:
        raw = np.frombuffer(bin_, dtype=np.uint8, count=a["count"] * stride, offset=off).reshape(a["count"], stride)
        return np.frombuffer(raw[:, : dt.itemsize * n].tobytes(), dtype=dt).reshape(a["count"], n)
    arr = np.frombuffer(bin_, dtype=dt, count=a["count"] * n, offset=off)
    return arr.reshape(-1, n) if n > 1 else arr


new_bin = bytearray()
new_bvs, new_acc = [], []


def add_view(data: bytes, target, stride=None):
    while len(new_bin) % 4:
        new_bin.append(0)
    bv = {"buffer": 0, "byteOffset": len(new_bin), "byteLength": len(data), "target": target}
    if stride:
        bv["byteStride"] = stride
    new_bin.extend(data)
    new_bvs.append(bv)
    return len(new_bvs) - 1


def add_acc(view, ctype, count, typ, **kw):
    a = {"bufferView": view, "componentType": ctype, "count": count, "type": typ, **kw}
    new_acc.append(a)
    return len(new_acc) - 1


cache = {}  # key -> (new mesh index)
new_meshes = []
mesh_shift = {}  # old mesh index -> (new mesh index, translation, scale)
saved_total = 0

for ni, n in enumerate(j["nodes"]):
    if "mesh" not in n:
        continue
    om = j["meshes"][n["mesh"]]
    parts = []
    mins, maxs = None, None
    prims = []
    for p in om["primitives"]:
        pos = read(p["attributes"]["POSITION"]).astype(np.float64)
        prims.append((p, pos))
        mn, mx = pos.min(0), pos.max(0)
        mins = mn if mins is None else np.minimum(mins, mn)
        maxs = mx if maxs is None else np.maximum(maxs, mx)
    ext = float((maxs - mins).max()) or 1.0
    scale = max(0.1, np.ceil(ext / 65535.0 * 10) / 10)  # mm; a coarse grid so equal shapes quantize equally
    sig = hashlib.sha1()
    built = []
    for p, pos in prims:
        at = p["attributes"]
        nn = read(at["NORMAL"]).astype(np.float64) if "NORMAL" in at else None
        idx = read(p["indices"]).astype(np.int64).reshape(-1) if "indices" in p else None
        if idx is not None and len(pos) > 4000 and ext < 800 and p.get("mode", 4) == 4:
            cell = ext / 40.0
            cells = np.floor((pos - mins) / cell).astype(np.int64)
            _, first, inv = np.unique(cells, axis=0, return_index=True, return_inverse=True)
            inv = inv.reshape(-1)
            k = len(first)
            cnt = np.bincount(inv, minlength=k).astype(np.float64)[:, None]
            npos = np.zeros((k, 3)); np.add.at(npos, inv, pos); pos = npos / cnt
            if nn is not None:
                nsum = np.zeros((k, 3)); np.add.at(nsum, inv, nn); nn = nsum
            idx = inv[idx].reshape(-1, 3)
            keep = (idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])
            idx = idx[keep].reshape(-1)
        q = np.rint((pos - mins) / scale).astype(np.uint16)
        pad = np.zeros((len(q), 4), dtype=np.uint16)
        pad[:, :3] = q
        pos_b = pad.tobytes()
        pmin, pmax = q.min(0).astype(int).tolist(), q.max(0).astype(int).tolist()
        nrm_b = uv_b = None
        if nn is not None:
            nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
            qn = np.zeros((len(nn), 4), dtype=np.int8)
            qn[:, :3] = np.rint(nn * 127).astype(np.int8)
            nrm_b = qn.tobytes()
        uv_mode = None
        if idx is not None:
            idx_b = idx.astype(np.uint16).tobytes() if len(pos) < 65535 else idx.tobytes()
        else:
            idx_b = None
        for b in (pos_b, nrm_b, uv_b, idx_b):
            sig.update(b or b"-")
        sig.update(str(p.get("material")).encode() + str(uv_mode).encode())
        built.append((p, len(pos), pos_b, nrm_b, uv_b, uv_mode, idx_b, idx, pmin, pmax))
    key = sig.hexdigest()
    if key not in cache:
        prim_out = []
        for p, count, pos_b, nrm_b, uv_b, uv_mode, idx_b, idx, pmin, pmax in built:
            attrs = {}
            attrs["POSITION"] = add_acc(add_view(pos_b, 34962, 8), 5123, count, "VEC3", min=pmin, max=pmax)
            if nrm_b is not None:
                attrs["NORMAL"] = add_acc(add_view(nrm_b, 34962, 4), 5120, count, "VEC3", normalized=True)
            if uv_b is not None:
                if uv_mode == "u16":
                    attrs["TEXCOORD_0"] = add_acc(add_view(uv_b, 34962, 4), 5123, count, "VEC2", normalized=True)
                else:
                    attrs["TEXCOORD_0"] = add_acc(add_view(uv_b, 34962, 8), 5126, count, "VEC2")
            out = {"attributes": attrs}
            if "material" in p:
                out["material"] = p["material"]
            if "mode" in p:
                out["mode"] = p["mode"]
            if idx_b is not None:
                ct = 5123 if count < 65535 else 5125
                out["indices"] = add_acc(add_view(idx_b, 34963), ct, len(idx), "SCALAR")
            prim_out.append(out)
        new_meshes.append({"primitives": prim_out})
        cache[key] = len(new_meshes) - 1
    n["mesh"] = cache[key]
    t = np.array(n.get("translation", [0, 0, 0]), dtype=np.float64)
    n["translation"] = (t + mins).tolist()
    s0 = n.get("scale", [1, 1, 1])
    n["scale"] = [s0[0] * scale, s0[1] * scale, s0[2] * scale]

j["meshes"] = new_meshes
j["accessors"] = new_acc
j["bufferViews"] = new_bvs
j["buffers"] = [{"byteLength": len(new_bin)}]
j["extensionsUsed"] = sorted(set(j.get("extensionsUsed", []) + ["KHR_mesh_quantization"]))
j["extensionsRequired"] = sorted(set(j.get("extensionsRequired", []) + ["KHR_mesh_quantization"]))

js = json.dumps(j, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
body = bytes(new_bin) + b"\0" * (-len(new_bin) % 4)
out = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(body))
out += struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(body), b"BIN\0") + body
open(dst, "wb").write(out)
print(f"{len(d)/1e6:.2f} MB -> {len(out)/1e6:.2f} MB, meshes {len(new_meshes)} (unique)")
