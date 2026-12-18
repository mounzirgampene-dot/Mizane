import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const courses = new Set(["start","company","accounting","commercial","stock","treasury","analytics","management","ai","documents","payroll","financial-intelligence"]);
const allowedOrigins = new Set(["https://mounzirgampene-dot.github.io","http://localhost:8000"]);
const allowedOrigin = (origin:string) => allowedOrigins.has(origin) ||
  /^https:\/\/[a-z0-9-]+\.mizane-test-preview\.pages\.dev$/i.test(origin) ||
  origin === "https://mizane-test-preview.pages.dev";

Deno.serve(async (req:Request) => {
  const origin=req.headers.get("Origin")??"";
  const cors:Record<string,string>={
    ...(origin && allowedOrigin(origin) ? {"Access-Control-Allow-Origin":origin}:{}),
    "Vary":"Origin","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods":"POST, OPTIONS",
  };
  const json=(status:number,data:Record<string,unknown>)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  if(req.method!=="POST")return json(405,{error:"Méthode non autorisée."});
  const url=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!serviceKey)return json(500,{error:"Configuration serveur incomplète."});
  const auth=req.headers.get("Authorization")??"",jwt=auth.replace(/^Bearer\s+/i,"");
  if(!jwt||jwt===auth)return json(401,{error:"Connexion requise."});
  const admin=createClient(url,serviceKey,{auth:{autoRefreshToken:false,persistSession:false}});
  const {data:authData,error:authError}=await admin.auth.getUser(jwt);
  if(authError||!authData.user)return json(401,{error:"Session invalide ou expirée."});
  let body:Record<string,unknown>;
  try{
    const raw=await req.text();
    if(raw.length>12000)return json(413,{error:"Requête trop volumineuse."});
    const parsed=JSON.parse(raw);
    if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return json(400,{error:"Requête invalide."});
    body=parsed as Record<string,unknown>;
  }catch{return json(400,{error:"JSON invalide."});}
  const db=admin.schema("private");
  const userId=authData.user.id;
  if(body.action==="reset_all"){
    const {error:exerciseError}=await db.from("academy_exercise_completions").delete().eq("user_id",userId);
    if(exerciseError){console.error("academy reset exercises:",exerciseError.code);return json(500,{error:"Réinitialisation des exercices impossible."});}
    const {error:lessonError}=await db.from("academy_lesson_completions").delete().eq("user_id",userId);
    if(lessonError){console.error("academy reset lessons:",lessonError.code);return json(500,{error:"Réinitialisation des leçons impossible."});}
    const {error:attemptError}=await db.from("academy_assessment_attempts").delete().eq("user_id",userId);
    if(attemptError){console.error("academy reset attempts:",attemptError.code);return json(500,{error:"Réinitialisation de l’historique impossible."});}
    return json(200,{reset:true});
  }
  const course=typeof body.course_id==="string"?body.course_id:"";
  if(!courses.has(course))return json(400,{error:"Parcours inconnu."});
  const lesson=body.lesson_index;
  if(!Number.isInteger(lesson)||Number(lesson)<0||Number(lesson)>2)return json(400,{error:"Leçon ou exercice invalide."});
  const lessonIndex=Number(lesson);
  if(body.action==="complete_lesson"){
    const {error}=await db.from("academy_lesson_completions").upsert(
      {user_id:userId,course_id:course,lesson_index:lessonIndex},
      {onConflict:"user_id,course_id,lesson_index"}
    );
    if(error){console.error("academy lesson completion:",error.code);return json(500,{error:"Enregistrement de la leçon impossible."});}
    return json(200,{completed:true,lesson_index:lessonIndex});
  }
  if(body.action==="complete_exercise"){
    const response=typeof body.response==="string"?body.response.trim():"";
    if(response.length<20||response.length>5000)return json(400,{error:"La réponse doit contenir entre 20 et 5 000 caractères."});
    const {data:lessonRow,error:lessonError}=await db.from("academy_lesson_completions")
      .select("lesson_index").eq("user_id",userId).eq("course_id",course).eq("lesson_index",lessonIndex).maybeSingle();
    if(lessonError)return json(500,{error:"Vérification de la leçon impossible."});
    if(!lessonRow)return json(409,{error:"Terminez d’abord la leçon avant de valider son exercice."});
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(response));
    const responseHash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
    const {error}=await db.from("academy_exercise_completions").upsert(
      {user_id:userId,course_id:course,lesson_index:lessonIndex,response_sha256:responseHash,response_length:response.length},
      {onConflict:"user_id,course_id,lesson_index"}
    );
    if(error){console.error("academy exercise completion:",error.code);return json(500,{error:"Enregistrement de l’exercice impossible."});}
    return json(200,{completed:true,lesson_index:lessonIndex});
  }
  return json(400,{error:"Action inconnue."});
});
