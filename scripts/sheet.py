"""Contact sheet: python scripts/sheet.py outdir sheet.jpg cols width name1 name2 ..."""
import sys;from PIL import Image,ImageDraw
d,o,c,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);ns=sys.argv[5:]
ims=[]
for n in ns:
    i=Image.open(f"{d}/{n}.png").convert("RGB");i=i.resize((w,round(i.height*w/i.width)));ImageDraw.Draw(i).text((w//2-30,3),n,fill="yellow");ims.append(i)
h=max(i.height for i in ims);r=-(-len(ims)//c);s=Image.new("RGB",(c*w,r*h))
for k,i in enumerate(ims):s.paste(i,(k%c*w,k//c*h))
s.save(o,quality=88)
