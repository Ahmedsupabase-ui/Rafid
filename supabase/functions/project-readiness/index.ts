import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const labels={ar:[["عرّف المشروع بوضوح","اكتب وصفاً مختصراً للمشكلة والحل والفئة المستفيدة."],["أثبت الحاجة في السوق","اجمع مقابلات أو رسائل اهتمام أو أرقاماً من العملاء المحتملين."],["جهّز الفريق والأدوار","وضّح من ينفذ المنتج ومن يتولى العمليات والتسويق."],["أعدّ ميزانية واقعية","قسّم الاحتياجات إلى تكاليف تأسيس وتشغيل ونمو."],["اعرض نموذجاً أو دليلاً","أرفق صوراً أو رابطاً أو نموذجاً أولياً يشرح طريقة العمل."],["حدّد نوع الدعم المطلوب","اختر احتياجاً محدداً: تمويل، احتضان، تدريب أو تقنية."]],fr:[["Présentez clairement le projet","Décrivez le problème, la solution et les bénéficiaires."],["Validez le besoin du marché","Recueillez des entretiens, témoignages ou données clients."],["Présentez l’équipe et les rôles","Précisez qui pilote le produit, les opérations et le marketing."],["Préparez un budget réaliste","Distinguez les coûts de lancement, de fonctionnement et de croissance."],["Montrez un prototype ou une preuve","Ajoutez des captures, un lien ou une démonstration du produit."],["Définissez le soutien recherché","Choisissez un besoin précis : financement, incubation, formation ou technologie."]]};
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return Response.json({error:"Method not allowed"},{status:405,headers:cors});
 const authorization=req.headers.get("Authorization");
 if(!authorization?.startsWith("Bearer "))return Response.json({error:"Authentication required"},{status:401,headers:cors});
 const client=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:authData,error:authError}=await client.auth.getUser();
 if(authError||!authData.user)return Response.json({error:"Invalid session"},{status:401,headers:cors});
 try{
  const body=await req.json(),projectId=typeof body.projectId==="string"?body.projectId:"",lang=body.lang==="fr"?"fr":"ar";
  if(!projectId)return Response.json({error:"projectId is required"},{status:400,headers:cors});
  const {data:project,error}=await client.from("projects").select("id,name,problem,sector,stage,support_needs").eq("id",projectId).eq("owner_id",authData.user.id).maybeSingle();
  if(error)throw error;if(!project)return Response.json({error:"Project not found"},{status:404,headers:cors});
  const needs=new Set((project.support_needs??[]).map((x:string)=>x.toLowerCase())),stage=String(project.stage??"").toLowerCase();
  const done=[Boolean(project.name&&project.problem&&project.problem.length>=30),false,false,needs.has("تمويل")||needs.has("funding")||needs.has("financement"),stage.includes("نموذج")||stage.includes("prototype")||stage.includes("بدأ")||stage.includes("lancé"),(project.support_needs??[]).length>0];
  const checks=labels[lang].map(([title,detail],i)=>({key:["identity","market","team","budget","prototype","support"][i],title,detail,done:done[i]}));
  return Response.json({project:{id:project.id,name:project.name,sector:project.sector,stage:project.stage},completion:Math.round(done.filter(Boolean).length/done.length*100),checks,generatedAt:new Date().toISOString()},{headers:{...cors,"Cache-Control":"no-store"}});
 }catch(error){return Response.json({error:error instanceof Error?error.message:"Unexpected error"},{status:500,headers:cors});}
});
