import {readFileSync as read,writeFileSync as write,readdirSync,mkdirSync,existsSync,copyFileSync} from 'node:fs'
import {extname} from 'node:path'
const files={}
const types={'.webmanifest':'application/manifest+json','.png':'image/png','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.zip':'application/zip','.ttf':'font/ttf','.txt':'text/plain'}
for (const path of readdirSync('web',{recursive:true,withFileTypes:true})){
 if(!path.isFile())continue
 const name=(path.parentPath+'/'+path.name).slice(3)
 if(!types[extname(name)])throw Error(name)
 files[name]=[types[extname(name)],read('web'+name).toString('base64')]
}
// Reuse the map's reference points and distance calculation without SVG paths.
const {provinces}=await import('./web/provinces.js')
const geo='const provinces='+JSON.stringify(provinces.map(({name,point,districts})=>({name,point,districts})))+';\n'+read('web/geo.js','utf8').replace(/^(import |export \{).*$/gm,'')
const main=geo+'\n'+read('worker/alerts.js','utf8')+'\n'+read('worker/community.js','utf8')+'\n'+read('worker/server.js','utf8').replace("import {key} from '../web/matcher.js'",read('web/matcher.js','utf8'))
mkdirSync('dist/server',{recursive:true})
if(existsSync('.openai/hosting.json')){
 mkdirSync('dist/.openai',{recursive:true})
 copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
}
write('dist/server/index.js','const assets='+JSON.stringify(files)+';\n'+main)

