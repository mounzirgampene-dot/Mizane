import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const allowedOrigins=new Set(["https://mounzirgampene-dot.github.io","http://localhost:8000"]);
const isAllowedOrigin=(origin:string)=>allowedOrigins.has(origin)||/^https:\/\/[a-z0-9-]+\.mizane-test-preview\.pages\.dev$/i.test(origin)||origin==="https://mizane-test-preview.pages.dev";
Deno.serve(async(request:Request)=>{
 const origin=request.headers.get("Origin")??"";
 const cors={...(origin&&isAllowedOrigin(origin)?{"Access-Control-Allow-Origin":origin}:{}),"Vary":"Origin","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
 const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
 if(request.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(request.method!=="POST")return json(405,{error:"Méthode non autorisée."});
 const url=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!serviceKey)return json(500,{error:"Configuration serveur incomplète."});
 const admin=createClient(url,serviceKey,{auth:{autoRefreshToken:false,persistSession:false}});
 let body:Record<string,unknown>;
 try{const raw=await request.text();if(raw.length>16000)return json(413,{error:"Requête trop volumineuse."});const parsed=JSON.parse(raw);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return json(400,{error:"Requête invalide."});body=parsed as Record<string,unknown>;}catch{return json(400,{error:"JSON invalide."});}
 if(body.action==="verify"){
  const code=typeof body.code==="string"?body.code.trim().toUpperCase():"";if(!/^MIZ-[0-9A-F]{32}$/.test(code))return json(200,{valid:false});
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code));const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const {data,error}=await admin.rpc("academy_find_certificate",{p_code_hash:hash});
  if(error){console.error("academy certificate verification:",error.code);return json(500,{error:"Vérification momentanément indisponible."});}
  const record=Array.isArray(data)?data[0]:data;
  if(!record||record.revoked_at)return json(200,{valid:false});
  return json(200,{valid:true,course_id:record.course_id,score:record.score,total:record.total,issued_at:record.issued_at});
 }
 if(body.action!=="issue")return json(400,{error:"Action inconnue."});
 const authorization=request.headers.get("Authorization")??"",jwt=authorization.replace(/^Bearer\s+/i,"");
 if(!jwt||jwt===authorization)return json(401,{error:"Connexion requise pour émettre une attestation."});
 const {data:authData,error:authError}=await admin.auth.getUser(jwt);if(authError||!authData.user)return json(401,{error:"Session invalide ou expirée."});
 if(body.course_id!=="academy-global")return json(400,{error:"Une attestation unique est délivrée à la fin de l’Académie."});
 const learnerName=typeof body.learner_name==="string"?body.learner_name.trim():"";
 const organization=typeof body.organization==="string"?body.organization.trim():"";
 const learnerTitle=typeof body.learner_title==="string"?body.learner_title.trim():"";
 const country=typeof body.country==="string"?body.country.trim():"";
 if(learnerName.length<2||learnerName.length>120)return json(400,{error:"Le nom complet est obligatoire (2 à 120 caractères)."});
 if(organization.length>160||learnerTitle.length>120||country.length>80)return json(400,{error:"Une information personnelle dépasse la longueur autorisée."});
 const userId=authData.user.id;
 const {data:eligible,error:eligibilityError}=await admin.rpc("academy_can_issue_final_certificate",{p_user_id:userId});
 if(eligibilityError){console.error("academy final certificate eligibility:",eligibilityError.code);return json(500,{error:"Vérification des conditions de délivrance impossible."});}
 if(eligible!==true)return json(403,{error:"Les 12 parcours, les 36 leçons et les 36 exercices doivent être validés avant la délivrance."});
 const random=crypto.getRandomValues(new Uint8Array(16)),code="MIZ-"+Array.from(random,b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code)),codeHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 const {data:issued,error:issueError}=await admin.rpc("academy_issue_final_certificate",{p_user_id:userId,p_code_hash:codeHash,p_learner_name:learnerName,p_organization:organization||null,p_learner_title:learnerTitle||null,p_country:country||null});
 if(issueError){console.error("academy certificate issue:",issueError.code);return json(500,{error:"Enregistrement sécurisé de l’attestation impossible."});}
 const inserted=Array.isArray(issued)?issued[0]:issued;
 if(!inserted)return json(500,{error:"L’attestation n’a pas été enregistrée."});
 return json(201,{code,course_id:"academy-global",score:inserted.score,total:inserted.total,issued_at:inserted.issued_at,learner_name:learnerName,organization:organization||null,learner_title:learnerTitle||null,country:country||null});
});
