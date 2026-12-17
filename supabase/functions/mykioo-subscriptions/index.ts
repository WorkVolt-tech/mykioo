import { createClient } from "npm:@supabase/supabase-js@2.57.0";
const origin="https://mykioo.icu";
const allowedOrigins=new Set([origin,"https://www.mykioo.icu","https://mykioo.pages.dev"]);
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info","Access-Control-Allow-Methods":"POST,OPTIONS","Vary":"Origin"};
const response=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const uuid=(v:unknown)=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const limitText=(value:unknown,max:number)=>typeof value==="string"?value.trim().slice(0,max+1):"";

const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes));
const fromB64=(str:string)=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
async function encryptionKey(){
 const raw=Deno.env.get("MYKIOO_CREDENTIAL_KEY");
 if(!raw)return null;
 try{const material=fromB64(raw);if(material.length!==32)return null;
 return await crypto.subtle.importKey("raw",material,{name:"AES-GCM"},false,["encrypt","decrypt"]);
 }catch{return null;}
}

const serviceHost="http://6af5bd6ba0648.stream-sky.online";
async function emailCredentials(db:ReturnType<typeof createClient>,subscriptionId:string,memberId:string,updated=false){
 const attemptId=crypto.randomUUID();
 let sendStarted=false;
 let sendRejected=false;
 const {error:logError}=await db.from("mykioo_subscription_email_log").insert({
  id:attemptId,subscription_id:subscriptionId,member_id:memberId,kind:updated?"update":"login",state:"sending"
 });
 if(logError)return "failed";
 try{
  const {data:member,error:memberError}=await db.from("mykioo_members").select("email,preferred_language").eq("user_id",memberId).single();
  const {data:subscription,error:subscriptionError}=await db.from("mykioo_subscriptions").select("service_name,service_username,service_host,epg_url,expires_at,status,device_count,updated_at").eq("id",subscriptionId).eq("member_id",memberId).single();
  const {data:credential,error:credentialError}=await db.from("mykioo_subscription_credentials").select("iv,cipher_text").eq("subscription_id",subscriptionId).single();
  const key=await encryptionKey(),mailerKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(memberError||subscriptionError||credentialError||!member?.email||!subscription?.service_username||!credential||!key||!mailerKey)throw Error("Email prerequisites unavailable");
  const {error:snapshotError}=await db.from("mykioo_subscription_email_log")
   .update({subscription_updated_at:subscription.updated_at}).eq("id",attemptId);
  if(snapshotError)throw Error("Email tracking unavailable");
  const password=new TextDecoder().decode(await crypto.subtle.decrypt(
   {name:"AES-GCM",iv:fromB64(credential.iv),additionalData:new TextEncoder().encode(subscriptionId)},key,fromB64(credential.cipher_text)));
  const fr=member.preferred_language==="fr";
  const templateResponse=await fetch(((Deno.env.get("SUPABASE_URL")||"")+"/functions/v1/mykioo-email-dispatch?route=template&id=")+(fr?2:1),{headers:{"api-key":mailerKey}});
  const template=await templateResponse.json();
  if(!templateResponse.ok||!template?.sender?.email)throw Error("Sender unavailable");
  const title=updated
   ?(fr?"Votre abonnement a été mis à jour":"Your subscription has been updated")
   :(fr?"Votre commande est terminée":"Your order is complete");
  const intro=updated
   ?(fr?"Les renseignements de votre abonnement MYKIOO ont été mis à jour. Voici les renseignements actuels pour configurer votre application.":"Your MYKIOO subscription details have been updated. Use the current details below to configure your app.")
   :(fr?"Voici vos identifiants de connexion Xtream Codes pour votre service MYKIOO.":"Here are your Xtream Codes login details for your MYKIOO service.");
  const {data:request}=await db.from("mykioo_subscription_requests").select("id").eq("subscription_id",subscriptionId).eq("request_type","trial").maybeSingle();
  const {data:panel}=request?await db.from("mykioo_panel_trials").select("host").eq("request_id",request.id).maybeSingle():{data:null};
  const accountHost=subscription.service_host||panel?.host||serviceHost;
  const rows=[[fr?"Nom d’utilisateur":"Username",subscription.service_username],[fr?"Mot de passe":"Password",password],[fr?"Adresse du serveur":"Host URL",accountHost]];
  if(subscription.epg_url)rows.push([fr?"Lien EPG (guide TV)":"EPG URL (TV guide)",subscription.epg_url]);
  if(updated){
   const statusLabels=fr
    ?{pending:"En attente",active:"Actif",expired:"Expiré",suspended:"Suspendu",cancelled:"Annulé"}
    :{pending:"Pending",active:"Active",expired:"Expired",suspended:"Suspended",cancelled:"Cancelled"};
   rows.unshift([fr?"Service":"Service",subscription.service_name]);
   rows.push([fr?"Statut":"Status",statusLabels[subscription.status]||subscription.status]);
   rows.push([fr?"Nombre d’appareils":"Devices",String(subscription.device_count||1)]);
   if(subscription.expires_at){
    const expiry=new Intl.DateTimeFormat(fr?"fr-CA":"en-CA",{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}).format(new Date(subscription.expires_at));
    rows.push([fr?"Date d’expiration":"Expiry date",expiry]);
   }
  }
  const escape=(value:string)=>value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]||char));
  const htmlContent=`<!doctype html><html lang="${fr?"fr":"en"}"><body style="background:#090b13;padding:24px;font-family:Arial,sans-serif;color:#f5ecf7"><table role="presentation" style="max-width:560px;width:100%;margin:auto;background:#171422;border:1px solid #574563;border-top:3px solid #dab77c;border-radius:16px"><tr><td style="padding:28px"><img src="https://mykioo.pages.dev/MYKIOO-Email-Logo.png" width="90" alt="MYKIOO"><h1 style="color:#e6c38d;font-size:26px">${title}</h1><p>${intro}</p><table style="width:100%;background:#211b2d">${rows.map(([label,value])=>`<tr><td style="padding:12px;vertical-align:top">${label}</td><td style="padding:12px;word-break:break-all;white-space:pre-wrap">${label===(fr?"Lien EPG (guide TV)":"EPG URL (TV guide)")?`<a href="${escape(value)}" style="color:#e6c38d">${escape(value)}</a>`:escape(value)}</td></tr>`).join("")}</table><p><a href="${origin}" style="color:#e6c38d">${fr?"Ouvrir MYKIOO et les guides d’installation":"Open MYKIOO and the setup guides"}</a></p></td></tr></table></body></html>`;
  sendStarted=true;
  const sent=await fetch(((Deno.env.get("SUPABASE_URL")||"")+"/functions/v1/mykioo-email-dispatch?route=email"),{method:"POST",headers:{"api-key":mailerKey,"Content-Type":"application/json"},body:JSON.stringify({
   sender:{email:template.sender.email,name:"MYKIOO"},to:[{email:member.email}],subject:"MYKIOO | "+title,
   htmlContent,textContent:[title,intro,...rows.map(([label,value])=>label+": "+value),origin].join("\n"),
   tags:["mykioo",updated?"subscription-updated":"order-completed"]
  })});
  sendRejected=!sent.ok;
  const result=await sent.json();
  if(!sent.ok||!result.messageId)throw Error("Email provider confirmation unavailable");
  const sentAt=new Date().toISOString();
  const {error:recordError}=await db.from("mykioo_subscription_email_log")
   .update({state:"sent",sent_at:sentAt,provider_message_id:String(result.messageId),updated_at:sentAt}).eq("id",attemptId);
  if(recordError)console.error("MYKIOO email accepted but tracking update failed",attemptId);
  return "accepted";
 }catch{
  const state=sendStarted&&!sendRejected?"unknown":"failed";
  await db.from("mykioo_subscription_email_log").update({state,updated_at:new Date().toISOString()}).eq("id",attemptId);
  console.error("MYKIOO credential email confirmation",state,subscriptionId);
  return state;
 }
}

