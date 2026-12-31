import struct,sys,os
d=open(sys.argv[1],'rb').read();o_=os.path.abspath(sys.argv[2])
m,hs,ds,n=struct.unpack('>4sIII',d[:16])
for i in range(n):
    t,o,s,nm=struct.unpack('>4sIII',d[16+i*16:32+i*16]);e=d.index(b'\0',12+nm);p=os.path.abspath(os.path.join(o_,d[12+nm:e].decode().replace('\\','/')))
    assert p.startswith(o_+os.sep);os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(d[12+o:12+o+s])
