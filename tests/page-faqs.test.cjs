const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const names = ['index','about','book','contact','locations','services','gallery','testimonials','blog',...['choose-best-aesthetic-clinic-multan','skin-care-clinic-or-dermatologist-multan','laser-hair-removal-consultation-multan','multan-aesthetic-clinic-first-visit'].map(s=>'blog/'+s),...['multan','karachi','bahawalpur'].map(s=>'branches/'+s),...['laser','carbon','hydrafacial','peels','prp','fillers','drips','fat','other'].map(s=>'treatments/'+s),...['laser','hydrafacial'].flatMap(s=>['multan','karachi','bahawalpur'].map(c=>'treatments/'+s+'/'+c))];
test('each relevant public page renders a single distinct accessible FAQ with unique questions',()=>{
 const seen=new Set();
 for(const route of names){
 const html=fs.readFileSync('.next/server/app/'+route+'.html','utf8').replace(/<!--\s*-->/g,'');
 const sections=[...html.matchAll(/<section\b[^>]*data-page-faq[^>]*>[\s\S]*?<\/section>/g)];
 assert.equal(sections.length,1,route);
 const section=sections[0][0];
 const qs=[...section.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map(m=>m[1].trim().toLowerCase());
 assert.ok(qs.length>=2,route);
 for(const q of qs){assert.ok(!seen.has(q),`${route}: duplicate question ${q}`);seen.add(q);}
 assert.match(section,/href="\/faq"/);
 assert.doesNotMatch(section,/FAQPage|AggregateRating/);
 }
});