Deno.serve(async (req) => {
 const requestOrigin=req.headers.get("Origin")||"";
 const requestCors={...cors,"Access-Control-Allow-Origin":allowedOrigins.has(requestOrigin)?requestOrigin:origin};
 const response=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...requestCors,"Content-Type":"application/json","Cache-Control":"no-store"}});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:requestCors});
 if(req.method!=="POST")return response({error:"Method not allowed"},405);
 if(!allowedOrigins.has(requestOrigin))return response({error:"Origin not allowed"},403);
 const authorization=req.headers.get("Authorization")||"";
 if(!authorization.startsWith("Bearer "))return response({error:"Sign in required"},401);
 const url=Deno.env.get("SUPABASE_URL"),secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!secret)return response({error:"Server unavailable"},503);
 const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const {data:{user},error:identityError}=await db.auth.getUser(authorization.slice(7));
  if(identityError||!user)return response({error:"Sign in again"},401);
  const {data:actor,error:actorError}=await db.from("mykioo_members").select("role,status").eq("user_id",user.id).maybeSingle();
  if(actorError||actor?.role!=="owner"||actor.status!=="approved"||user.app_metadata?.mykioo_role!=="owner")
   return response({error:"Owner permission required"},403);
  const data=await req.json().catch(()=>null);
  if(!data||typeof data!=="object")return response({error:"Invalid request"},400);
  if(data.action==="get_email_status"){
   if(!uuid(data.subscription_id))return response({error:"Select a valid subscription."},400);
   const {data:sub,error:subError}=await db.from("mykioo_subscriptions")
    .select("id,member_id,updated_at").eq("id",data.subscription_id).maybeSingle();
   if(subError||!sub)return response({error:"Subscription not found."},404);
   const [direct,requests]=await Promise.all([
    db.from("mykioo_subscription_email_log")
     .select("state,created_at,sent_at,subscription_updated_at").eq("subscription_id",sub.id)
     .order("created_at",{ascending:false}).limit(1).maybeSingle(),
    db.from("mykioo_subscription_requests").select("id").eq("subscription_id",sub.id).eq("member_id",sub.member_id)
   ]);
   if(direct.error||requests.error)return response({error:"Email status could not be checked."},503);
   let latest=direct.data;
   const requestIds=(requests.data||[]).map((row:{id:string})=>row.id);
   if(requestIds.length){
    const queued=await db.from("mykioo_completion_email_log").select("state,created_at,sent_at")
     .eq("user_id",sub.member_id).in("entity_id",requestIds).in("kind",["subscription","renewal"])
     .order("created_at",{ascending:false}).limit(1).maybeSingle();
    if(queued.error)return response({error:"Completion email status could not be checked."},503);
    if(queued.data&&(!latest||Date.parse(queued.data.created_at)>Date.parse(latest.created_at)))latest=queued.data;
   }
   if(!latest)return response({ok:true,email:{state:"unknown",sent_at:null,outdated:false}});
   let state=latest.state;
   if(state==="sending"&&Date.now()-Date.parse(latest.created_at)>5*60000)state="unknown";
   const outdated=state==="sent"&&(latest.subscription_updated_at
    ?Date.parse(latest.subscription_updated_at)<Date.parse(sub.updated_at)
    :Date.parse(latest.sent_at||latest.created_at)<Date.parse(sub.updated_at));
   return response({ok:true,email:{state,sent_at:latest.sent_at||null,outdated}});
  }
  if(data.action==="resend_login_details"){
   const subscriptionId=data.subscription_id;
   if(!uuid(subscriptionId))return response({error:"Select a valid subscription."},400);
   const {data:sub,error:subError}=await db.from("mykioo_subscriptions")
     .select("id,member_id,status,service_username").eq("id",subscriptionId).maybeSingle();
   if(subError||!sub||sub.status!=="active"||!sub.service_username)
     return response({error:"Only active subscriptions with a service login can receive a resend."},409);
   // The recipient is the saved member email; no address or password comes from browser input.
   const {count,error:rateError}=await db.from("mykioo_audit_logs").select("id",{count:"exact",head:true})
     .eq("action","subscription_login_email_resent").eq("entity_id",subscriptionId)
     .gte("created_at",new Date(Date.now()-15*60000).toISOString());
   if(rateError)return response({error:"Unable to verify resend limit."},503);
   if((count||0)>=3)return response({error:"Resend limit reached. Please try again later."},429);
   const notification=await emailCredentials(db,sub.id,sub.member_id);
   await db.from("mykioo_audit_logs").insert({actor_id:user.id,action:"subscription_login_email_resent",
     entity_type:"subscription",entity_id:sub.id,
     details:{member_id:sub.member_id,email_accepted:notification==="accepted"}});
   return response(notification==="accepted"
     ?{ok:true,notification:"accepted",message:"Credentials email accepted for delivery. Ask member to check Inbox and Spam."}
     :{ok:false,notification,error:notification==="unknown"
      ?"Email send confirmation is unavailable. Check email status before retrying."
      :"Unable to resend credentials. Verify the stored login and SMTP configuration."},
     notification==="accepted"?200:503);
  }
  if(data.action==="save"){
   const member_id=data.member_id, id=data.id;
   if(!uuid(member_id)||id&&!uuid(id))return response({error:"Invalid member or subscription ID"},400);
   const requestId=data.request_id||null;
   let requestedHost;
   if(data.service_host){
    try{const host=new URL(data.service_host);if(!["http:","https:"].includes(host.protocol)||host.username||host.password)throw Error();requestedHost=host.origin}catch{return response({error:"Enter a valid HTTP or HTTPS service host."},400)}
   }
   let epgUrl: string|null|undefined;
   if(Object.hasOwn(data,"epg_url")){
    if(typeof data.epg_url!=="string")return response({error:"Enter a valid HTTP or HTTPS EPG URL."},400);
    epgUrl=data.epg_url.trim()||null;
    if(epgUrl){
     try{const parsed=new URL(epgUrl);if(epgUrl.length>4096||!["http:","https:"].includes(parsed.protocol)||parsed.username||parsed.password)throw Error();}
     catch{return response({error:"Enter a valid HTTP or HTTPS EPG URL."},400)}
    }
   }
   if(requestId&&!uuid(requestId))return response({error:"Invalid request ID"},400);
   let pendingRequest=null;
   let paymentInvoice=null;
   if(requestId){
    const {data:requested,error:requestError}=await db.from("mykioo_subscription_requests")
      .select("id,member_id,status,request_type,renewal_subscription_id,contract_days,device_count,preferred_payment_method").eq("id",requestId).maybeSingle();
    if(requestError||!requested||requested.member_id!==member_id||!["pending","in_review"].includes(requested.status))
      return response({error:"This request cannot be completed for the selected member."},409);
    pendingRequest=requested;
    if(requested.request_type==="trial"&&(
      requested.contract_days!==1||requested.device_count!==1||
      requested.preferred_payment_method!==null||Number(data.contract_days)!==1||
      Number(data.device_count)!==1||data.status!=="active"))
      return response({error:"Free trials must be activated for one device and exactly 24 hours, without payment."},409);
    if(requested.preferred_payment_method){
     const {data:paidInvoice,error:paymentError}=await db.from("mykioo_billing_invoices")
       .select("id,state,amount_due,currency,refund_amount").eq("request_id",requestId).eq("member_id",member_id)
       .in("state",["paid","partially_refunded"]).maybeSingle();
     if(paymentError)return response({error:"Unable to verify the invoice. Try again."},503);
     if(!paidInvoice)return response({error:"Payment must be verified in Billing before completing this request."},409);
     paymentInvoice=paidInvoice;
     if(paidInvoice.state==="paid"&&Number(data.contract_days)!==Number(requested.contract_days))
       return response({error:"The selected duration must match the paid request unless a partial refund/price adjustment is recorded first."},409);
    }
    if(requested.request_type==="renewal"&&requested.renewal_subscription_id!==id)
      return response({error:"Renewal must update its existing subscription."},409);
    if(requested.request_type!=="renewal"&&id)
      return response({error:"A new request must create a new subscription."},409);
   }
   if(id&&!uuid(id))return response({error:"Invalid subscription ID"},400);
   const isRenewal=Boolean(pendingRequest?.request_type==="renewal");
   const {data:member,error:memberError}=await db.from("mykioo_members").select("user_id,role,status").eq("user_id",member_id).maybeSingle();
   if(memberError||!member||(member.role!=="member"&&!(member.role==="owner"&&member.user_id===user.id)))return response({error:"Member not found or not eligible"},404);
   if(pendingRequest?.request_type==="trial"&&member.status!=="approved")
     return response({error:"Approve the member account before activating the free trial."},409);
   if(pendingRequest?.request_type==="trial"&&data.generate_trial===true){
    const token=Deno.env.get("MYPANEL_API_TOKEN"),panelKey=await encryptionKey();
    if(!token||!panelKey)return response({error:"Panel token or credential encryption is not configured."},503);
    const {data:existing,error:lookupError}=await db.from("mykioo_panel_trials").select("*").eq("request_id",requestId).maybeSingle();
    if(lookupError)return response({error:"Unable to check trial creation status."},503);
    let generated;
    if(existing){
     if(existing.state!=="ready")return response({error:"Trial creation is pending or needs panel review. Check the panel before retrying to avoid a duplicate trial."},409);
     generated=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:fromB64(existing.iv),additionalData:new TextEncoder().encode(requestId)},panelKey,fromB64(existing.cipher_text))));
    }else{
     const {error:claimError}=await db.from("mykioo_panel_trials").insert({request_id:requestId});
     if(claimError)return response({error:"Trial creation has already started. Refresh before retrying."},409);
     try{
      const panelUrl=new URL("https://api.mypanel.cx/api/auto/create");
      panelUrl.search=new URLSearchParams({api_token:token,template:"100003981663766",device_type:"m3u",period:"0",note:"MYKIOO "+requestId}).toString();
      const panelResponse=await fetch(panelUrl,{headers:{"X-Requested-With":"XMLHttpRequest"},signal:AbortSignal.timeout(20000)});
      const result=await panelResponse.json();
      if(!panelResponse.ok||result.success!==true||!result.data?.m3u_link)throw Error("Panel creation was not confirmed");
      const playlist=new URL(result.data.m3u_link);
      const username=playlist.searchParams.get("username"),password=playlist.searchParams.get("password");
      if(!username||!password||!["http:","https:"].includes(playlist.protocol))throw Error("Panel credentials missing");
      generated={username,password,host:playlist.origin,reference:String(result.data.user_id),starts_at:new Date().toISOString(),expires_at:new Date(Date.now()+86400000).toISOString()};
      const nonce=crypto.getRandomValues(new Uint8Array(12));
      const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,additionalData:new TextEncoder().encode(requestId)},panelKey,new TextEncoder().encode(JSON.stringify(generated)));
      const {error:storeError}=await db.from("mykioo_panel_trials").update({state:"ready",host:generated.host,iv:b64(nonce),cipher_text:b64(new Uint8Array(cipher))}).eq("request_id",requestId);
      if(storeError)throw Error("Panel result could not be saved");
     }catch{
      return response({error:"Trial creation needs panel review. A line may have been created. Check the panel before retrying."},409);
     }
    }
    if(Date.parse(generated.expires_at)<=Date.now())return response({error:"This generated trial has expired. Review it in the panel."},409);
    requestedHost=generated.host;
    Object.assign(data,{service_username:generated.username,service_password:generated.password,service_host:generated.host,supplier_reference:generated.reference,starts_at:generated.starts_at,expires_at:generated.expires_at});
   }
   const service_name=limitText(data.service_name,80),
         service_username=limitText(data.service_username,160),supplier_reference=limitText(data.supplier_reference,160);
   const password=typeof data.service_password==="string"?data.service_password:"";
   if(password.length>256||(/[\x00-\x1f\x7f]/).test(password))return response({error:"Invalid service password"},400);
   // Refuse password writes until the server-side encryption key is configured.
   const key=password?await encryptionKey():null;
   if(password&&!key)return response({error:"Encrypted credential storage must be configured by the owner first."},503);
   if(requestId&&!isRenewal&&(!service_username||!password)){
     return response({error:"To complete a new member request, enter both the service username and password."},400);
   }
   const contract_days=data.contract_days==null?null:Number(data.contract_days);
   const device_count=Number(data.device_count??pendingRequest?.device_count??1);
   if(!Number.isInteger(device_count)||device_count<1||device_count>5)
     return response({error:"Choose between 1 and 5 devices."},400);
   if(pendingRequest?.preferred_payment_method&&paymentInvoice?.state==="paid"&&device_count!==Number(pendingRequest.device_count))
     return response({error:"Device count must match the paid request unless a partial refund/price adjustment is recorded first."},409);
   if(pendingRequest?.preferred_payment_method&&paymentInvoice?.state==="partially_refunded"&&
      (device_count!==Number(pendingRequest.device_count)||contract_days!==Number(pendingRequest.contract_days))){
     if(![365,730].includes(Number(contract_days)))return response({error:"Corrected paid packages must be 12 or 24 months."},409);
     const {data:correctPrice,error:priceError}=await db.from("mykioo_package_prices")
       .select("price_cad,price_usd").eq("contract_days",Number(contract_days)).eq("device_count",device_count).maybeSingle();
     if(priceError||!correctPrice)return response({error:"Unable to verify the corrected package price."},503);
     const originalPaid=Number(paymentInvoice.amount_due);
     const refundAmount=Number(paymentInvoice.refund_amount||0);
     const adjustedPaid=Number((originalPaid-refundAmount).toFixed(paymentInvoice.currency==="BTC"?8:2));
     const expected=paymentInvoice.currency==="USD"?Number(correctPrice.price_usd):
       paymentInvoice.currency==="CAD"?Number(correctPrice.price_cad):null;
     if(expected===null)return response({error:"Correcting package details after a partial crypto refund requires a new order."},409);
     if(Math.abs(adjustedPaid-expected)>0.01)
       return response({error:"The adjusted paid total must match the corrected package price. Update the refund amount in Billing first."},409);
   }
   if(contract_days!==null&&![1,30,90,183,365,730].includes(contract_days))return response({error:"Invalid contract duration"},400);
   const status=data.status;
   if(!service_name||service_name.length>80||service_username.length>160||supplier_reference.length>160||
      !["pending","active","expired","suspended","cancelled"].includes(status))
      return response({error:"Invalid subscription details"},400);
   function dateValue(v:unknown){if(!v)return null;if(typeof v!=="string"||Number.isNaN(Date.parse(v)))throw Error("Invalid date");return new Date(v).toISOString();}
   const starts_at=dateValue(data.starts_at),expires_at=dateValue(data.expires_at);
   if(starts_at&&expires_at&&Date.parse(expires_at)<Date.parse(starts_at))return response({error:"End date must not precede start date"},400);
   if(contract_days&&(!starts_at||!expires_at))return response({error:"A contract requires both a start date and an expiry date."},400);
   // Renewal reuses its subscription and stored credentials; do not change the original start date.
   let subscriptionStart=starts_at;
   let finalExpiry=expires_at;
   if(isRenewal){
     const {data:previous,error:previousError}=await db.from("mykioo_subscriptions")
       .select("id,member_id,starts_at,expires_at,service_username").eq("id",id).eq("member_id",member_id).maybeSingle();
     if(previousError||!previous)return response({error:"Original subscription not found"},404);
     if(!previous.service_username)return response({error:"Original service login is missing; please edit the subscription first."},409);
     if(!contract_days||!expires_at)return response({error:"Please select a contract duration and expiry date."},400);
     if(previous.expires_at&&Date.parse(expires_at)<=Date.parse(previous.expires_at))
       return response({error:"Renewal must extend the existing expiry date."},400);
     subscriptionStart=previous.starts_at||starts_at;
   }
   // Complete renewals atomically: update the original subscription, capture both expiry
   // dates, fulfill the request and record the audit event in one database transaction.
   if(isRenewal){
     let replacementCredential: {p_credential_iv:string,p_credential_cipher:string}|undefined;
     if(password&&key){
       const nonce=crypto.getRandomValues(new Uint8Array(12));
       const encrypted=await crypto.subtle.encrypt(
         {name:"AES-GCM",iv:nonce,additionalData:new TextEncoder().encode(id)},
         key,new TextEncoder().encode(password)
       );
       replacementCredential={p_credential_iv:b64(nonce),p_credential_cipher:b64(new Uint8Array(encrypted))};
     }
     const {data:renewed,error:renewalError}=await db.rpc("mykioo_complete_subscription_with_details",{p_details:{kind:"renewal",service_host:requestedHost,epg_url:epgUrl,...replacementCredential,
       p_request_id:requestId,p_member_id:member_id,p_subscription_id:id,p_actor_id:user.id,
       p_service_name:service_name,p_service_username:service_username,
       p_supplier_reference:supplier_reference||null,p_status:status,
       p_contract_days:contract_days,p_expires_at:finalExpiry
     }});
     if(renewalError){
       console.error("MYKIOO atomic renewal failed",renewalError.code||"unknown");
       const known=[
         "Renewal request is no longer pending",
         "Renewal request does not match its subscription",
         "Original subscription not found",
         "Original service login is missing",
         "Renewal must extend the existing expiry date",
         "Invalid renewal details"
       ].find(message=>String(renewalError.message||"").includes(message));
       return response({error:known||"Unable to complete renewal. No subscription dates were changed."},
         known?409:500);
     }
     if(!renewed?.subscription)return response({error:"Renewal result was unavailable. Please refresh before retrying."},500);
     // The database completion trigger queues one retryable credential email.
     return response({ok:true,subscription:renewed.subscription,notification:"queued"});
   }
   // Complete new requests atomically with the same row lock used for cancellation
   // approval. Encrypt credentials before starting the database transaction.
   if(requestId&&!isRenewal){
     if(!key||!password)return response({error:"Service credentials are required to complete this request"},400);
     const subscriptionId=crypto.randomUUID();
     const nonce=crypto.getRandomValues(new Uint8Array(12));
     const encrypted=await crypto.subtle.encrypt(
       {name:"AES-GCM",iv:nonce,additionalData:new TextEncoder().encode(subscriptionId)},
       key,new TextEncoder().encode(password)
     );
     const {data:completed,error:completeError}=await db.rpc("mykioo_complete_subscription_with_details",{p_details:{kind:"new",service_host:requestedHost,epg_url:epgUrl,
       p_request_id:requestId,p_member_id:member_id,p_actor_id:user.id,
       p_subscription_id:subscriptionId,p_service_name:service_name,
       p_service_username:service_username,p_supplier_reference:supplier_reference||null,
       p_status:status,p_contract_days:contract_days,p_starts_at:starts_at,
       p_expires_at:expires_at,p_credential_iv:b64(nonce),
       p_credential_cipher:b64(new Uint8Array(encrypted))
     }});
     if(completeError){
       const message=String(completeError.message||"");
       if(message.includes("Request already cancelled, completed or unavailable"))
         return response({error:"The request was cancelled or already completed. Refresh before retrying."},409);
       console.error("MYKIOO atomic new subscription completion failed",completeError.code||"unknown");
       return response({error:"Could not complete the request. No subscription was created."},500);
     }
     // Prevent a second, competing message: the completion queue sends login details.
     return response({ok:true,subscription:completed?.subscription,notification:"queued"});
   }
   const payload={...(requestedHost?{service_host:requestedHost}:{}),...(epgUrl!==undefined?{epg_url:epgUrl}:{}),member_id,service_name,contract_days,device_count,device_label:null,service_username:service_username||null,
      supplier_reference:supplier_reference||null,status,starts_at:subscriptionStart,expires_at:finalExpiry,updated_at:new Date().toISOString()};
   let query=id?db.from("mykioo_subscriptions").update(payload).eq("id",id).eq("member_id",member_id):
     db.from("mykioo_subscriptions").insert(payload);
   const {data:record,error:saveError}=await query.select("id,member_id,service_name,device_label,service_username,status,starts_at,expires_at").single();
   if(saveError)return response({error:"Unable to save subscription"},500);
   if(password&&key){
     const nonce=crypto.getRandomValues(new Uint8Array(12));
     const plain=new TextEncoder().encode(password);
     const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,additionalData:new TextEncoder().encode(record.id)},key,plain);
     const {error:credentialError}=await db.from("mykioo_subscription_credentials").upsert({
       subscription_id:record.id,iv:b64(nonce),cipher_text:b64(new Uint8Array(encrypted)),updated_at:new Date().toISOString()
     },{onConflict:"subscription_id"});
     if(credentialError)return response({error:"Subscription saved but secure credential storage failed; please retry."},500);
     const {error:flagError}=await db.from("mykioo_subscriptions").update({has_password:true}).eq("id",record.id);
     if(flagError)return response({error:"Password encrypted but visibility flag update failed; please retry."},500);
   }

   if(requestId){
     const {data:fulfilled,error:fulfillmentError}=await db.from("mykioo_subscription_requests")
       .update({status:"fulfilled",subscription_id:record.id,completed_at:new Date().toISOString(),updated_at:new Date().toISOString()})
       .eq("id",requestId).eq("member_id",member_id).in("status",["pending","in_review"])
       .select("id").maybeSingle();
     if(fulfillmentError||!fulfilled){
       return response({error:"Subscription created but the request could not be marked complete. Contact support before retrying."},500);
     }
   }
   await db.from("mykioo_audit_logs").insert({actor_id:user.id,action:isRenewal?"subscription_renewed":id?"subscription_updated":"subscription_created",
    entity_type:"subscription",entity_id:record.id,details:{member_id,service_name,status}});
   // Request completion emails are queued by the database. Manual saves send here.
   const sendUpdate=Boolean(id)&&data.notify_member===true;
   const sendNew=!id&&data.notify_member!==false&&status==="active"&&Boolean(service_username)&&Boolean(password);
   const notification=sendUpdate||sendNew
    ?await emailCredentials(db,record.id,member_id,sendUpdate):null;
   return response({ok:true,subscription:record,...(notification?{notification}:{})});
  }
  return response({error:"Unknown action"},400);
 }catch(err){console.error("MYKIOO subscription error",err instanceof Error?err.message:"unknown");
 return response({error:err instanceof Error&&err.message==="Invalid date"?"Invalid date":"Unable to save subscription"},400);}
});
