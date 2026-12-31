import {test,expect} from '@playwright/test';
import { PGlite } from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {calculatePlanAddition, additionAccrualAdjustment} from '../supabase/functions/_shared/partner-addition-calculation';
const base={aporte_value:100000,total_cap:200000,weekly_cap:2500,max_cotas:7,bonus_bids:1000};
const smaller={aporte_value:25000,total_cap:50000,weekly_cap:625,max_cotas:3,bonus_bids:250};
const contract={aporte_value:100000,total_cap:200000,weekly_cap:2500,total_received:10000,status:'ACTIVE',financial_status:'paid',is_demo:false};
test('100 mil + 25 mil mantém a base e soma teto e limite',()=>expect(calculatePlanAddition(contract,base,smaller,1)).toEqual({amount:25000,newAporte:125000,newTotalCap:250000,newWeeklyCap:3125}));
test('100 mil + duas cotas de 25 mil cobra somente 50 mil',()=>expect(calculatePlanAddition(contract,base,smaller,2)).toEqual({amount:50000,newAporte:150000,newTotalCap:300000,newWeeklyCap:3750}));
test('300 mil + 50 mil preserva teto histórico diferente',()=>expect(calculatePlanAddition({...contract,aporte_value:300000,total_cap:660000,weekly_cap:7500},base,smaller,2)).toEqual({amount:50000,newAporte:350000,newTotalCap:760000,newWeeklyCap:8750}));
test('limites vêm do plano maior, não do menor',()=>expect(calculatePlanAddition(contract,base,{...smaller,total_cap:999999,weekly_cap:999999},1).newWeeklyCap).toBe(3125));
test('mantém trava exatamente em 80%, status, Demo e cotas inteiras',()=>{
 for (const change of [{total_received:160000},{status:'CLOSED'},{financial_status:'pending_payment'},{is_demo:true}]) expect(()=>calculatePlanAddition({...contract,...change},base,smaller,1)).toThrow();
 for (const n of [0,1.5,4]) expect(()=>calculatePlanAddition(contract,base,smaller,n)).toThrow();
 expect(()=>calculatePlanAddition({...contract,aporte_value:700000},base,smaller,1)).toThrow('máximo');
});
test('não muda os registros originais',()=>{calculatePlanAddition(Object.freeze(contract),Object.freeze(base),Object.freeze(smaller),1);expect(contract.aporte_value).toBe(100000);expect(contract.total_received).toBe(10000);});
test('adicional só rende a partir do dia da confirmação em São Paulo',()=>{
 const a=[{amount:25000,confirmed_at:'2026-12-31T01:00:00Z'}];
 expect(additionAccrualAdjustment(a,'2026-12-29',1)).toBe(250);
 expect(additionAccrualAdjustment(a,'2026-12-30',1)).toBe(0);
 expect(additionAccrualAdjustment(a,'2026-12-31',1)).toBe(0);
});
const U='00000000-0000-4000-8000-000000000001',C='00000000-0000-4000-8000-000000000002',B='00000000-0000-4000-8000-000000000003',S='00000000-0000-4000-8000-000000000004';
async function isolatedDatabase(){
 const db=new PGlite();
 await db.exec(readFileSync('e2e/fixtures/partner-additions-schema.sql','utf8'));
 const migration=readFileSync('supabase/migrations/20261231105835_200b19f0-6c74-4eca-8025-5267dee05a74.sql','utf8');
 await db.exec(migration.split('-- Extend existing provider confirmation')[0]);
 for(const provider of ['magenpay','cajupay','mercadopago']) await db.exec(`create function public.${provider}_apply_paid(uuid,text,numeric,text,timestamptz default now()) returns jsonb language sql as $$ select '{"legacy":true}'::jsonb $$;`);
 await db.exec(migration.slice(migration.indexOf('-- Extend existing provider confirmation'),migration.indexOf('-- Addition-aware points')));
 await db.exec(migration.slice(migration.indexOf('CREATE FUNCTION public.credit_partner_additional_bonus_bids()')));
 const fix=readFileSync('supabase/migrations/20261231110054_98bb7a83-e157-4049-b3e7-4b362e8a00ef.sql','utf8');
 await db.exec(fix);
 await db.exec(readFileSync("supabase/migrations/20261231110526_fb3cdd92-7fba-40c6-8917-5ab209f4cc4d.sql","utf8"));
 await db.exec(`INSERT INTO profiles VALUES('${U}','12345678901',true,false,0,now());
 INSERT INTO partner_plans VALUES('${B}','Diamond 2',100000,200000,2500,7,1000,true),('${S}','Diamond',25000,50000,625,3,250,true);
 INSERT INTO partner_contracts(id,user_id,plan_name,aporte_value,total_cap,weekly_cap,cotas,status,financial_status,is_demo,total_received,available_balance,bonus_bids_received) VALUES('${C}','${U}','Diamond 2',100000,200000,2500,1,'ACTIVE','paid',false,10000,777,1000);
 INSERT INTO partner_level_points VALUES('Diamond 2',1000); INSERT INTO system_settings VALUES('expansion_plan_points','{"Diamond 2":1000}');`);
 return db;
}
async function create(db:PGlite,cotas=1){const r=await db.query<{r:any}>('select to_jsonb(partner_create_plan_addition($1,$2,$3,$4)) r',[U,C,S,cotas]);return r.rows[0].r;}
async function apply(db:PGlite,id:string,tx='fixture-transaction',amount=25000,cpf='12345678901'){return db.query<{r:any}>('select partner_apply_plan_addition($1,$2,$3,$4,$5) r',[id,'veopag',tx,amount,cpf]);}
test('confirmação atômica, replay e lances preservam saldo e crédito anteriores',async()=>{
 const db=await isolatedDatabase();try{
 const r=await create(db);expect(r.current_plan_name).toBe('Diamond 2');expect(r.snapshot.cap_delta).toBe(50000);
 await apply(db,r.id);const replay=await apply(db,r.id);expect(replay.rows[0].r.already_processed).toBe(true);
 const x=await db.query<any>('select * from partner_contracts');expect(Number(x.rows[0].aporte_value)).toBe(125000);expect(Number(x.rows[0].total_received)).toBe(10000);expect(Number(x.rows[0].available_balance)).toBe(777);expect(x.rows[0].plan_name).toBe('Diamond 2');expect(x.rows[0].cotas).toBe(1);
 const counts=await db.query<any>('select (select count(*) from partner_upgrades) upgrades,(select count(*) from payment_confirmations) confirmations,(select bids_balance from profiles) bids');expect(counts.rows[0]).toMatchObject({upgrades:1,confirmations:1,bids:250});
 }finally{await db.close();}
});
test('pagamento incorreto não confirma; mudança concorrente registra conferência sem benefícios',async()=>{
 const db=await isolatedDatabase();try{const r=await create(db);
 await expect(apply(db,r.id,'wrong-amount',24999)).rejects.toThrow();await expect(apply(db,r.id,'wrong-owner',25000,'99999999999')).rejects.toThrow();
 await db.exec(`update partner_contracts set aporte_value=100001 where id='${C}'`);const result=await apply(db,r.id);expect(result.rows[0].r.status).toBe('review');
 expect((await db.query<any>('select count(*) n from partner_upgrades')).rows[0].n).toBe(0);
 expect((await db.query<any>('select entity_type from payment_confirmations')).rows[0].entity_type).toBe('plan_addition_review');
 }finally{await db.close();}
});
test('benefícios fracionados acumulam sem duplicidade e tx não pode ser reutilizada',async()=>{
 const db=await isolatedDatabase();try{
 await db.exec(`update partner_plans set bonus_bids=1 where id='${B}'`);
 for(let i=0;i<4;i++){const r=await create(db);await apply(db,r.id,'split-'+i);}
 expect((await db.query<any>('select bids_balance from profiles')).rows[0].bids_balance).toBe(1);
 const r=await create(db);await expect(apply(db,r.id,'split-0')).rejects.toThrow();
 expect((await db.query<any>('select count(*) n from partner_upgrades')).rows[0].n).toBe(4);
 }finally{await db.close();}
});
test('rotinas financeiras são service-only e máximo é validado antes da cobrança',async()=>{
 const db=await isolatedDatabase();try{
 await db.exec("set test.role='authenticated'");await expect(create(db)).rejects.toThrow('Service only');
 await db.exec("set test.role='service_role'");await db.exec(`update partner_contracts set aporte_value=700000 where id='${C}'`);await expect(create(db)).rejects.toThrow('máximo');
 }finally{await db.close();}
});
test('aumento posterior não pode apagar o adicional pago',async()=>{
 const db=await isolatedDatabase();try{const r=await create(db);await apply(db,r.id);
 await expect(db.exec(`update partner_contracts set cotas=2,aporte_value=200000 where id='${C}'`)).rejects.toThrow('descartar');
 await db.exec(`update partner_contracts set cotas=2,aporte_value=225000 where id='${C}'`);
 expect(Number((await db.query<any>('select aporte_value from partner_contracts')).rows[0].aporte_value)).toBe(225000);
 }finally{await db.close();}
});

