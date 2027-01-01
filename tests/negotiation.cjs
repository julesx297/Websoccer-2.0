/* Policy tests: actual money, native position coverage, age, contract, role,
   counteroffer caps, unchanged installment timing and bounded answer time. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
const r=JSON.parse(run(\`(()=>{
const make=(id)=>{const c={id,owner:'',name:id,formation:'442',players:[],budget:5e7,mg:{}};for(const [i,s] of slotsOf(c).entries()){for(let k=0;k<2;k++){const p={...newP(s.pos,k?64:77,k?30:24,k?30:24),id:id+'-'+i+'-'+k,dp:s.role,v:5e7,s:k?64:77,a:k?30:24,pt:k?70:83,ct:k?1:3};p.bd=devSyntheticBirth(p);ensure(p);p.s=k?64:77;p.v=5e7;p.pt=k?70:83;c.players.push(p)}}return c};
const seller=make('c05'),buyer=make('c06');buyer.owner=me;buyer.budget=2e8;const key=seller.players.find(p=>p.p==='FWD'&&p.s===77),reserve=seller.players.find(p=>p.p==='FWD'&&p.s===64);key.s=88;key.a=19;key.pt=97;key.ct=4;reserve.a=33;reserve.ct=1;reserve.s=65;
const full=hcSalePolicy(key,seller),cheap=hcSalePolicy(reserve,seller),inDebt=hcSalePolicy(key,{...seller,budget:-1e6}),short=hcSalePolicy({...key,ct:1},seller),old=hcSalePolicy({...key,a:33,pt:key.s},seller),listed=hcSalePolicy({...key,ls:{ask:5e7}},seller);
const variant=full.target>cheap.target&&full.target>inDebt.target&&full.target>short.target&&full.target>old.target&&listed.target<=5e7&&full.top&&!cheap.starter;
const safety=!hcSaleBlock(seller,key),accept=hcCashDecision(key,seller,buyer,full.target),counter=hcCashDecision(key,seller,buyer,Math.floor(full.target*.97)),reject=hcCashDecision(key,seller,buyer,Math.floor(full.target*.4));
const prices=safety&&accept.st==='accepted'&&counter.st==='counter'&&counter.cn>Math.floor(full.target*.97)&&counter.cn<=full.target&&reject.st==='rejected'&&!!accept.note&&!!reject.note;
const small={...seller,players:seller.players.slice(0,14)},roster=!!hcSaleBlock(small,small.players[0]),gk=seller.players.filter(p=>p.p==='GK'),nogk={...seller,players:seller.players.filter(p=>p!==gk[1])};const protect=!!hcSaleBlock(nogk,gk[0]);
const loan1=hcLoanDecision(key,seller,buyer,5e7),loan2=hcLoanDecision({...reserve,ct:3},seller,buyer,5e7),loan3=hcLoanDecision(reserve,seller,buyer,5e7);
const loans=loan1.st==='rejected'&&loan2.st==='accepted'&&loan3.st==='rejected';
const sw=buyer.players.find(p=>p.p==='FWD');sw.s=92;sw.v=8e7;const swap=hcSwapDecision(key,seller,buyer,sw,8e7).st==='accepted';
const now=Date.now(),hour=3600000,clock=cpDue(now,()=>0)===now+hour&&cpDue(now,()=>1)===now+3*hour&&hcOfferDue({ts:now,due:now+6*hour})===now+3*hour&&hcOfferDue({ts:now,due:now+3*hour,cpV:2})===now+3*hour&&hcOfferDue({ts:now,due:now+hour,inst:1})===now+hour;
const bounded=hcCounterPrice(full.target,full.target-1,full)===full.target;
const cpu=make('c09');cpu.budget=500e6;cpu.players=cpu.players.filter(p=>p.p!=='FWD');const liked=hcCpuBuyerCounter({cn:5e7},key,cpu),overpriced=hcCpuBuyerCounter({cn:2e8},key,cpu),unfunded=hcCpuBuyerCounter({cn:5e7},key,{...cpu,budget:0});const buyerPolicy=liked.ok&&!overpriced.ok&&!unfunded.ok;

return JSON.stringify({variant,prices,roster,protect,loans,swap,clock,bounded,buyerPolicy,key:full.target,reserve:cheap.target,debt:inDebt.target,short:short.target,old:old.target,listed:listed.target,quote:counter.cn});
})()\`));for(const [k,v] of Object.entries(r))if(typeof v==='boolean')assert(v,k);console.log(JSON.stringify(r,null,2));
`);
