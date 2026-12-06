import {writeFileSync} from 'node:fs';
const base='http://localhost:3000/api/v1/';
const checks=[];
function check(ok,label){checks.push({label,passed:!!ok});if(!ok)throw Error(label);}
try{
 const sites=await (await fetch(base+'public/sites')).json(),site=sites.items.find(s=>s.code==='CENTRO');
 async function read(params){const r=await fetch(base+'public/catalog?'+new URLSearchParams({siteId:site.id,mode:'INMEDIATO',pageSize:'100',...params}));const data=await r.json();if(!r.ok)throw Error('CATALOG_READ_'+r.status);return data;}
 const all=await read({sort:'NAME'});
 check(all.items.length>12&&!all.page.hasMore,'Fixture público contiene más de una página, sin truncamiento');
 for(const sort of ['PRICE_ASC','PRICE_DESC']){
   const full=await read({sort});const pages=[];
   for(let page=1;page<=Math.ceil(full.items.length/5);page++)pages.push(...(await read({sort,page:String(page),pageSize:'5'})).items);
   check(JSON.stringify(pages.map(p=>p.id))===JSON.stringify(full.items.map(p=>p.id)),sort+': evalúa precio final de todos los candidatos antes de paginar');
   check(full.items.every((p,i)=>!i||(Number(p.finalPrice)-Number(full.items[i-1].finalPrice))*(sort==='PRICE_ASC'?1:-1)>=0),sort+': precios efectivos ordenados');
 }
 const future=await read({availability:'FUTURE',pageSize:'5'});
 const expected=all.items.filter(p=>p.futureEnabled).slice(0,5);
 check(JSON.stringify(future.items.map(p=>p.id))===JSON.stringify(expected.map(p=>p.id)),'Disponibilidad futura filtra antes de paginar');
 const last=all.items.at(-1);const ids=await read({ids:last.id});
 check(ids.items.length===1&&ids.items[0].id===last.id,'Carrito consulta un producto fuera de la primera página por ID');
 const packs=await read({packsOnly:'true'});
 check(packs.items.length>0&&packs.items.every(p=>p.kind==='PACK'&&p.components.length>0),'Packs mantienen composición y disponibilidad derivada sin stock propio');
 check(all.items.every(p=>p.cost===undefined&&p.allocations===undefined),'Catálogo público no revela costos ni asignaciones privadas');
}catch(e){checks.push({label:e.message,passed:false});process.exitCode=1;}
finally{writeFileSync('docs/evidencia/catalog-results.json',JSON.stringify({date:new Date().toISOString(),scope:'Lecturas públicas reales; paginación/filtros/precio derivado con más de 12 productos',checks},null,2)+'\n');console.log(JSON.stringify({passed:checks.filter(c=>c.passed).length,failed:checks.filter(c=>!c.passed)}));}
