import assert from 'node:assert/strict';
import {test} from 'node:test';
import {settingsOnly} from './src/utils/settingsOnly.mjs';
const path='/src/assets/images/synoptic_500hpa_map_1797821056639.jpg';
test('preserves editing settings and explicit bundled references, not media',()=>{
 const p={timeline:[{start:1.2,end:2.4}],mediaAssets:[{id:'a',url:'blob:private'},{id:'b',url:'data:image/png;base64,abcd'},{id:'c',url:path},{id:'d',url:'https://third.party/file.mp4'}],preview:'data:image/png;base64,efg',bytes:new Blob(['video'])};
 const q=settingsOnly(p);
 assert.deepEqual(q.timeline,p.timeline);
 assert.deepEqual(q.mediaAssets.map(a=>a.url),['','',path,'']);
 assert.equal(q.preview,'');
 assert(!('bytes' in q));
 assert.equal(p.mediaAssets[0].url,'blob:private');
});
