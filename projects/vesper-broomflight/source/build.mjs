import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const {outputFiles} = await build({entryPoints:['src/main.js'], bundle:true, write:false, minify:true, target:'es2020', loader:{'.png':'dataurl'}, legalComments:'inline'})
const html=read('src/game.html','utf8').replace('/* STYLE */',()=>read('src/style.css','utf8')).replace('/* CODE */',()=>outputFiles[0].text)
write('../game.html',html+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->')