test('PIX vencido e desistência liberam nova seleção; pagamento tardio vai para conferência',async()=>{
 const db=await isolatedDatabase();try{const old=await create(db);
 await db.exec(`update partner_plan_additions set expires_at=now()-interval '1 minute' where id='${old.id}'`);
 const next=await create(db,2);expect(next.id).not.toBe(old.id);
 const late=await apply(db,old.id);expect(late.rows[0].r.status).toBe('review');
 await db.query('select partner_cancel_plan_addition($1,$2)',[U,next.id]);
 const newSelection=await create(db);expect(newSelection.id).not.toBe(next.id);
 expect((await db.query<any>('select count(*) n from partner_upgrades')).rows[0].n).toBe(0);
 }finally{await db.close();}
});
test('upgrade de cotas após adicional não repete pontos de expansão',async()=>{
 const db=await isolatedDatabase();try{const r=await create(db);await apply(db,r.id);
 const insert=await db.query<any>(`insert into partner_upgrades(partner_contract_id,previous_plan_name,new_plan_name,previous_aporte_value,new_aporte_value) values('${C}','Diamond 2','Diamond 2',125000,225000) returning id`);
 const points=await db.query<any>('select expansion_upgrade_points_delta($1) points',[insert.rows[0].id]);expect(points.rows[0].points).toBe(1000);
 const additionPoints=await db.query<any>('select expansion_upgrade_points_delta(id) points from partner_upgrades where addition_id is not null');expect(additionPoints.rows[0].points).toBe(250);
 }finally{await db.close();}
});

