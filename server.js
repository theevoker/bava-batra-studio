const http=require('node:http'),fs=require('node:fs')
const files={'/':'index.html','/editor.js':'editor.js','/orbit.js':'node_modules/three/examples/jsm/controls/OrbitControls.js'}
for(const f of ['three.module.js','three.core.js']) files['/'+f]='node_modules/three/build/'+f
http.createServer((req,res)=>{
 const path=files[req.url]
 if(typeof path!=='string')return res.writeHead(404).end()
 fs.readFile(__dirname+'/'+path,(err,data)=>err?res.writeHead(500).end():res.writeHead(200,{'Content-Type':path.endsWith('html')?'text/html; charset=utf-8':'text/javascript'}).end(data))
}).listen(3077,'127.0.0.1',()=>console.log('http://127.0.0.1:3077'))
