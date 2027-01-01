/* Isolated portrait mapping and lazy signing regression test. No production data. */
const fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../js/visual.js'),'utf8');
const seg=code.slice(code.indexOf('const FM_PLAYER_PHOTOS'),code.indexOf('function face0(p,sz)'));
const mock=`
const calls=[],intervals=[],PICS={};let renderCount=0,fail=false;
const console={warn(){}},setTimeout=fn=>1,setInterval=fn=>intervals.push(fn),document={hidden:false,addEventListener(){},querySelectorAll:()=>[]},render=()=>{renderCount++};
const window={sbPlayerPhotoFiles:async()=>portraitCanonical.map((p,i)=>i%2?p:p.replace(/^face_/,'')),sbPlayerPhotos:async(paths,ttl)=>{calls.push(paths);if(fail)throw Error('offline');return paths.map(path=>path.replace(/^face_/, '')==='29221846.png'?{path,error:'not found'}:{path,signedUrl:'https://xewbfpaufqenztvclxyq.supabase.co/storage/v1/object/sign/Spielerbilder/'+path+'?token=mock'})}};
`;
const checks=`
return (async()=>{
  const assert=(cond,msg)=>{if(!cond)throw Error(msg)};
  const idList=Object.keys(FM_PLAYER_PHOTOS);
  assert(idList.length===1603,'mapping size');
  assert(FM_PLAYER_PHOTOS.r7==='face_28049320.png','Kane');
  assert(!FM_PLAYER_PHOTOS.r185&&!FM_PLAYER_PHOTOS.r1136,'unmapped fallback');
  assert(new Set(Object.values(FM_PLAYER_PHOTOS)).size===1601,'duplicate real players reuse portraits');
  startPlayerPhotos();startPlayerPhotos();assert(intervals.length===1,'one interval');await Promise.resolve();await Promise.resolve();
  assert(photoBucketFiles.size===portraitCanonical.length,'full signed-in inventory loaded');
  assert(playerPhotoPath({id:'r0',n:'Olise'})==='29221846.png','bare filename mapping');
  for(const id of idList.slice(0,251))assert(playerPhoto({id,n:'x'})==='','initial placeholder');
  assert(photoPending.size>=249,'requested only relevant players');
  await refreshPlayerPhotos();
  assert(calls.length===3&&calls.every(x=>x.length<=100),'bounded signing');
  assert(renderCount===2,'inventory and signed URL repaints');
  assert(playerPhoto({id:'r7',n:'Harry Kane'}).includes('28049320.png'),'resolved');
  assert(playerPhoto({id:'r0',n:'Michael Olise'})==='','missing fallback');
  assert(photoPending.size===0,'no retry storm');
  PICS.r7='custom-data';assert(playerPhoto({id:'r7'})==='custom-data','custom picture wins');
  assert(playerPhotoPath({id:'other',n:'Victor Osimhen'}).endsWith('13158205.png'),'legacy fallback');
  assert(playerPhotoPath({id:'r185',n:'Niko Ilicevic'})==='','no invented id');
  playerPhoto({id:'r1604',n:'Oscar'});fail=true;await refreshPlayerPhotos();assert(!photoRefreshBusy&&!photoPending.size,'failure recovers');
  return {passed:true,batches:calls.map(x=>x.length),mappings:idList.length};
})();`;
new Function(mock+seg+checks)().then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1});
