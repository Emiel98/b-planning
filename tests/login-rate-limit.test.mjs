import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const start=source.indexOf("  if(path==='/login'&&request.method==='POST'){");
const route=source.slice(start,source.indexOf("\n  }",start)+4);
test('Login rejects foreign origins before processing credentials',()=>{
 assert.ok(route.indexOf("request.headers.get('Origin')!==url.origin")>=0);
 assert.ok(route.indexOf("request.headers.get('Origin')!==url.origin")<route.indexOf('request.formData()'));
});
test('Login counts rejected credentials including device mismatch',()=>{
 assert.equal((route.match(/return fail\(/g)||[]).length,7);
 assert.match(route,/auth_attempts\.count\+1/);
 assert.match(route,/DELETE FROM auth_attempts/);
 assert.equal((route.match(/return loginPage\(/g)||[]).length,2);
});
