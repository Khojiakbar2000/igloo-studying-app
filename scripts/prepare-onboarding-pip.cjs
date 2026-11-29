const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const source=process.argv[2];if(!source)throw new Error('Pass the generated four-pose sheet path.');
const dir=path.resolve(__dirname,'../assets/animations/pip-original/onboarding');
(async()=>{const meta=await sharp(source).metadata(),cw=meta.width/2,ch=meta.height/2,art={};
for(const[name,col,row]of [['neutral',0,0],['blink',1,0],['wave',0,1],['happy',1,1]]){
 const png=await sharp(source).extract({left:col*cw,top:row*ch,width:cw,height:ch}).png().toBuffer();
 const{data,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});let x0=cw,x1=0,y1=0;
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(data[(y*cw+x)*4+3]>80){y1=Math.max(y1,y);if(y<ch*.46){x0=Math.min(x0,x);x1=Math.max(x1,x);}}
 const scale=310/(x1-x0+1),rw=Math.round(cw*scale),rh=Math.round(ch*scale),x=215-(x0+x1)/2*scale,y=538-y1*scale;
 const resized=await sharp(png).resize(rw,rh).png().toBuffer();
 const canvas=await sharp({create:{width:1000,height:1000,channels:4,background:'#00000000'}}).composite([{input:resized,left:Math.round(250+x),top:Math.round(250+y)}]).png().toBuffer();
 const out=await sharp(canvas).extract({left:250,top:250,width:430,height:541}).png({palette:true,quality:96,effort:9}).toBuffer();
 fs.writeFileSync(path.join(dir,name+'.png'),out);art[name]={id:'onboarding-'+name,w:430,h:541,u:'',p:'data:image/png;base64,'+out.toString('base64'),e:1};console.log(name,'scale',scale.toFixed(3),'baseline',y1);
}
fs.writeFileSync(path.join(dir,'art.json'),JSON.stringify(art));})();
