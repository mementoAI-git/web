// Builds album-page-rings(-dark).webp from the full album artwork: drops the leather spine and rod,
// adds a strip of the page behind, and mirrors each ring across the seam so it bridges both pages.
// Usage: node scripts/build-album-page-rings.cjs "src/assets/image/HD Album story bg memento.webp" src/assets/image/album-page-rings.webp
const sharp=require("sharp");
const [,, input, output] = process.argv;
const CUT=242, END=1456, B=84, PAPERX=380, H=1024;
(async()=>{
 const {data,info}=await sharp(input).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const SW=info.width; const W=B+(END-CUT);
 const out=Buffer.alloc(W*H*3);
 const get=(x,y,c)=>data[(y*SW+x)*3+c];
 const dark = get(800,500,0) < 128;
 // The tube near the cut still mirrors the leather as a dark lens. A straight tube's shading
 // only changes vertically, so each row takes the tube colour just past the lens tip.
 const lumAt=(x,y)=>0.3*get(x,y,0)+0.59*get(x,y,1)+0.11*get(x,y,2);
 const LENS_CENTRES=[51,150,453,762,866,971];
 const paperRow=y=>{let t=0;for(let x=320;x<360;x++)t+=lumAt(x,y);return t/40;};
 for(const m of LENS_CENTRES) for(let y=m-9;y<=m+9;y++){
   // The lens tip is the rightmost clearly dark pixel; the tube just past it is clean.
   const dark=150;
   let tip=-1; for(let x=264;x>=CUT;x--) if(lumAt(x,y)<dark&&lumAt(x-1,y)<dark){tip=x;break;}
   if(tip<0||tip>=262) continue;
   const src=tip+3;
   for(let x=CUT;x<src;x++) for(let c=0;c<3;c++) data[(y*SW+x)*3+c]=data[(y*SW+src)*3+c];
 }
 for(let y=0;y<H;y++){
  // local paper colour for this row, from clean paper right of the eyelets
  const paper=[0,1,2].map(c=>{let s=0;for(let x=320;x<360;x++)s+=get(x,y,c);return s/40;});
  for(let x=0;x<W;x++){
   const o=(y*W+x)*3;
   if(x>=B){ for(let c=0;c<3;c++) out[o+c]=get(CUT+x-B,y,c); continue; }
   // the page behind: same paper, a touch deeper, shaded where the front page overlaps it
   const d=B-1-x;
   const shade=(dark?0.9:0.965)*(1-(dark?0.35:0.16)*Math.exp(-d/4.5));
   const back=[0,1,2].map(c=>get(PAPERX+x,y,c)*shade);
   // the ring's other half, mirrored across the seam
   const sx=CUT+d;
   let a=0, ring=[0,0,0];
   if(sx<=312){
     ring=[0,1,2].map(c=>get(sx,y,c));
     const diff=Math.max(...[0,1,2].map(c=>Math.abs(ring[c]-paper[c])));
     const t=Math.min(1,Math.max(0,(diff-(dark?9:5))/(dark?22:18)));
     a=t*t*(3-2*t);
     // fade the mirrored patch out before the clean-paper edge
     if(sx>300) a*=Math.max(0,(312-sx)/12);
   }
   for(let c=0;c<3;c++){
     // carry ring shadows as a relative darkening so they sit on the shaded back paper
     const r=ring[c]+(back[c]-paper[c]);
     out[o+c]=Math.round(Math.min(255,Math.max(0,a*ring[c]+(1-a)*back[c])));
   }
  }
 }
 const img=sharp(out,{raw:{width:W,height:H,channels:3}});
 await img.clone().webp({quality:dark?84:90}).toFile(output);
 console.log(W,H,dark?"dark":"light");
})();
