"""Moves the index of an .mp4 in front of its pictures, so that a browser can start it at once: python scripts/faststart.py in.mp4 out.mp4"""
import struct, sys
d = open(sys.argv[1], "rb").read(); at = 0; boxes = []
while at < len(d):
    n, kind = struct.unpack(">I4s", d[at:at + 8]); n = struct.unpack(">Q", d[at + 8:at + 16])[0] if n == 1 else n or len(d) - at; boxes.append((kind, d[at:at + n])); at += n
order = [k for k, _ in boxes]; moov = bytearray(dict(boxes)[b"moov"])
if order.index(b"moov") > order.index(b"mdat"):
    for kind, size, code in ((b"stco", 4, ">I"), (b"co64", 8, ">Q")):
        i = moov.find(kind)
        while i >= 0:
            count = struct.unpack(">I", moov[i + 8:i + 12])[0]
            for k in range(count): p = i + 12 + k * size; moov[p:p + size] = struct.pack(code, struct.unpack(code, moov[p:p + size])[0] + len(moov))
            i = moov.find(kind, i + 12 + count * size)
    rest = [b for k, b in boxes if k not in (b"moov", b"ftyp")]; d = dict(boxes)[b"ftyp"] + bytes(moov) + b"".join(rest)
open(sys.argv[2], "wb").write(d)
