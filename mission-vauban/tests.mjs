import {simulate,respond,normalize,protections,scenarios} from "./engine.mjs";
export function runTests(){
 let count=0;const assert=(x,m)=>{if(!x)throw Error(m);count++};
 const test=(id,p,out)=>assert(simulate(id,p).outcome===out,"Scénario "+id+" / "+p.join(",")+" attendu "+out);
 const base=["exposed","spread","infected","spread","account-access","disclosed","unavailable","spread","undetected","unavailable","spread"];
 base.forEach((out,i)=>test(i+1,[],out));
 test(1,["external"],"blocked");test(2,["dmz","internal"],"contained");test(2,["internal"],"spread");
 test(3,["external"],"infected");test(3,["av"],"blocked");test(3,["sandbox"],"blocked");
 test(4,["vlan"],"spread");test(4,["vlan","filter"],"contained");assert(!simulate(4,[]).affected.some(x=>/20|30/.test(x)),"VLAN 20/30 non ciblés");
 test(5,["external"],"account-access");test(5,["mfa"],"blocked");
 test(6,["mfa","vlan","filter"],"disclosed");test(6,["rights"],"blocked");
 test(7,["backup"],"unavailable");test(7,["backup","isolated"],"recoverable");assert(respond(simulate(7,["backup","isolated"]),"restore").outcome==="restored","Restauration");
 test(8,["patch"],"blocked");test(8,["ips"],"blocked");test(8,["ids"],"spread");
 test(9,["honey"],"logged");test(9,["monitor"],"detected");test(9,["ids"],"detected");assert(respond(simulate(9,["monitor"]),"isolate").outcome==="contained","Isolation");
 test(10,["external"],"unavailable");test(10,["ddos"],"available");
 test(11,["external"],"spread");test(11,["ids"],"spread");test(11,["ips"],"blocked");assert(simulate(11,["ids"]).events.some(e=>e.node==="ids"&&e.level==="alert"),"Alerte IDS");
 assert(normalize(["internal","filter","isolated"]).length===0,"Dépendances");
 const all=protections.map(p=>p[0]);assert(all.length===17&&scenarios.length===11,"Inventaire");
 const full=["blocked","contained","blocked","contained","blocked","blocked","recoverable","blocked","detected","available","blocked"];full.forEach((out,i)=>test(i+1,all,out));
 const initial=normalize(all.filter(k=>k!=="ddos"));
 assert(initial.length===16&&!initial.includes("ddos"),"Configuration initiale : 16 protections");
 test(10,initial,"unavailable");
 assert(simulate(10,initial).affected.includes("availability"),"DDoS initial : site inaccessible");
 test(10,[...initial,"ddos"],"available");
 return count;
}
