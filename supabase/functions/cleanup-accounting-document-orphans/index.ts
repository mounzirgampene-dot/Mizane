import { createClient } from "npm:@supabase/supabase-js@2";
const BUCKET="accounting-evidence";
function json(status:number,body:Record<string,unknown>){return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});}
Deno.serve(async(request:Request)=>{
 if(request.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!serviceKey)return json(500,{error:"Server configuration unavailable."});
 const token=request.headers.get("x-mizane-cleanup-token")||"";
 if(token.length<32||token.length>256)return json(401,{error:"Unauthorized."});
 const admin=createClient(url,serviceKey,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data:authorized,error:authError}=await admin.rpc("verify_mizane_document_cleanup_token",{p_token:token});
 if(authError||authorized!==true)return json(401,{error:"Unauthorized."});
 const {data:candidates,error:listError}=await admin.rpc("list_orphan_accounting_document_objects",{p_limit:200});
 if(listError){console.error("orphan listing failed:",listError.message);return json(500,{error:"Unable to list orphaned documents."});}
 const paths=[...new Set((candidates||[]).map((item:{object_path?:unknown})=>item.object_path).filter((path:unknown):path is string=>typeof path==="string"&&path.split("/").length===3&&path.split("/")[0].length===36&&path.split("/")[1].length===36&&path.split("/")[2].length>0))];
 if(paths.length===0)return json(200,{inspected:0,deleted:0,message:"No orphaned files."});
 const {data:removed,error:removeError}=await admin.storage.from(BUCKET).remove(paths);
 if(removeError){console.error("orphan deletion failed:",removeError.message);return json(500,{inspected:paths.length,deleted:0,error:"Storage cleanup failed."});}
 return json(200,{inspected:paths.length,deleted:Array.isArray(removed)?removed.length:0,cleanedAt:new Date().toISOString()});
});