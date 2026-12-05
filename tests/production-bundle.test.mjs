import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {build} from 'esbuild';
test('Production entry bundles without staging fixture dependencies',async()=>{
 const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.ok(!source.includes('staging-fixtures.js'));assert.ok(!source.includes('TEST_SEED'));
 assert.equal(existsSync(new URL('../staging-worker.js',import.meta.url)),false);
 const result=await build({entryPoints:[new URL('../worker.js',import.meta.url).pathname],bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',metafile:true});
 assert.ok(result.outputFiles.length);assert.ok(!Object.keys(result.metafile.inputs).some(x=>/fixtures|staging-worker/.test(x)));
});
