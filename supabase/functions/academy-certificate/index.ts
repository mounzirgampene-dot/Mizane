import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const courses=new Set(["start","company","accounting","commercial","stock","treasury","analytics","management","ai","documents","payroll","financial-intelligence"]);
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
  const {data,error}=await admin.from("academy_certificates").select("course_id,score,total,issued_at,revoked_at").eq("code_hash",hash).maybeSingle();
  if(error){console.error("academy certificate verification:",error.code);return json(500,{error:"Vérification momentanément indisponible."});}
  if(!data||data.revoked_at)return json(200,{valid:false});
  return json(200,{valid:true,course_id:data.course_id,score:data.score,total:data.total,issued_at:data.issued_at});
 }
 if(body.action!=="issue")return json(400,{error:"Action inconnue."});
 const authorization=request.headers.get("Authorization")??"",jwt=authorization.replace(/^Bearer\s+/i,"");
 if(!jwt||jwt===authorization)return json(401,{error:"Connexion requise pour émettre une attestation."});
 const {data:authData,error:authError}=await admin.auth.getUser(jwt);if(authError||!authData.user)return json(401,{error:"Session invalide ou expirée."});
 const courseId=typeof body.course_id==="string"?body.course_id:"";if(courseId!=="academy-global")return json(400,{error:"Une attestation unique est délivrée à la fin de l’Académie."});
 const userId=authData.user.id;
 let aggregateScore=0,aggregateTotal=0;
 for(const requiredCourse of courses){
  const {count:completed,error:lessonError}=await admin.from("academy_lesson_completions").select("lesson_index",{count:"exact",head:true}).eq("user_id",userId).eq("course_id",requiredCourse);
  if(lessonError){console.error("academy final certificate lesson check:",lessonError.code);return json(500,{error:"Vérification des leçons impossible."});}
  const {data:attempt,error:attemptError}=await admin.from("academy_assessment_attempts").select("score,total,passed,submitted_at").eq("user_id",userId).eq("course_id",requiredCourse).eq("status","submitted").order("submitted_at",{ascending:false}).limit(1).maybeSingle();
  if(attemptError){console.error("academy final certificate attempt check:",attemptError.code);return json(500,{error:"Vérification des évaluations impossible."});}
  if((completed??0)!==3||!attempt||attempt.passed!==true||attempt.score<2||attempt.total!==3)return json(403,{error:"Les 12 parcours, les 36 leçons et toutes les évaluations doivent être validés avant la délivrance."});
  aggregateScore+=attempt.score;aggregateTotal+=attempt.total;
 }
 const {error:revokeError}=await admin.from("academy_certificates").update({revoked_at:new Date().toISOString()}).eq("user_id",userId).is("revoked_at",null);
 if(revokeError)return json(500,{error:"Mise à jour du registre impossible."});
 const random=crypto.getRandomValues(new Uint8Array(16)),code="MIZ-"+Array.from(random,b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code)),codeHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 const {data:inserted,error:insertError}=await admin.from("academy_certificates").insert({code_hash:codeHash,user_id:userId,course_id:"academy-global",score:aggregateScore,total:aggregateTotal}).select("course_id,score,total,issued_at").single();
 if(insertError){console.error("academy certificate issuance:",insertError.code);return json(500,{error:"Enregistrement sécurisé de l’attestation impossible."});}
 return json(201,{code,course_id:inserted.course_id,score:inserted.score,total:inserted.total,issued_at:inserted.issued_at});
});