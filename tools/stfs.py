"""Unpack STFS (LIVE/PIRS/CON) package. usage: stfs.py pkg outdir"""
import os, struct, sys

d = open(sys.argv[1], 'rb').read()
out = os.path.abspath(sys.argv[2])
hdr = (struct.unpack('>I', d[0x340:0x344])[0] + 0xFFF) & ~0xFFF
vd = d[0x379:0x39D]
print('magic', d[:4], 'len', len(d), 'ctype', d[0x344:0x348].hex(), 'title', d[0x360:0x364].hex())
print('name', d[0x411:0x491].decode('utf-16-be', 'replace').strip('\0'), '| voldesc', vd.hex(), 'hdr', hex(hdr))
single = vd[2] & 1          # read-only format: one hash table per level
step = 1 if single else 2
ft_count = struct.unpack('<H', vd[3:5])[0]
ft_block = int.from_bytes(vd[5:8], 'little')


def data_off(b):
    n = b
    n += (b // 170 + 1) * step
    if b >= 170:
        n += (b // 28900 + 1) * step
    if b >= 28900:
        n += step
    return hdr + n * 0x1000


def next_block(b):
    # hash table sits right before first data block of its group
    t = data_off(b - b % 170) - step * 0x1000
    e = d[t + (b % 170) * 24:][:24]
    return int.from_bytes(e[21:24], 'big')


ents = []
b = ft_block
for _ in range(ft_count):
    blk = d[data_off(b):data_off(b) + 0x1000]
    for i in range(0, 0x1000, 64):
        e = blk[i:i + 64]
        if not e[0]:
            continue
        fl = e[40]
        ents.append((e[:fl & 63].decode('latin1'), fl, int.from_bytes(e[41:44], 'little'),
                     int.from_bytes(e[47:50], 'little'), struct.unpack('>h', e[50:52])[0],
                     struct.unpack('>I', e[52:56])[0]))
    b = next_block(b)


def path(i):
    n, _, _, _, p, _ = ents[i]
    return (path(p) + '/' if p >= 0 else '') + n


for i, (n, fl, cnt, start, par, size) in enumerate(ents):
    p = os.path.abspath(os.path.join(out, path(i)))
    assert p.startswith(out + os.sep), p
    if fl & 0x80:
        os.makedirs(p, exist_ok=True)
        continue
    os.makedirs(os.path.dirname(p), exist_ok=True)
    buf = bytearray()
    b = start
    left = size
    while left > 0:
        o = data_off(b)
        buf += d[o:o + min(left, 0x1000)]
        left -= 0x1000
        b = b + 1 if fl & 0x40 else next_block(b)
    open(p, 'wb').write(buf)
    print(f'{size:10d} {"C" if fl & 0x40 else "-"} {path(i)}  {bytes(buf[:8]).hex()}')
