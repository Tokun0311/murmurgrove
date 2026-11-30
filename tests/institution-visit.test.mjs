import test from 'node:test';import assert from 'node:assert/strict';import {visitStatus,visitLabel,addVisitStatus} from '../src/lib/institution-visit.mjs';
test('unknown never becomes visited',()=>{assert.equal(visitStatus(undefined),'unspecified');assert.equal(visitLabel('researched'),'Research / reference only')});
test('migration preserves body and CRLF',()=>{for(const eol of ['\n','\r\n']){const s=['---','name: Example','---','note',''].join(eol);const out=addVisitStatus(s,'visited');assert.equal(out,s.replace('name:',`visitStatus: visited${eol}name:`));assert.equal(addVisitStatus(out,'researched'),out)}});
test('invalid record fails closed',()=>assert.throws(()=>addVisitStatus('not frontmatter','visited')));
