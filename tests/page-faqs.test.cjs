const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const names = ['privacy-policy','terms-and-conditions','site-map','index','about','book','contact','locations','services','gallery','testimonials','blog',...['choose-best-aesthetic-clinic-multan','skin-care-clinic-or-dermatologist-multan','laser-hair-removal-consultation-multan','multan-aesthetic-clinic-first-visit'].map(s=>'blog/'+s),...['multan','karachi','bahawalpur'].map(s=>'branches/'+s),...['laser','carbon','hydrafacial','peels','prp','fillers','drips','fat','other'].map(s=>'treatments/'+s),...['laser','hydrafacial'].flatMap(s=>['multan','karachi','bahawalpur'].map(c=>'treatments/'+s+'/'+c))];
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
test('new category and doctors pages offer relevant questions and the reels viewer has nonintrusive help',()=>{
 for(const [route,id,min] of [['teen-care','teen-faq',8],['doctors','doctors-faq',5]]){
  const html=fs.readFileSync('.next/server/app/'+route+'.html','utf8');
  const section=html.match(new RegExp('<section[^>]*aria-labelledby="'+id+'"[^>]*>[\\s\\S]*?</section>'))?.[0];
  assert.ok(section,route);
  assert.ok((section.match(/<summary/g)||[]).length>=min,route);
  assert.match(section,/href="\/faq"/);
 }
 const reels=fs.readFileSync('.next/server/app/reels.html','utf8');
 assert.match(reels,/aria-label="Reels FAQs"/);assert.match(reels,/Are my likes and views public\?/);
});
