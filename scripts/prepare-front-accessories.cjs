// Reuse the existing accessory's painted tail to cover the front pose's far scarf tail.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const dir=path.resolve(__dirname,'../assets/wardrobe/items');
const artwork=require(path.join(dir,'fitted-lottie-art.json'));
(async()=>{
  const result={};
  for(const id of ['scarf-berry','scarf-lavender']){
    const bytes=Buffer.from(artwork[id].p.split(',')[1],'base64');
    const png=await sharp(bytes).extract({left:218,top:318,width:64,height:75}).png().toBuffer();
    result[id]={w:64,h:75,p:'data:image/png;base64,'+png.toString('base64')};
  }
  fs.writeFileSync(path.join(dir,'front-scarf-tails.json'),JSON.stringify(result));
})();
