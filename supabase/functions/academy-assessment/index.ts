import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const courses = new Set(["start","company","accounting","commercial","stock","treasury","analytics","management","ai","documents","payroll","financial-intelligence"]);
const answerKey: Record<string, number[]> = {
  start:[0,1,0], company:[0,1,0], accounting:[0,0,0], commercial:[0,1,0],
  stock:[0,1,0], treasury:[0,0,0], analytics:[0,0,0], management:[0,0,0],
  ai:[0,0,0], documents:[0,0,0], payroll:[0,1,0], "financial-intelligence":[0,2,0],
};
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
  try{const raw=await req.text();if(raw.length>12000)return json(413,{error:"Requête trop volumineuse."});const parsed=JSON.parse(raw);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return json(400,{error:"Requête invalide."});body=parsed as Record<string,unknown>;}
  catch{return json(400,{error:"JSON invalide."});}
  const userId=authData.user.id;
  if(body.action==="reset_all"){
    const {error:lessonError}=await admin.from("academy_lesson_completions").delete().eq("user_id",userId);
    if(lessonError){console.error("academy reset lessons:",lessonError.code);return json(500,{error:"Réinitialisation des leçons impossible."});}
    const {error:attemptError}=await admin.from("academy_assessment_attempts").delete().eq("user_id",userId);
    if(attemptError){console.error("academy reset attempts:",attemptError.code);return json(500,{error:"Réinitialisation des évaluations impossible."});}
    return json(200,{reset:true});
  }
  const course=typeof body.course_id==="string"?body.course_id:"";
  if(!courses.has(course))return json(400,{error:"Parcours inconnu."});
  if(body.action==="complete_lesson"){
    const lesson=body.lesson_index;
    if(!Number.isInteger(lesson)||Number(lesson)<0||Number(lesson)>2)return json(400,{error:"Leçon invalide."});
    const {error}=await admin.from("academy_lesson_completions").upsert({user_id:userId,course_id:course,lesson_index:Number(lesson)},{onConflict:"user_id,course_id,lesson_index"});
    if(error){console.error("academy lesson completion:",error.code);return json(500,{error:"Enregistrement de la leçon impossible."});}
    return json(200,{completed:true,lesson_index:Number(lesson)});
  }
  if(body.action==="start"){
    const {data,error}=await admin.from("academy_assessment_attempts").insert({user_id:userId,course_id:course}).select("id").single();
    if(error){console.error("academy assessment start:",error.code);return json(500,{error:"Impossible de démarrer l’évaluation."});}
    return json(201,{attempt_id:data.id,total:3});
  }
  if(body.action==="submit"){
    const attemptId=typeof body.attempt_id==="string"?body.attempt_id:"",answers=body.answers;
    if(!/^[0-9a-f-]{36}$/i.test(attemptId)||!Array.isArray(answers)||answers.length!==3)return json(400,{error:"Réponses ou tentative invalides."});
    const seen=new Set<number>();
    for(const answer of answers){
      if(!answer||typeof answer!=="object"||!Number.isInteger(answer.question_index)||Number(answer.question_index)<0||Number(answer.question_index)>2||!Number.isInteger(answer.selected_option)||Number(answer.selected_option)<0||Number(answer.selected_option)>2)return json(400,{error:"Format de réponse invalide."});
      seen.add(Number(answer.question_index));
    }
    if(seen.size!==3)return json(400,{error:"Chaque question doit être répondue une seule fois."});
    const {data:attempt,error:readError}=await admin.from("academy_assessment_attempts").select("id,status,course_id").eq("id",attemptId).eq("user_id",userId).maybeSingle();
    if(readError||!attempt)return json(404,{error:"Tentative introuvable."});
    if(attempt.status!=="started"||attempt.course_id!==course)return json(409,{error:"Cette tentative a déjà été utilisée ou ne correspond pas au parcours."});
    let score=0;const missed:number[]=[];
    for(const answer of answers as Array<{question_index:number;selected_option:number}>){const index=Number(answer.question_index);if(Number(answer.selected_option)===answerKey[course][index])score++;else missed.push(index);}
    const {count:completed,error:lessonError}=await admin.from("academy_lesson_completions").select("lesson_index",{count:"exact",head:true}).eq("user_id",userId).eq("course_id",course);
    if(lessonError){console.error("academy lesson check:",lessonError.code);return json(500,{error:"Vérification des leçons impossible."});}
    const passed=score>=2&&(completed??0)===3;
    const {error:updateError}=await admin.from("academy_assessment_attempts").update({status:"submitted",score,total:3,passed,missed_indexes:missed,submitted_at:new Date().toISOString()}).eq("id",attemptId).eq("user_id",userId).eq("status","started");
    if(updateError){console.error("academy assessment submit:",updateError.code);return json(500,{error:"Enregistrement du résultat impossible."});}
    return json(200,{score,total:3,passed,missed_indexes:missed,completed_lessons:completed??0});
  }
  return json(400,{error:"Action inconnue."});
});