for(const provider of ['magenpay','cajupay','mercadopago']) test('confirmação persistida e idempotente pelo gateway '+provider,async()=>{
 const db=await isolatedDatabase();try{const r=await create(db);const q='00000000-0000-4000-8000-000000000099';
 await db.query(`insert into ${provider}_charges(id,tx_id,amount,payer_cpf,user_id,external_reference,snapshot,status) values($1,$2,$3,$4,$5,$6,$7,'pending')`,[q,'gateway-pix-001',25000,'12345678901',U,'plan-addition:'+r.id,JSON.stringify({type:'plan_addition',entity_id:r.id})]);
 const first=await db.query<any>(`select ${provider}_apply_paid($1,$2,$3,$4) r`,[q,'gateway-pix-001',25000,'12345678901']);expect(first.rows[0].r.processed).toBe(true);
 const again=await db.query<any>(`select ${provider}_apply_paid($1,$2,$3,$4) r`,[q,'gateway-pix-001',25000,'12345678901']);expect(again.rows[0].r.already_processed).toBe(true);
 expect((await db.query<any>(`select status from ${provider}_charges`)).rows[0].status).toBe('completed');
 expect((await db.query<any>('select count(*) n from partner_upgrades')).rows[0].n).toBe(1);
 }finally{await db.close();}
});
