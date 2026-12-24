import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

// Offline provenance verifier only. No network, deployment, or repository writes.
// Supply exact archived files, the known source, final reviewed source, pinned
// Acorn ESM module, and a new output directory. Reject all hash mismatches.
const [oldJsPath, oldWrapperPath, oldSourcePath, candidateSourcePath, parserPath, outputPath] = process.argv.slice(2);
assert.equal(process.argv.length, 8, 'Usage: node substitute-0930.mjs OLD_JS OLD_WRAPPER OLD_HTML FINAL_HTML ACORN_MJS NEW_OUTPUT_DIR');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const parserHash=sha(fs.readFileSync(parserPath));
assert.equal(parserHash,'7ae995d30aa3613cc5a97642bd65b6fe9416aca8c1f4d2f66bd73b1376360040','exact Acorn 8.19.2 module');
const {parse}=await import(pathToFileURL(path.resolve(parserPath)).href);
const prefix='metstat-ava-20261223-0930';
const oldName='index-Bwt7SrI9.js';
const old=fs.readFileSync(oldJsPath);
const before=old.toString('utf8');
const source=fs.readFileSync(oldSourcePath,'utf8');
const candidate=fs.readFileSync(candidateSourcePath,'utf8');
assert.equal(sha(old),'1c9ba8fba17b7b724324edfea025d91a169a126237fa564c00417ed987a6203e');
assert.deepEqual(Buffer.from(before,'utf8'),old);
assert.equal(sha(source),'95903b33f49f71b70d5c2d808517fb77d3a61dfaa3c54791401eac370c3b2ccd');
assert.equal(sha(candidate),'897fd90da16cc11d04422094709a95d332cefd7f851d4e76aa30c820e32d34de');
assert.equal((candidate.match(/__AVA_PARENT_ORIGIN__/g)||[]).length,1);
const script=candidate.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
const parseJs=s=>parse(s,{ecmaVersion:'latest',sourceType:'module',allowHashBang:true});
const oldAst=parseJs(before);
function literals(ast,expected){
 const hits=[];const stack=[ast];
 while(stack.length){const n=stack.pop();if(!n||typeof n!=='object')continue;
   if(n.type==='Literal'&&typeof n.value==='string'&&n.value===expected)hits.push(n);
   if(n.type==='TemplateLiteral'&&n.expressions.length===0&&n.quasis.length===1&&n.quasis[0].value.cooked===expected)hits.push(n);
   for(const [k,v] of Object.entries(n)) {
     if(k==='start'||k==='end'||k==='loc'||k==='range'||k==='raw'||k==='value'&&n.type==='Literal')continue;
     if(Array.isArray(v))stack.push(...v.filter(x=>x&&typeof x==='object'));
     else if(v&&typeof v==='object')stack.push(v);
   }
 }
 return hits;
}
const hits=literals(oldAst,source);assert.equal(hits.length,1,'unique exact decoded source literal');
const target=hits[0];
const start=Buffer.byteLength(before.slice(0,target.start),'utf8'),end=Buffer.byteLength(before.slice(0,target.end),'utf8');
const quoted=JSON.stringify(candidate).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const insert=Buffer.from(quoted,'utf8');
const after=Buffer.concat([old.subarray(0,start),insert,old.subarray(end)]);
assert.deepEqual(after.subarray(0,start),old.subarray(0,start));
assert.deepEqual(after.subarray(start+insert.length),old.subarray(end));
const afterText=after.toString('utf8');assert.deepEqual(Buffer.from(afterText,'utf8'),after);
const newAst=parseJs(afterText);
assert.equal(literals(newAst,source).length,0,'old literal removed');
const nextHits=literals(newAst,candidate);assert.equal(nextHits.length,1,'new complete HTML literal one instance');
const newTarget=nextHits[0];
assert.equal(Buffer.byteLength(afterText.slice(0,newTarget.start),'utf8'),start);
assert.equal(Buffer.byteLength(afterText.slice(0,newTarget.end),'utf8'),start+insert.length);
// Hash structural AST after masking only the one exact mutated source node.
// Parse ranges are omitted because every later node position moves predictably.
const structural=(ast,mask)=>JSON.stringify(ast,(k,v)=>{
 if(v===mask)return {$exactMotionAsset:true};
 if(k==='start'||k==='end'||k==='loc'||k==='range')return undefined;
 if(typeof v==='bigint')return {$bigint:v.toString()};
 return v;
});
const oldStructure=sha(structural(oldAst,target)),newStructure=sha(structural(newAst,newTarget));
assert.equal(oldStructure,newStructure,'all non-motion AST nodes unchanged');
const newSha=sha(after);
const filename='index-motion-'+newSha.slice(0,16)+'.js';
const originalWrapper=fs.readFileSync(oldWrapperPath);
assert.equal(sha(originalWrapper),'7506caf4bfd6b51f37d9bddbc87e5708b34810da9deac600cff3bdeddd2e2ee7');
const wrapper=originalWrapper.toString('utf8');const from='/'+prefix+'/assets/'+oldName,to='/'+prefix+'/assets/'+filename;
assert.equal(wrapper.split(from).length,2);
const nextWrapper=wrapper.replace(from,to);
assert.equal(nextWrapper.replace(to,from),wrapper,'wrapper only script path changed');
assert.equal(newSha,'bcc06254c6b369a4289fbec787ed232f26c3f801c1045dc05df71a1779af4242','exact tested JS');
assert.equal(sha(nextWrapper),'17d3a673f75bfd68104364d938bf268b53ece588ad5d17828c7924f82f152375','exact tested wrapper');
const out=path.resolve(outputPath);
assert(!fs.existsSync(out),'output directory must not already exist');
fs.mkdirSync(path.join(out,prefix,'assets'),{recursive:true});
fs.writeFileSync(path.join(out,prefix,'assets',filename),after);
fs.writeFileSync(path.join(out,'metstat-ava-workspace-v1.html'),nextWrapper);
const report={base_js_sha256:sha(old),base_js_bytes:old.length,old_literal_sha256:sha(source),old_literal_ast_type:target.type,old_literal_byte_span:[start,end],old_literal_count:hits.length,candidate_source_sha256:sha(candidate),new_literal_count:nextHits.length,raw_unchanged_prefix_bytes:start,raw_unchanged_suffix_bytes:old.length-end,raw_unchanged_outside_literal:true,masked_old_ast_sha256:oldStructure,masked_new_ast_sha256:newStructure,parser:'Acorn 8.19.2',parser_sha256:parserHash,new_js_path:prefix+'/assets/'+filename,new_js_sha256:newSha,new_js_bytes:after.length,old_wrapper_sha256:sha(originalWrapper),new_wrapper_sha256:sha(nextWrapper),wrapper_only_script_reference_changed:true,scope:'offline candidate only; not deployed, no React code changes'};
fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
