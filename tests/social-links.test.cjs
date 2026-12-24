const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
test('footer and Multan structured data include the verified Google Business social profiles',()=>{
  const home=fs.readFileSync('.next/server/app/index.html','utf8');
  const multan=fs.readFileSync('.next/server/app/branches/multan.html','utf8');
  const urls=['https://www.instagram.com/ellas_aesthetics_multan/','https://www.facebook.com/p/Ellas-Aesthetics-61572349804503/','https://www.tiktok.com/@ellas_aeathetics_multan','https://www.youtube.com/@EllasAestheticsclinic'];
  const footer=home.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0];
  for(const url of urls) {
    assert.ok(footer.includes('href="'+url+'"'),url);
    assert.ok(multan.includes(url),url);
  }
});
