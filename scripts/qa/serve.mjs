// Local QA only: synthetic records in an in-memory SQLite database. Never binds D1 production.
import http from 'node:http';
import {app} from '../../tests/helpers/app.mjs';
import worker from '../../worker.js';
const instance=await app();
const server=http.createServer(async(req,res)=>{
 try{
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const body=chunks.length?Buffer.concat(chunks):undefined;
  const headers=new Headers();for(const [k,v]of Object.entries(req.headers))if(v)headers.set(k,Array.isArray(v)?v.join(','):v);
  const request=new Request('http://localhost:8787'+req.url,{method:req.method,headers,body,duplex:'half'});
  const response=await worker.fetch(request,instance.env,{waitUntil:p=>p.catch(console.error)});
  for(const [k,v]of response.headers)if(k!=='set-cookie')res.setHeader(k,v);
  if(response.headers.getSetCookie().length)res.setHeader('Set-Cookie',response.headers.getSetCookie());
  res.writeHead(response.status);res.end(Buffer.from(await response.arrayBuffer()));
 }catch(error){console.error(error);res.writeHead(500);res.end('QA server error');}
});
server.listen(8787,'0.0.0.0',()=>console.log('Local synthetic QA: http://localhost:8787 (owner PIN 987654)'));
