"""Draw simple PNG app icons (teal square, amber speech bubble, white dot) with only the stdlib."""
import struct, sys, zlib, os

def png(size, path):
    # Kasuwa look: ink background, lime speech bubble, ink dots (names kept for the drawing code below)
    teal = (17, 17, 17); amber = (214, 241, 90); white = (17, 17, 17)
    cx, cy, r = size * 0.5, size * 0.47, size * 0.27
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            c = teal
            dx, dy = x - cx, y - cy
            # bubble body
            if dx * dx + dy * dy <= r * r:
                c = amber
            # bubble tail (triangle bottom-left)
            tx, ty = x - (cx - r * 0.55), y - (cy + r * 0.55)
            if 0 <= ty <= r * 0.55 and 0 <= tx <= (r * 0.55 - ty) * 0.9:
                c = amber
            # three white dots
            for k in (-1, 0, 1):
                ddx, ddy = x - (cx + k * r * 0.45), y - cy
                if ddx * ddx + ddy * ddy <= (r * 0.11) ** 2:
                    c = white
            row += bytes(c)
        rows.append(bytes(row))
    raw = b"".join(rows)
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
    data += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(data)

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
for s in (192, 512):
    png(s, os.path.join(out, f"icon-{s}.png"))
print("ok")
