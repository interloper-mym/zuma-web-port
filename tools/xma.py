"""Decode XMA1 RIFF to raw s16 via Blender's avcodec-60. usage: xma.py indir outdir"""
import ctypes as C,os,sys,glob,struct,json
D=os.environ.get("FFMPEG_DIR",r"C:\Program Files\Blender Foundation\Blender 4.0\blender.shared");os.add_dll_directory(D)
av=C.CDLL(D+r"\avcodec-60.dll");au=C.CDLL(D+r"\avutil-58.dll")
P=C.c_void_p
for l,n,r,a in((av,'avcodec_find_decoder_by_name',P,[C.c_char_p]),(av,'avcodec_alloc_context3',P,[P]),(av,'avcodec_open2',C.c_int,[P,P,P]),(av,'av_packet_alloc',P,[]),(av,'avcodec_send_packet',C.c_int,[P,P]),(av,'avcodec_receive_frame',C.c_int,[P,P]),(au,'av_frame_alloc',P,[]),(au,'av_opt_set_int',C.c_int,[P,C.c_char_p,C.c_int64,C.c_int]),(au,'av_mallocz',P,[C.c_size_t]),(av,'av_new_packet',C.c_int,[P,C.c_int]),(av,'av_packet_unref',None,[P]),(au,'av_opt_get',C.c_int,[P,C.c_char_p,C.c_int,P]),(av,'avcodec_parameters_alloc',P,[]),(av,'avcodec_parameters_to_context',C.c_int,[P,P])):
    f=getattr(l,n);f.restype=r;f.argtypes=a
def dec(fmt,data):
    # WAVEFORMAT XMA1: tag,bits,enc,largest,nstreams,loops,ver ; stream: bytesps,rate,loopstart,loopend,subframe,ch,mask
    ch=fmt[12+17];rate=struct.unpack('<I',fmt[16:20])[0]
    par=av.avcodec_parameters_alloc()
    # AVCodecParameters v60: codec_type,codec_id,tag, extradata ptr(@16), size(@24), format, bit_rate(@32) ...
    dc=av.avcodec_find_decoder_by_name(b'xma1');cid=C.c_int.from_address(dc+20).value
    fmt=fmt[4:];ex=au.av_mallocz(len(fmt)+64);C.memmove(ex,fmt,len(fmt))
    C.c_int.from_address(par).value=1;C.c_int.from_address(par+4).value=cid;C.c_void_p.from_address(par+16).value=ex;C.c_int.from_address(par+24).value=len(fmt)
    x=av.avcodec_alloc_context3(dc);r=av.avcodec_parameters_to_context(x,par);assert r>=0,r
    au.av_opt_set_int(x,b'ar',rate,0);au.av_opt_set_int(x,b'ac',ch,0)
    for o in(b'ch_layout',):
        au.av_opt_set.argtypes=[P,C.c_char_p,C.c_char_p,C.c_int];au.av_opt_set(x,o,b'mono' if ch==1 else b'stereo',0)
    r=av.avcodec_open2(x,dc,None);assert r>=0,('open',r)
    pk=av.av_packet_alloc();fr=au.av_frame_alloc();out=[bytearray()for _ in range(ch)]
    def drain():
        while av.avcodec_receive_frame(x,fr)>=0:
            n=C.c_int.from_address(fr+112).value;ed=C.c_void_p.from_address(fr+96).value
            for c in range(ch):out[c]+=C.string_at(C.c_void_p.from_address(ed+8*c).value,n*4)
    for i in range(0,len(data),2048):
        b=data[i:i+2048];av.av_new_packet(pk,len(b));C.memmove(C.c_void_p.from_address(pk+24).value,b,len(b));av.avcodec_send_packet(x,pk);drain();av.av_packet_unref(pk)
    av.avcodec_send_packet(x,None);drain()
    fl=[struct.unpack('<%df'%(len(o)//4),o)for o in out];n=len(fl[0])
    pcm=[max(-32768,min(32767,round(fl[c][i]*32767)))for i in range(n)for c in range(ch)]
    return ch,rate,n,struct.pack('<%dh'%len(pcm),*pcm)
idx={}
for f in sorted(glob.glob(sys.argv[1]+'/*.xma')):
    d=open(f,'rb').read();o=12;fmt=data=None
    while o+8<=len(d):
        t,s=d[o:o+4],struct.unpack('<I',d[o+4:o+8])[0]
        if t==b'fmt ':fmt=d[o+8:o+8+s]
        if t==b'data':data=d[o+8:o+8+s]
        o+=8+s
    n=os.path.basename(f)[:-4];ch,r,k,p=dec(fmt,data);pk=max(abs(x)for x in struct.unpack('<%dh'%(len(p)//2),p))if p else 0
    open(sys.argv[2]+'/'+n+'.pcm','wb').write(p);idx[n]=[ch,r,k,len(data)];print(n,'ch',ch,'rate',r,'frames',k,'sec %.2f'%(k/r),'peak',pk,'loop',fmt[20:28].hex(),fmt[8:12].hex())
json.dump(idx,open(sys.argv[2]+'/index.json','w'))
