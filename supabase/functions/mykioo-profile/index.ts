import { createClient } from "npm:@supabase/supabase-js@2.57.0";

const origin="https://mykioo.icu";
const allowedOrigins=new Set([origin,"https://www.mykioo.icu","https://mykioo.pages.dev"]);
const headers = {
 "Access-Control-Allow-Origin": origin,
 "Access-Control-Allow-Headers": "authorization,apikey,content-type,x-client-info",
 "Access-Control-Allow-Methods": "POST,OPTIONS",
 "Vary":"Origin"
};
function respond(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...headers,"Content-Type":"application/json","Cache-Control":"no-store"}})}
Deno.serve(async (request)=>{
 const requestOrigin=request.headers.get("Origin")||"";
 const requestHeaders={...headers,"Access-Control-Allow-Origin":allowedOrigins.has(requestOrigin)?requestOrigin:origin};
 const respond=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...requestHeaders,"Content-Type":"application/json","Cache-Control":"no-store"}});
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:requestHeaders});
 if(request.method!=="POST")return respond({error:"Method not allowed"},405);
 if(!allowedOrigins.has(requestOrigin))return respond({error:"Origin not allowed"},403);
 const token=request.headers.get("Authorization")||"";
 if(!token.startsWith("Bearer "))return respond({error:"Sign in to continue"},401);
 const url=Deno.env.get("SUPABASE_URL");
 const secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!secret)return respond({error:"Server not configured"},503);
 try{
   const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
   const {data:{user},error:authError}=await db.auth.getUser(token.slice(7));
   if(authError||!user)return respond({error:"Invalid or expired session"},401);
   const body=await request.json();
   const name=typeof body?.display_name==="string"?body.display_name.trim().replace(/\s+/g," "):"";
   if(name.length<2||name.length>40||/[\u0000-\u001f\u007f<>]/u.test(name))
     return respond({error:"Choose a name from 2 to 40 characters without control characters or HTML brackets."},400);
   const {data:member,error:memberError}=await db.from("mykioo_members")
      .select("user_id,role,status").eq("user_id",user.id).maybeSingle();
   if(memberError||!member||member.role!=="member"||!["pending","approved"].includes(member.status))
     return respond({error:"No eligible MYKIOO member account found"},403);
   const {data:updated,error:updateError}=await db.from("mykioo_members")
     .update({display_name:name,updated_at:new Date().toISOString()})
     .eq("user_id",user.id).eq("role","member")
     .select("display_name").single();
   if(updateError)return respond({error:"Unable to save your display name"},500);
   return respond({ok:true,display_name:updated.display_name});
 }catch(error){
   console.error("mykioo-profile save failed",error instanceof Error?error.message:"unknown");
   return respond({error:"Unable to save your display name"},500);
 }
});