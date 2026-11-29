// The approved sofa Lotties already contain all seated performances. Only the
// existing blanket pose needs a separate shared fallback asset.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
(async () => {
 const file=path.join(root,'assets/animations/study-together-breaks/nap.png');
 const png=await sharp(file).png().toBuffer();
 const {width:w,height:h}=await sharp(png).metadata();
 const nap={id:'nap',w,h,u:'',e:1,p:'data:image/png;base64,'+png.toString('base64')};
 fs.writeFileSync(path.join(root,'assets/animations/pip-original/art.json'),JSON.stringify({nap}));
 console.log('Reused the existing cozy blanket pose; upright artwork is not loaded.');
})();
