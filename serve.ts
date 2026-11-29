import {
  createServer
}
from 'node:http';
import{
  readFileSync,statSync
}
from'node:fs';
import{
  resolve,extname
}
from'node:path';
const root=resolve('game');
createServer((req,res)=>{
  try{
    let p=resolve(root,'.'+decodeURIComponent((req.url||'/').split('?')[0]));
    if(!p.startsWith(root))throw Error();
    if(statSync(p).isDirectory())p+='/index.html';
    res.setHeader('Content-Type',({
      '.html':'text/html','.js':'text/javascript','.css':'text/css'
    }
    )[extname(p)]||'application/octet-stream');
    res.end(readFileSync(p));
  }
  catch{
    res.statusCode=404;
    res.end('Not found')
  }
}
).listen(8080);
