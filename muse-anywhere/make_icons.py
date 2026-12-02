#!/usr/bin/env python3
"""Draws Muse's toolbar icons (a white four-point star on Muse's violet rounded square) as PNG, standard library only."""
import os, struct, zlib
HERE = os.path.dirname(os.path.abspath(__file__))
def png(path, size, ss=4):
    N = size * ss; bg = (0x5a, 0x45, 0xe8); rows = []
    r = 0.22 * N
    for py in range(size):
        row = bytearray([0])
        for px in range(size):
            acc = [0, 0, 0, 0]
            for sy in range(ss):
                for sx in range(ss):
                    x = px * ss + sx + .5; y = py * ss + sy + .5
                    # rounded square
                    dx = max(r - x, 0, x - (N - r)); dy = max(r - y, 0, y - (N - r))
                    if dx * dx + dy * dy > r * r: continue
                    u = (x - N / 2) / (N * .34); v = (y - N / 2) / (N * .34)
                    star = abs(u) ** .5 + abs(v) ** .5 <= 1      # an astroid: Muse's ✦
                    c = (255, 255, 255) if star else bg
                    acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]; acc[3] += 255
            n = ss * ss; a = acc[3] / n
            if acc[3]: row += bytes([round(acc[0] / (acc[3] / 255)), round(acc[1] / (acc[3] / 255)), round(acc[2] / (acc[3] / 255)), round(a)])
            else: row += bytes([0, 0, 0, 0])
        rows.append(bytes(row))
    raw = b''.join(rows)
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    open(path, 'wb').write(data)
for s in (16, 32, 48, 128): png(os.path.join(HERE, 'src', 'icons', 'icon%d.png' % s), s)
print('icons written')
