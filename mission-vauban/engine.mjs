/* Mission Vauban - moteur fonctionnel 0.1.0. Aucun accès réseau réel. */
export const protections = Object.freeze([
["external","Pare-feu externe"],["dmz","DMZ"],["internal","Pare-feu interne"],["ips","IPS"],["ddos","Anti-DDoS"],["vlan","VLAN"],["filter","Filtrage inter-VLAN"],["av","Antivirus"],["sandbox","Bac à sable"],["patch","Mises à jour"],["mfa","MFA"],["rights","Droits d'accès"],["ids","IDS"],["honey","Honeypot"],["monitor","Supervision"],["backup","Sauvegarde externalisée"],["isolated","Isolation des sauvegardes"]
]);
export const scenarios = Object.freeze(["Connexion non autorisée","Serveur Web compromis","Infection virale","Propagation d'une infection","Mot de passe volé","Accès aux données sensibles","Ransomware","Faille logicielle","Intrusion dans le réseau","Attaque DDoS","Flux malveillant autorisé"]);
export const dependencies = Object.freeze({internal:"dmz",filter:"vlan",isolated:"backup"});
export function normalize(input=[]){
 const s=new Set(input.filter(x=>protections.some(p=>p[0]===x)));
 for(const [child,parent] of Object.entries(dependencies)) if(!s.has(parent))s.delete(child);
 return [...s];
}
export function simulate(id,input=[]){
 if(!Number.isInteger(id)||id<1||id>11)throw new RangeError("Scénario inconnu");
 const active=normalize(input), has=x=>active.includes(x), events=[], affected=[], actions=[];
 const add=(level,node,message)=>events.push({level,node,message});
 const alert=(node,message)=>{if(has("monitor"))add("alert",node,message);};
 const detect=(node)=>{if(has("ids")){add("alert","ids","L’IDS détecte le flux suspect sur sa copie du trafic.");alert("monitor","Alerte IDS transmise à la supervision.");}};
 let outcome="";
 const containWeb=()=>{if(has("dmz")&&has("internal")){add("blocked","internal","Le pare-feu interne interdit le flux vers le LAN.");return true;}affected.push("lan");add("damage","lan","Le réseau interne est atteint dans cette configuration.");return false;};
 switch(id){
 case 1:
 add("attack","internet","Tentative de connexion à un service interne non autorisé.");
 if(has("external")){add("blocked","external","Connexion refusée par le pare-feu externe.");alert("monitor","Refus de connexion enregistré.");outcome="blocked";}
 else {affected.push("exposed-service");add("damage","lan","Le service interne est accessible ; cela ne prouve pas une compromission.");alert("monitor","Connexion suspecte détectée par une règle de surveillance.");outcome="exposed";}break;
 case 2:
 affected.push("web");add("damage","web","Condition initiale : le serveur Web public est déjà compromis.");
 detect("web");alert("monitor","Activité anormale du serveur Web détectée.");
 outcome=containWeb()?"contained":"spread";break;
 case 3:
 add("attack","internet","Un courriel légitime en apparence transporte une pièce jointe malveillante.");
 if(has("external"))add("pass","external","La communication de messagerie est autorisée.");
 if(has("sandbox")){add("blocked","sandbox","Le bac à sable détecte et retient cette pièce jointe avant sa remise.");alert("monitor","Alerte de messagerie reçue.");outcome="blocked";}
 else {add("pass","vlan10","Le salarié ouvre la pièce jointe.");if(has("av")){add("blocked","av","L’antivirus détecte ce logiciel et empêche son exécution.");alert("monitor","Alerte antivirus reçue.");outcome="blocked";}else{affected.push("pc10");add("damage","vlan10","Le poste est infecté.");outcome="infected";}}break;
 case 4:
 affected.push("pc10","peers10");add("damage","vlan10","Un poste déjà infecté contamine les postes ciblés du même service.");
 add("pass","l3",has("vlan")?"Le switch L3 route les flux vers le VLAN 99.":"Le logiciel cible les serveurs du réseau non segmenté.");
 detect("l3");
 if(has("vlan")&&has("filter")){add("blocked","filter","Le filtrage inter-VLAN bloque les flux utilisés par cette infection.");outcome="contained";}
 else {affected.push("servers99");add("damage","vlan99","Les serveurs vulnérables ciblés sont infectés.");outcome="spread";}
 alert("monitor","Activité réseau anormale observée.");add("info","lan","Les services 20 et 30 ne sont pas ciblés.");break;
 case 5:
 add("attack","internet","L’attaquant présente les identifiants volés au VPN nomade.");
 if(has("external"))add("pass","external","Le service VPN est autorisé.");
 if(has("mfa")){add("blocked","mfa","Le second facteur est absent : authentification refusée.");alert("monitor","Échec MFA enregistré.");outcome="blocked";}
 else{affected.push("account");add("damage","vpn","Le tunnel VPN est établi avec le compte usurpé.");add("info","rights",has("rights")?"Accès limité aux ressources du compte.":"Permissions trop larges dans cette configuration.");alert("monitor","Connexion VPN inhabituelle détectée.");outcome="account-access";}break;
 case 6:
 add("pass","vlan20","Le salarié utilise son compte valide.");if(has("mfa"))add("pass","mfa","Le salarié valide son second facteur.");
 add("pass","vlan99","Accès légitime au partage commercial ; le serveur reste joignable.");
 if(has("rights")){add("blocked","rights","Les permissions refusent la lecture des fiches de paie.");outcome="blocked";}
 else{affected.push("confidentiality");add("damage","vlan99","Les permissions excessives exposent les fiches de paie.");outcome="disclosed";}
 alert("monitor","Tentative d’accès au dossier sensible enregistrée par l’audit.");break;
 case 7:
 affected.push("pc10","files");add("damage","vlan10","Condition initiale : le rançongiciel s’exécute déjà.");
 add("damage","vlan99",has("rights")?"Les fichiers modifiables par le compte sont chiffrés ; les autres restent intacts.":"Des permissions trop larges augmentent les dégâts.");
 alert("monitor","Modifications massives de fichiers détectées.");
 if(!has("backup")){add("info","backup","Aucune sauvegarde disponible.");outcome="unavailable";}
 else if(!has("isolated")){affected.push("backup");add("damage","backup","Dans ce scénario la copie accessible en écriture est également chiffrée.");outcome="unavailable";}
 else{add("info","backup","La copie isolée et antérieure à l’incident reste intacte.");actions.push("restore");outcome="recoverable";}break;
 case 8:case 11:
 add("attack","internet",id===8?"Exploitation d’une vulnérabilité connue du serveur Web.":"Flux Web autorisé contenant une attaque détectable.");
 if(has("external"))add("pass","external","Le flux Web est autorisé.");
 detect("perimeter");
 if(has("ips")){add("blocked","ips","L’IPS en ligne reconnaît cette signature et bloque le flux.");alert("monitor","Blocage IPS enregistré.");outcome="blocked";}
 else if(id===8&&has("patch")){add("blocked","web","Le correctif supprime précisément la faille exploitée.");outcome="blocked";}
 else{affected.push("web");add("damage","web","Le serveur vulnérable est compromis.");outcome=containWeb()?"contained":"spread";}break;
 case 9:
 add("attack","lan","Un intrus est présent dans le réseau interne.");
 add("attack","lan","Il recherche les serveurs de l’entreprise.");
 if(has("honey")){add("info","honey","L’intrus se connecte au serveur leurre. Son activité est enregistrée.");}
 else{add("pass","vlan99","L’intrus atteint un serveur de production.");}
 if(has("ids"))detect("lan");
 if(has("monitor")){add("alert","monitor",has("honey")?"L’accès au leurre déclenche une alerte transmise à l’administrateur.":"Une activité suspecte est détectée. L’administrateur est alerté.");}
 if(has("monitor")||has("ids")){actions.push("isolate");outcome="detected";}
 else if(has("honey")){add("info","honey","Aucune alerte centralisée n’est transmise.");outcome="logged";}
 else{add("info","lan","Aucune alerte n’est déclenchée.");outcome="undetected";}
 break;
 case 10:
 add("attack","internet","Un botnet génère un trafic volumétrique vers le site Web.");
 if(has("ddos")){add("blocked","ddos","Le prestataire filtre le trafic en amont ; le site reste accessible.");outcome="available";}
 else{affected.push("availability");add("damage","wan","La liaison Internet est saturée ; le site devient inaccessible.");if(has("external"))add("info","external","Le pare-feu local est situé après la liaison saturée.");outcome="unavailable";}
 alert("monitor","Anomalie de trafic détectée.");break;
 }
 return {id,active,events,affected,actions,outcome};
}
export function respond(result,action){
 if(!result.actions.includes(action))throw new Error("Action indisponible");
 const next={...result,events:[...result.events],affected:[...result.affected],actions:[]};
 if(action==="restore"){next.events.push({level:"response",node:"vlan10",message:"Le poste est isolé et assaini avant restauration."},{level:"response",node:"backup",message:"Les fichiers sont restaurés depuis la copie saine."});next.affected=next.affected.filter(x=>x!=="files"&&x!=="pc10");next.outcome="restored";}
 else {next.events.push({level:"response",node:"lan",message:"L’administrateur isole l’accès réseau utilisé par l’intrus."});next.outcome="contained";}
 return next;
}
