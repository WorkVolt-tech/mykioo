import InvitationRenewal from './InvitationRenewal';
import WebsiteAnnouncements from './WebsiteAnnouncements';
import {MemberSupportFAQ} from './SupportFAQ';
import TroubleshootingAssistant from './TroubleshootingAssistant';
import {MemberSetupGuides} from './SetupGuides';
import {uploadSupportScreenshot,validateSupportScreenshots,SCREENSHOT_INITIAL_MAX} from './SupportScreenshots';
import {RelatedIssue} from './SupportIssues';
import {useNotifications,NotificationCenter} from './NotificationCenter';
import {useServiceAlerts,ServiceAlertBanner,ServiceAlertHistory} from './ServiceAlerts';
import {ExpiryAlerts} from './ExpiryAlerts';
import SubscriptionRequests from './SubscriptionRequests';
import SubscriptionDirectory from './SubscriptionDirectory';
import SubscriptionHealth from './SubscriptionHealth';
import PasswordSettings from './PasswordSettings';
import InvitationAcceptance from './InvitationAcceptance';
import MemberInvitations from './MemberInvitations';
import {MemberBilling} from './Billing';
import {useSupportUnread} from './useSupportUnread';
import SupportThread from './SupportThread';
import React,{useEffect,useRef,useState} from 'react';
import {usePageSection} from './usePageSection';
import {useResumeScroll} from './useResumeScroll';
import {LockKeyhole,Mail,MailPlus,Eye,EyeOff,ArrowRight,ShieldCheck,LogOut,UserRound,CalendarDays,History,LifeBuoy,BookOpen,RefreshCw,Bell,Clock3,CheckCircle2,AlertCircle,Menu,X,Sparkles,Ticket,MonitorPlay,Download,UsersRound} from 'lucide-react';
import {supabase,configured} from './supabase';
import mykiooLogo from './logo-base64.txt?raw';
const LOGO_WEBP = '/MYKIOO-Logo.webp';
const LOGO_FALLBACK = 'data:image/png;base64,' + mykiooLogo.trim();
function logoFallback(event) {
  const image = event.currentTarget;
  if (image.src !== LOGO_FALLBACK) image.src = LOGO_FALLBACK;
}
import AdminDashboard from './AdminDashboard.jsx';
import {useAgentAccess,AgentDashboard,AgentCustomerDashboard} from './AgentAccess.jsx';
import {AgentPackages} from './AgentPackages.jsx';

function Brand({compact=false}) {return <div className={'brand brand-image '+(compact?'brand-small':'')}><img className="logo-image" src={LOGO_WEBP} onError={logoFallback} alt="MYKIOO" /></div>}
function Button({children,...props}){return <button className="button" {...props}>{children}</button>}
function Login({onLogin,language='en',onLanguageChange,recoveryComplete=false}){const tr=(en,fr)=>language==='fr'?fr:en;
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[companyWebsite,setCompanyWebsite]=useState(''),[visible,setVisible]=useState(false),[loading,setLoading]=useState(false),[mode,setMode]=useState(()=>new URLSearchParams(window.location.search).has('reset_password')?'reset':'login'),[message,setMessage]=useState(()=>recoveryComplete?'Password changed successfully. Sign in with your new password.':'');
 async function submit(e){e.preventDefault();setMessage('');if(!configured){setMessage('Site setup is in progress. Member sign-in is not available yet.');return;}if(companyWebsite.trim()){setMessage(mode==='reset'?tr('If the address is registered, a password reset link will arrive by email. Check your inbox and spam folder.','Si cette adresse est inscrite, vous recevrez un lien de réinitialisation par courriel. Vérifiez votre boîte de réception et vos indésirables.'):tr('Unable to sign in. Check your details or contact support.','Connexion impossible. Vérifiez vos informations ou contactez l’assistance.'));return;}setLoading(true);try{if(mode==='reset'){const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+'/?reset_password=1'});if(error)throw error;setMessage(tr('If the address is registered, a password reset link will arrive by email. Check your inbox and spam folder.','Si cette adresse est inscrite, vous recevrez un lien de réinitialisation par courriel. Vérifiez votre boîte de réception et vos indésirables.'));
    }else{const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;onLogin();}}catch(err){setMessage(mode==='login'?tr('Unable to sign in. Check your details or contact support.','Connexion impossible. Vérifiez vos informations ou contactez l’assistance.'):err.message)}finally{setLoading(false)}}
 return <div className="entrance"><div className="aura aura-one"/><div className="aura aura-two"/><header className="topbar"><Brand compact/><div className="topbar-right"><div className="mykioo-language-switch" role="group" aria-label="Website language"><button type="button" className={language==='en'?'selected':''} onClick={()=>onLanguageChange('en')}>EN</button><button type="button" className={language==='fr'?'selected':''} onClick={()=>onLanguageChange('fr')}>FR</button></div><span className="top-private"><LockKeyhole size={13}/> PRIVATE MEMBERSHIP</span></div></header><main className="entrance-main"><WebsiteAnnouncements language={language} audience="guest"/><div className="eyebrow"><Sparkles size={14}/> {tr('BY INVITATION ONLY','SUR INVITATION UNIQUEMENT')}</div><h1>{tr('Your world.','Votre univers.')}<br/><em>{tr('Your entertainment.','Votre divertissement.')}</em></h1><p className="intro">{tr('A private experience, reserved for our members.','Une expérience privée, réservée à nos membres.')}</p><form className="auth-card" onSubmit={submit}><label className="mykioo-honeypot" aria-hidden="true" style={{position:'absolute',left:'-10000px',width:1,height:1,overflow:'hidden',opacity:0,pointerEvents:'none'}}>Company website (leave blank)<input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={companyWebsite} onChange={e=>setCompanyWebsite(e.target.value)}/></label><div className="auth-heading"><div className="auth-icon"><LockKeyhole size={23}/></div><h2>{mode==='login'?tr('Welcome back','Bon retour'):tr('Reset your password','Réinitialiser votre mot de passe')}</h2><p>{mode==='login'?tr('Sign in to your private member space.','Connectez-vous à votre espace membre privé.'):tr('Enter your account email to request a reset.','Entrez votre courriel pour réinitialiser votre mot de passe.')}</p></div><label htmlFor="email">{tr('Email address','Adresse courriel')}</label><div className="field"><Mail size={18}/><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required/></div>{mode==='login'&&<><div className="label-row"><label htmlFor="password">{tr('Password','Mot de passe')}</label><button type="button" className="text-button" onClick={()=>{setMode('reset');setMessage('')}}>{tr('Forgot password?','Mot de passe oublié?')}</button></div><div className="field"><LockKeyhole size={18}/><input id="password" type={visible?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder={tr('Enter your password','Entrez votre mot de passe')} autoComplete="current-password" required/><button type="button" className="eye-button" onClick={()=>setVisible(!visible)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></>}{message&&<div className="message" role="status"><AlertCircle size={16}/>{message}</div>}<Button type="submit" disabled={loading}>{loading?tr('Please wait…','Veuillez patienter…'):mode==='login'?tr('Enter MYKIOO','Entrer dans MYKIOO'):tr('Send recovery email','Envoyer le courriel de récupération')}<ArrowRight size={18}/></Button>{mode==='reset'&&<button type="button" className="back-button" onClick={()=>{setMode('login');setMessage('')}}>{tr('Return to sign in','Retour à la connexion')}</button>}<div className="auth-foot"><ShieldCheck size={15}/> {tr('Access is individually authorized','Accès autorisé individuellement')}</div></form><InvitationRenewal language={language}/><p className="invite-note">{tr('Don\'t have an invitation?','Pas d’invitation?')} <span>{tr('Membership is by invitation only.','Adhésion sur invitation uniquement.')}</span></p></main><footer className="footer"><span>© {new Date().getFullYear()} MYKIOO</span><span><LockKeyhole size={12}/> {tr('Private & secure access','Accès privé et sécurisé')}</span></footer></div>
}
const memberSections=['Overview','Subscription','My subscriptions','Payments','Setup guides','Support','Invitations','Notifications','My profile'];

function Shell({user,member,subscriptions,logout,language='en',onLanguageChange,onNameSaved,agent=null}){const agentSection=agent?.status==='active'?'Agent workspace':'Become an Agent';const nav=['Overview',...memberSections.slice(1),agentSection];const ticketFileInputRef=useRef(null);const {notifications,unread:notificationUnread,markRead:markNotificationRead,clearNotifications:clearNotifications}=useNotifications(user.id);const [serviceAlerts]=useServiceAlerts();const tr=(en,fr)=>language==='fr'?fr:en;const [active,setActive]=usePageSection(nav,'Overview','member:'+user.id),[helpView,setHelpView]=useState('start'),[mobile,setMobile]=useState(false),[editName,setEditName]=useState(member.display_name||''),[profileError,setProfileError]=useState(''),[profileNotice,setProfileNotice]=useState(''),[profileSaving,setProfileSaving]=useState(false),[tickets,setTickets]=useState([]),[ticketSubject,setTicketSubject]=useState(''),[ticketCategory,setTicketCategory]=useState('other'),[ticketDevice,setTicketDevice]=useState(''),[ticketApp,setTicketApp]=useState(''),[ticketErrorDetails,setTicketErrorDetails]=useState(''),[ticketMessage,setTicketMessage]=useState(''),[ticketFiles,setTicketFiles]=useState([]),[ticketFileError,setTicketFileError]=useState(''),[ticketLoading,setTicketLoading]=useState(false),[ticketSaving,setTicketSaving]=useState(false),[ticketError,setTicketError]=useState(''),[ticketNotice,setTicketNotice]=useState('');const {counts:unreadCounts,total:unreadTotal,sync:syncUnread}=useSupportUnread(user.id,tickets);useResumeScroll('member:'+user.id,active);useEffect(()=>{
 if(!mobile)return;
 const onEscape=e=>{if(e.key==='Escape')setMobile(false)};
 document.addEventListener('keydown',onEscape);
 return()=>document.removeEventListener('keydown',onEscape);
},[mobile]);async function loadTickets({silent=false}={}){
 if(!silent){setTicketLoading(true);setTicketError('');}
 try{
  const {data,error}=await supabase.from('mykioo_support_tickets')
   .select('id,subject,message,status,category,device_type,app_name,error_details,main_issue_id,created_at,updated_at')
   .eq('member_id',user.id).order('created_at',{ascending:false}).limit(50);
  if(error)throw error;
  setTickets(data||[]);
 }catch(e){setTicketError(tr('Unable to load support requests.','Impossible de charger vos demandes d’assistance.'))}
 finally{if(!silent)setTicketLoading(false)}
}
useEffect(()=>{
 if(!supabase)return;
 let mounted=true;
 let fetching=false;
 async function reload(){
   if(!mounted||fetching)return;
   fetching=true;
   try{
     const {data,error}=await supabase.from('mykioo_support_tickets')
      .select('id,subject,message,status,category,device_type,app_name,error_details,main_issue_id,created_at,updated_at')
      .eq('member_id',user.id).order('created_at',{ascending:false}).limit(50);
     if(!error&&mounted)setTickets(data||[]);
   }finally{fetching=false}
 }
 loadTickets();
 const channel=supabase.channel('mykioo-my-tickets-'+user.id)
   .on('postgres_changes',{event:'*',schema:'public',table:'mykioo_support_tickets',filter:'member_id=eq.'+user.id},reload)
   .subscribe(status=>{if(status==='SUBSCRIBED')reload()});
 const timer=window.setInterval(()=>{if(document.visibilityState==='visible')reload()},60000);
 const onResume=()=>{if(document.visibilityState==='visible')reload()};
 window.addEventListener('focus',onResume);
 window.addEventListener('online',onResume);
 document.addEventListener('visibilitychange',onResume);
 return()=>{
  mounted=false;
  clearInterval(timer);
  window.removeEventListener('focus',onResume);
  window.removeEventListener('online',onResume);
  document.removeEventListener('visibilitychange',onResume);
  supabase.removeChannel(channel);
 };
},[user.id]);
async function submitTicket(e){
 e.preventDefault();if(ticketSaving)return;
 const checked=validateSupportScreenshots(ticketFiles,SCREENSHOT_INITIAL_MAX);
 if(checked.error){setTicketFileError(tr('Choose up to 3 PNG, JPEG or WebP images, up to 4 MB each.','Choisissez jusqu’à 3 captures PNG, JPEG ou WebP de 4 Mo chacune maximum.'));return}
 setTicketSaving(true);setTicketError('');setTicketNotice('');setTicketFileError('');
 try{
  const {data:{session},error:authError}=await supabase.auth.getSession();
  if(authError||!session)throw new Error(tr('Please sign in again.','Veuillez vous reconnecter.'));
  const response=await fetch('https://porpqvphytecuidomcgy.supabase.co/functions/v1/mykioo-support',{
   method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token,'apikey':import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},
   body:JSON.stringify({action:'create_ticket',subject:ticketSubject.trim(),message:ticketMessage.trim(),category:ticketCategory,device_type:ticketDevice||null,app_name:ticketApp.trim()||null,error_details:ticketErrorDetails.trim()||null})
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok||!result.ok)throw new Error(result.error||tr('Request could not be submitted.','Impossible d’envoyer la demande.'));
  let uploaded=0;let firstUploadError='';
  if(ticketFiles.length&&result.ticket?.id){
   for(const file of ticketFiles){
    try{await uploadSupportScreenshot(result.ticket.id,file);uploaded++}
    catch(err){if(!firstUploadError)firstUploadError=err?.message||'Screenshot upload failed.'}
   }
  }
  setTicketSubject('');setTicketCategory('other');setTicketDevice('');setTicketApp('');setTicketErrorDetails('');setTicketMessage('');setTicketFiles([]);
  if(ticketFileInputRef.current)ticketFileInputRef.current.value='';
  setTicketNotice(tr('Your request was submitted. Please allow up to 24 hours for an initial reply. You can follow its status below.','Votre demande a été envoyée. Veuillez prévoir un délai allant jusqu’à 24 heures pour une première réponse. Vous pouvez suivre son statut ci-dessous.')+(uploaded?' '+tr(uploaded+' screenshot(s) attached.',uploaded+' capture(s) jointe(s).'):''));
  if(firstUploadError)setTicketFileError(tr('Ticket created, but one or more screenshots could not be attached. Open the ticket to try uploading again.','La demande a été créée, mais une ou plusieurs captures n’ont pas pu être jointes. Ouvrez la demande pour réessayer.'));
  await loadTickets();
 }catch(err){setTicketError(err.message||tr('Request could not be submitted.','Impossible d’envoyer la demande.'))}
 finally{setTicketSaving(false)}
}
async function saveProfileName(e){
 e.preventDefault();setProfileError('');setProfileNotice('');
 const name=editName.trim().replace(/\s+/g,' ');
 if(name.length<2||name.length>40){setProfileError(tr('Use 2 to 40 characters.','Utilisez de 2 à 40 caractères.'));return}
 setProfileSaving(true);
 try{
  const {data:{session},error:authError}=await supabase.auth.getSession();
  if(authError||!session)throw new Error(tr('Please sign in again.','Veuillez vous reconnecter.'));
  const response=await fetch('https://porpqvphytecuidomcgy.supabase.co/functions/v1/mykioo-profile',{
   method:'POST',
   headers:{'Content-Type':'application/json','apikey':import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+session.access_token},
   body:JSON.stringify({display_name:name})
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok||!result.ok)throw new Error(result.error||tr('Could not save your name.','Impossible d’enregistrer le nom.'));
  setEditName(result.display_name);onNameSaved(result.display_name);
  setProfileNotice(tr('Your name has been updated.','Votre nom a été modifié.'));
 }catch(err){setProfileError(err.message||tr('Could not save your name.','Impossible d’enregistrer le nom.'))}
 finally{setProfileSaving(false)}
}
return <div className="dashboard">{mobile&&<button type="button" className="mykioo-mobile-nav-backdrop" onClick={()=>setMobile(false)} aria-label={tr('Close navigation','Fermer la navigation')}/>}<aside id="mykioo-member-navigation" className={'sidebar '+(mobile?'sidebar-open':'')}><button type="button" className="mykioo-mobile-nav-close" onClick={()=>setMobile(false)} aria-label={tr('Close menu','Fermer le menu')}><X size={23}/></button><Brand compact/><div className="side-section">{tr("MEMBER SPACE","ESPACE MEMBRE")}</div><nav>{nav.map(n=><button key={n} onClick={()=>{setActive(n);setMobile(false)}} className={'nav-button '+(active===n?'selected':'')}>{n==='Overview'?<Sparkles size={18}/>:n==='Subscription'?<CalendarDays size={18}/>:n==='My subscriptions'?<History size={18}/>:n==='Payments'?<Ticket size={18}/>:n==='Setup guides'?<BookOpen size={18}/>:n==='My profile'?<UserRound size={18}/>:n==='Invitations'?<MailPlus size={18}/>:n==='Notifications'?<Bell size={18}/>:n===('Agent workspace'===n||'Become an Agent'===n)?<UsersRound size={18}/>:<LifeBuoy size={18}/>} {n==='Support'&&unreadTotal>0&&<span className="mykioo-unread-dot">{unreadTotal>99?'99+':unreadTotal}</span>}{n==='Notifications'&&notificationUnread>0&&<span className="mykioo-unread-dot">{notificationUnread>99?'99+':notificationUnread}</span>} {tr(({Subscription:'Subscribe / Renew','My subscriptions':'My service'})[n]||n,({Overview:'Vue d’ensemble',Subscription:'S’abonner / Renouveler','My subscriptions':'Mon service',Payments:'Paiements','Setup guides':'Guides d’installation',Support:'Assistance',Notifications:'Notifications','My profile':'Mon profil',Invitations:'Invitations','Agent workspace':'Espace agent','Become an Agent':'Devenir agent'})[n])}</button>)}<a className="nav-button" href="/apps/" style={{textDecoration:'none'}}><Download size={18}/>{tr('App downloads','Télécharger les applications')}</a></nav><div className="sidebar-bottom"><div className="membership-pill"><ShieldCheck size={16}/> {agent?.status==='active'?tr("Approved member + Agent","Membre approuvé + Agent"):tr("Approved member","Membre approuvé")}</div><button className="nav-button" onClick={logout}><LogOut size={17}/> {tr("Sign out","Déconnexion")}</button></div></aside><nav className="mykioo-mobile-quicknav" aria-label={tr('Quick mobile navigation','Navigation mobile rapide')}>
 <button type="button" className={active==='Overview'?'active':''} aria-current={active==='Overview'?'page':undefined} onClick={()=>{setActive('Overview');setMobile(false)}}><Sparkles size={21}/><span>{tr('Home','Accueil')}</span></button>
 <button type="button" className={active==='My subscriptions'?'active':''} aria-current={active==='My subscriptions'?'page':undefined} onClick={()=>{setActive('My subscriptions');setMobile(false)}}><CalendarDays size={21}/><span>{tr('My service','Mon service')}</span></button>
 <a href="/apps/" aria-label={tr('App downloads','Télécharger les applications')}><Download size={21}/><span>{tr('Apps','Applis')}</span></a>
 <button type="button" className={active==='Support'?'active':''} aria-current={active==='Support'?'page':undefined} onClick={()=>{setActive('Support');setMobile(false)}}><LifeBuoy size={21}/><span>{tr('Help','Aide')}</span></button>
 <button type="button" className={mobile?'active':''} aria-expanded={mobile} aria-controls="mykioo-member-navigation" onClick={()=>setMobile(v=>!v)}><Menu size={21}/><span>{tr('More','Menu')}</span></button>
 </nav><div className="workspace"><header className="dash-header"><button type="button" className="menu-button" onClick={()=>setMobile(value=>!value)} aria-label={mobile?tr('Close menu','Fermer le menu'):tr('Open menu','Ouvrir le menu')} aria-expanded={mobile} aria-controls="mykioo-member-navigation">{mobile?<X/>:<Menu/>}<span className="mykioo-mobile-menu-label">{tr("Menu","Menu")}</span></button><span className="bread">MYKIOO <span>/ {tr(({Subscription:'Subscribe / Renew','My subscriptions':'My service'})[active]||active,({Overview:'Vue d’ensemble',Subscription:'S’abonner / Renouveler','My subscriptions':'Mon service',Payments:'Paiements','Setup guides':'Guides d’installation',Support:'Assistance',Notifications:'Notifications','My profile':'Mon profil',Invitations:'Invitations','Agent workspace':'Espace agent','Become an Agent':'Devenir agent'})[active])}</span></span><div className="header-user"><div className="mykioo-language-switch" role="group" aria-label="Website language"><button type="button" className={language==='en'?'selected':''} onClick={()=>onLanguageChange('en')}>EN</button><button type="button" className={language==='fr'?'selected':''} onClick={()=>onLanguageChange('fr')}>FR</button></div><button type="button" className="mykioo-bell-button" onClick={()=>setActive('Notifications')} aria-label={tr('Open notifications','Ouvrir les notifications')}><span className="mykioo-bell-wrap"><Bell size={18}/>{notificationUnread>0&&<span className="mykioo-unread-dot">{notificationUnread>99?'99+':notificationUnread}</span>}</span></button><span>{member.display_name||user.email?.split('@')[0]}</span><div className="avatar"><UserRound size={19}/></div></div></header><main className="dash-content"><WebsiteAnnouncements language={language} audience="member"/><div className="page-eyebrow"><Sparkles size={15}/> {tr("EXCLUSIVE MEMBER SPACE","ESPACE MEMBRE EXCLUSIF")}</div><h1>{active==='Overview'?tr('Welcome to MYKIOO, ','Bienvenue sur MYKIOO, ')+(member.display_name||user.email?.split('@')[0]):tr(({Subscription:'Subscribe / Renew','My subscriptions':'My service'})[active]||active,({Subscription:'S’abonner / Renouveler','My subscriptions':'Mon service',Payments:'Paiements','Setup guides':'Guides d’installation',Support:'Assistance','My profile':'Mon profil',Invitations:'Invitations','Agent workspace':'Espace agent','Become an Agent':'Devenir agent'})[active])}</h1><p className="page-sub">{active==='Overview'?tr('Everything about your membership, all in one place.','Toutes les informations sur votre adhésion, au même endroit.'):active==='Subscription'?tr('Choose your plan, pay and submit your request in one place.','Choisissez votre forfait, payez et envoyez votre demande au même endroit.'):active==='My subscriptions'?tr('View your services, request history and cancellation status.','Consultez vos services, votre historique et les demandes d’annulation.'):active==='Payments'?tr('Review invoices and send payments using your chosen method.','Consultez les factures et envoyez les paiements avec le mode choisi.'):active==='Setup guides'?tr('Find setup instructions and troubleshooting guides for your devices.','Consultez les guides d’installation et de dépannage pour vos appareils.'):active==='My profile'?tr('Choose how MYKIOO addresses you. Your real name is not required.','Choisissez comment MYKIOO doit vous appeler. Votre vrai nom n’est pas obligatoire.'):active==='Invitations'?tr('Recommend someone to join MYKIOO. The owner reviews invitations before they are sent.','Proposez une personne à inviter dans MYKIOO. Le propriétaire approuve les invitations avant leur envoi.'):active==='Notifications'?tr('New messages and important account updates.','Nouveaux messages et mises à jour importantes de votre compte.'):active==='Agent workspace'?tr('View your MYKIOO package costs, agent discounts and customer orders.','Consultez vos tarifs MYKIOO, vos remises agent et vos commandes clients.'):active==='Become an Agent'?tr('Apply to become a MYKIOO Agent. Owner approval is required.','Demandez à devenir agent MYKIOO. L’approbation du propriétaire est nécessaire.'):tr('Send a request and follow its status here.','Envoyez une demande et suivez son statut ici.')}</p>{active==='Overview'&&<><section className="mykioo-start-here" aria-labelledby="mykioo-start-here-title">
 <div className="mykioo-start-here-heading"><h2 id="mykioo-start-here-title">{tr('What would you like to do?','Que souhaitez-vous faire ?')}</h2>
  <p>{tr('Choose one option to get straight to what you need.','Choisissez une option pour accéder directement à ce dont vous avez besoin.')}</p></div>
 <div className="mykioo-start-here-grid">
  <button type="button" onClick={()=>setActive('My subscriptions')}><CalendarDays size={24}/><strong>{tr('Check my service','Consulter mon service')}</strong><small>{tr('Status, expiration and history','Statut, expiration et historique')}</small><ArrowRight size={16}/></button>
  <button type="button" onClick={()=>setActive('Subscription')}><RefreshCw size={24}/><strong>{tr('Subscribe or renew','S’abonner ou renouveler')}</strong><small>{tr('Choose a plan and send a request','Choisir un forfait et faire une demande')}</small><ArrowRight size={16}/></button>
  <a href="/apps/"><Download size={24}/><strong>{tr('Install an app','Installer une application')}</strong><small>{tr('Apps and device compatibility','Applications et compatibilité')}</small><ArrowRight size={16}/></a>
  <button type="button" onClick={()=>setActive('Support')}><LifeBuoy size={24}/><strong>{tr('Get help','Obtenir de l’aide')}</strong><small>{tr('Troubleshooting and support tickets','Dépannage et assistance')}</small><ArrowRight size={16}/></button>
 </div>
</section><NotificationCenter compact items={notifications} language={language} markRead={markNotificationRead} clearNotifications={clearNotifications} onSelect={section=>setActive(section==='Subscription'?'My subscriptions':section)}/><ServiceAlertBanner alerts={serviceAlerts} language={language} onOpen={()=>setActive('Support')}/><ExpiryAlerts subscriptions={subscriptions} language={language} onOpen={()=>setActive('My subscriptions')}/><SubscriptionHealth subscriptions={subscriptions} language={language} onView={()=>setActive('My subscriptions')} onRenew={()=>setActive('Subscription')}/><section className="mykioo-overview-news" aria-label={tr('MYKIOO news','Actualités MYKIOO')}><div className="mykioo-overview-news-heading"><Sparkles size={19}/><h2>{tr('MYKIOO News · We’re improving your experience','Actualités MYKIOO · Nous améliorons votre expérience')}</h2></div><p>{tr('We’re constantly updating MYKIOO to make the website better, simpler and easier to use. Whenever a pop-up asks you to refresh or update the site, please follow the instructions so you can enjoy the latest improvements.','Nous mettons constamment MYKIOO à jour afin de rendre le site meilleur, plus simple et plus facile à utiliser. Lorsqu’une fenêtre vous invite à actualiser ou à mettre à jour le site, veuillez suivre les instructions pour profiter des dernières améliorations.')}</p><p>{tr('Thanks to your feedback, we’ve identified several bugs and are actively working to fix them. Thank you for your patience, help and continued support!','Grâce à vos commentaires, nous avons repéré plusieurs problèmes techniques et travaillons activement à les corriger. Merci de votre patience, de votre aide et de votre soutien continu !')}</p></section><div className="hero-panel"><div><div className="hero-label">{tr("YOUR PRIVATE SPACE","VOTRE ESPACE PRIVÉ")}</div><h2>{tr("Entertainment,","Le divertissement,")}<br/>{tr("on your terms.","à votre façon.")}</h2><p>{tr("Exclusive access. A simpler experience.","Un accès exclusif. Une expérience simplifiée.")}</p></div><div className="hero-orb"><img src={LOGO_WEBP} onError={logoFallback} alt="" /></div></div></>}{(active==='Agent workspace'||active==='Become an Agent')&&<><AgentPackages language={language}/>{agent?.status==='active'&&<AgentDashboard user={user} language={language} agent={agent}/>}</>} {active==='Setup guides'&&<><a href="/apps/" className="mykioo-nav-secondary-link" style={{textDecoration:'none'}}><Download size={17}/>{tr('Browse app download links','Voir les liens de téléchargement des applications')}</a><MemberSetupGuides language={language} userId={user.id} onOpenSupport={()=>{setHelpView('contact');setActive('Support')}}/></>}{active==='Subscription'&&<section className="mykioo-subscription-page mykioo-subscription-checkout">
  <SubscriptionRequests userId={user.id} subscriptions={subscriptions} language={language} view="form"/>
  <button type="button" className="mykioo-nav-secondary-link" onClick={()=>setActive('My subscriptions')}><History size={17}/>{tr('View my subscriptions & history','Voir mes abonnements et mon historique')}</button>
 </section>}
 {active==='My subscriptions'&&<section className="mykioo-subscription-page mykioo-subscription-records">
  {subscriptions.length===0&&<div className="mykioo-first-subscription"><CalendarDays size={26}/><div><h2>{tr('No service yet?','Pas encore de service ?')}</h2><p>{tr('Your active services and expiration dates will appear here once approved. Start with a subscription request.','Vos services actifs et leurs dates d’expiration apparaîtront ici après approbation. Commencez par une demande d’abonnement.')}</p></div><button type="button" onClick={()=>setActive('Subscription')}>{tr('Request a subscription','Demander un abonnement')}<ArrowRight size={17}/></button></div>}
  <ExpiryAlerts subscriptions={subscriptions} language={language} onOpen={()=>setActive('Subscription')}/>
  <SubscriptionDirectory subscriptions={subscriptions} members={[member]} language={language}/>
  <SubscriptionRequests userId={user.id} subscriptions={subscriptions} language={language} view="history"/>
  <button type="button" className="mykioo-nav-secondary-link" onClick={()=>setActive('Subscription')}><CalendarDays size={17}/>{tr('New subscription or renewal','Nouvel abonnement ou renouvellement')}</button>
 </section>}{active==='Invitations'&&<MemberInvitations userId={user.id} language={language}/>} {active==='Payments'&&<MemberBilling userId={user.id} language={language}/>}{active==='Notifications'&&<NotificationCenter items={notifications} language={language} markRead={markNotificationRead} clearNotifications={clearNotifications} onSelect={section=>setActive(section==='Subscription'?'My subscriptions':section)}/>}{active==='Support'&&<section className="mykioo-support mykioo-help-center">
 <div className="mykioo-help-start">
  <div className="mykioo-help-head"><LifeBuoy size={26}/><div><h2>{tr('How can we help?','Comment pouvons-nous vous aider ?')}</h2><p>{tr('Choose what you need. We’ll show only the useful steps.','Choisissez votre besoin. Nous afficherons uniquement les étapes utiles.')}</p></div></div>
  <div className="mykioo-help-choices">
   <button type="button" className={helpView==='fix'?'selected':''} onClick={()=>setHelpView('fix')}><MonitorPlay size={24}/><strong>{tr('Fix a problem','Résoudre un problème')}</strong><small>{tr('Buffering, playback and missing channels','Chargement, lecture et chaînes manquantes')}</small></button>
   <button type="button" onClick={()=>setActive('Setup guides')}><Download size={24}/><strong>{tr('Install an app','Installer une application')}</strong><small>{tr('Choose your device and follow the guide','Choisissez votre appareil et suivez le guide')}</small></button>
   <button type="button" className={helpView==='contact'?'selected':''} onClick={()=>setHelpView('contact')}><LifeBuoy size={24}/><strong>{tr('Contact support','Contacter l’assistance')}</strong><small>{tr('Send your problem to MYKIOO','Envoyez votre problème à MYKIOO')}</small></button>
   <button type="button" className={helpView==='tickets'?'selected':''} onClick={()=>setHelpView('tickets')}><History size={24}/><strong>{tr('My requests','Mes demandes')}</strong><small>{tr('Read replies and follow up','Lire les réponses et faire un suivi')}{unreadTotal>0?' · '+unreadTotal+' '+tr('unread','non lus'):''}</small></button>
  </div>
  <button type="button" className="mykioo-help-browse" onClick={()=>setHelpView(helpView==='questions'?'start':'questions')}>{tr('Browse common questions','Parcourir les questions fréquentes')}</button>
 </div>
 {helpView==='start'&&<p className="mykioo-help-hint">{tr('Select an option above to get started.','Choisissez une option ci-dessus pour commencer.')}</p>}
 {helpView==='fix'&&<>
 <ServiceAlertBanner alerts={serviceAlerts} language={language}/>
 <ServiceAlertHistory alerts={serviceAlerts} language={language}/>
 <TroubleshootingAssistant language={language} onOpenGuides={()=>setActive('Setup guides')} onPrepareTicket={details=>{
  setHelpView('contact');setTicketCategory(details.category);setTicketDevice(details.device);setTicketApp(details.app);setTicketErrorDetails(details.error);setTicketSubject(details.subject);setTicketMessage(details.message);
  window.requestAnimationFrame(()=>window.requestAnimationFrame(()=>document.getElementById('mykioo-member-support-form')?.scrollIntoView({behavior:'smooth',block:'start'})));
 }}/>
 </>}
 {helpView==='fix'&&<MemberSupportFAQ language={language} category={ticketCategory} subject={ticketSubject} onOpenGuides={()=>setActive('Setup guides')}/>}
 {helpView==='questions'&&<MemberSupportFAQ language={language} category="all" onOpenGuides={()=>setActive('Setup guides')}/>}
 {helpView==='contact'&&<>
 <div className="mykioo-support-card" id="mykioo-member-support-form">
  <h2>{tr('Contact MYKIOO support','Contacter l’assistance MYKIOO')}</h2>
  <div className="mykioo-support-phone">
   <div className="mykioo-support-phone-label">
    <strong>{tr('Text-message support','Assistance par message texte')}</strong>
    <small>{tr('Text messages only — please do not call.','Messages textes uniquement — merci de ne pas appeler.')}</small>
   </div>
   <a href="sms:+19296956116" aria-label={tr('Send a text message to MYKIOO at 929-695-6116','Envoyer un message texte à MYKIOO au 929-695-6116')}>929-695-6116</a>
  </div>
  <p>{tr('Tell us what you need help with. Your request is private and visible to the MYKIOO team.','Expliquez-nous votre problème. Votre demande est privée et visible par l’équipe MYKIOO.')}</p>
  <p className="mykioo-support-response-policy">{tr('MYKIOO operates with a small support team. We appreciate your patience and ask that you allow up to 24 hours for an initial response, including nights and weekends. Some issues may take longer to resolve.','MYKIOO dispose d’une petite équipe d’assistance. Nous vous remercions de votre patience et vous invitons à prévoir jusqu’à 24 heures pour une première réponse, y compris les nuits et les fins de semaine. Certains problèmes peuvent nécessiter plus de temps pour être résolus.')}</p>
  <form onSubmit={submitTicket}>
   <label htmlFor="mykioo-ticket-category">{tr('What do you need help with?','Avec quoi avez-vous besoin d’aide ?')}</label>
   <select id="mykioo-ticket-category" value={ticketCategory} onChange={e=>setTicketCategory(e.target.value)} required>
    <option value="login">{tr('Login or account access','Connexion ou accès au compte')}</option>
    <option value="streaming">{tr('Buffering or playback','Mise en mémoire tampon ou lecture')}</option>
    <option value="channels">{tr('Missing or unavailable channels','Chaînes manquantes ou indisponibles')}</option>
    <option value="billing">{tr('Subscription or billing','Abonnement ou facturation')}</option>
    <option value="setup">{tr('Installation or setup','Installation ou configuration')}</option>
    <option value="other">{tr('Other question','Autre question')}</option>
   </select>
   <fieldset className="mykioo-ticket-diagnostics">
    <legend>{tr('Device and app details (optional)','Détails de l’appareil et de l’application (facultatif)')}</legend>
    <p>{tr('These details help us troubleshoot faster. You can leave them blank if they do not apply.','Ces renseignements nous aident à résoudre les problèmes plus rapidement. Vous pouvez les laisser vides s’ils ne s’appliquent pas.')}</p>
    <label htmlFor="mykioo-ticket-device">{tr('Device type','Type d’appareil')}</label>
    <select id="mykioo-ticket-device" value={ticketDevice} onChange={e=>setTicketDevice(e.target.value)}>
     <option value="">{tr('Not specified','Non précisé')}</option>
     <option value="fire_tv">Fire TV / Fire Stick</option>
     <option value="android_tv">Android TV / Google TV</option>
     <option value="apple_tv">Apple TV</option>
     <option value="smart_tv">{tr('Smart TV (Samsung, LG, etc.)','Téléviseur intelligent (Samsung, LG, etc.)')}</option>
     <option value="ios">iPhone / iPad</option>
     <option value="android">{tr('Android phone / tablet','Téléphone / tablette Android')}</option>
     <option value="web">{tr('Web browser','Navigateur Web')}</option>
     <option value="other">{tr('Other device','Autre appareil')}</option>
    </select>
    <label htmlFor="mykioo-ticket-app">{tr('Application name','Nom de l’application')}</label>
    <input id="mykioo-ticket-app" value={ticketApp} onChange={e=>setTicketApp(e.target.value)} maxLength={100} placeholder={tr('e.g. the app you use to watch','ex. l’application que vous utilisez pour regarder')}/>
    <label htmlFor="mykioo-ticket-error-details">{tr('Error message or code','Message ou code d’erreur')}</label>
    <textarea id="mykioo-ticket-error-details" value={ticketErrorDetails} onChange={e=>setTicketErrorDetails(e.target.value)} rows={2} maxLength={300} placeholder={tr('Copy the error message if you see one','Copiez le message d’erreur si vous en voyez un')}/>
    <small>{tr('Do not enter passwords, access codes or payment information.','Ne saisissez pas de mots de passe, de codes d’accès ni de renseignements de paiement.')}</small>
   </fieldset>
   <label htmlFor="mykioo-ticket-subject">{tr('Subject','Sujet')}</label>
   <input id="mykioo-ticket-subject" value={ticketSubject} onChange={e=>setTicketSubject(e.target.value)} maxLength={120} minLength={5} required placeholder={tr('Briefly describe the issue','Décrivez brièvement le problème')}/>
   <label htmlFor="mykioo-ticket-message">{tr('Your message','Votre message')}</label>
   <textarea id="mykioo-ticket-message" value={ticketMessage} onChange={e=>setTicketMessage(e.target.value)} minLength={10} maxLength={4000} rows={6} required placeholder={tr('How can we help?','Comment pouvons-nous vous aider ?')}/>
   <label htmlFor="mykioo-ticket-screenshots">{tr('Screenshots (optional)','Captures d’écran (facultatif)')}</label>
   <input ref={ticketFileInputRef} id="mykioo-ticket-screenshots" type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={ticketSaving} onChange={e=>{
    const check=validateSupportScreenshots(e.target.files,SCREENSHOT_INITIAL_MAX);
    if(check.error){setTicketFiles([]);setTicketFileError(tr('Choose up to 3 PNG, JPEG or WebP screenshots, 4 MB or less each.','Choisissez jusqu’à 3 captures PNG, JPEG ou WebP de 4 Mo chacune maximum.'))}
    else{setTicketFiles(check.files);setTicketFileError('')}
   }}/>
   <small className="mykioo-attachment-hint">{tr('Up to 3 screenshots when submitting. You can add more afterward (10 per ticket). Avoid sharing passwords or payment details in images.','Jusqu’à 3 captures lors de l’envoi. Vous pourrez en ajouter ensuite (10 par demande). Évitez de partager des mots de passe ou des renseignements de paiement dans les images.')}</small>
   {ticketFiles.length>0&&<div className="mykioo-ticket-selected-files">{ticketFiles.map((file,i)=><span key={i}>{file.name} ({(file.size/1024/1024).toFixed(2)} MB)</span>)}<button type="button" disabled={ticketSaving} onClick={()=>{setTicketFiles([]);setTicketFileError('');if(ticketFileInputRef.current)ticketFileInputRef.current.value=''}}>{tr('Remove selection','Effacer la sélection')}</button></div>}
   {ticketFileError&&<p className="mykioo-profile-error" role="alert">{ticketFileError}</p>}
   <button type="submit" disabled={ticketSaving}>{ticketSaving?tr('Sending…','Envoi…'):tr('Submit support request','Envoyer la demande')}</button>
  </form>
 </div>
 </>}
 {ticketError&&<p role="alert" className="mykioo-profile-error">{ticketError}</p>}
 {ticketNotice&&<p role="status" className="mykioo-profile-success">{ticketNotice}</p>}
 {(helpView==='tickets'||(helpView==='contact'&&ticketNotice))&&<div className="mykioo-support-card">
  <div className="mykioo-support-header"><h2>{tr('Your requests','Vos demandes')}</h2><button onClick={loadTickets} disabled={ticketLoading}>{tr('Refresh','Actualiser')}</button></div>
  {ticketLoading?<p>{tr('Loading…','Chargement…')}</p>:tickets.length===0?<p>{tr('No support requests yet.','Aucune demande d’assistance pour le moment.')}</p>:<div className="mykioo-ticket-list">{tickets.map(t=><article className="mykioo-ticket" key={t.id}><div className="mykioo-ticket-heading"><strong>{t.subject}</strong><span className="mykioo-category-badge">{tr(({login:'Login',streaming:'Playback',channels:'Channels',billing:'Billing',setup:'Setup',other:'Other'})[t.category]||'Other',({login:'Connexion',streaming:'Lecture',channels:'Chaînes',billing:'Facturation',setup:'Installation',other:'Autre'})[t.category]||'Autre')}</span>{unreadCounts[t.id]>0&&<span className="mykioo-unread-dot">{unreadCounts[t.id]}</span>}<span className="mykioo-ticket-status">{tr(({open:'Open',in_progress:'In progress',resolved:'Resolved',closed:'Closed'})[t.status]||t.status,({open:'Ouvert',in_progress:'En cours',resolved:'Résolu',closed:'Fermé'})[t.status]||t.status)}</span></div><p>{t.message}</p>{(t.device_type||t.app_name||t.error_details)&&<div className="mykioo-ticket-diagnostic-summary">
 {t.device_type&&<span><strong>{tr('Device','Appareil')}:</strong> {tr(({fire_tv:'Fire TV / Fire Stick',android_tv:'Android TV / Google TV',apple_tv:'Apple TV',smart_tv:'Smart TV',ios:'iPhone / iPad',android:'Android phone / tablet',web:'Web browser',other:'Other'})[t.device_type]||t.device_type,({fire_tv:'Fire TV / Fire Stick',android_tv:'Android TV / Google TV',apple_tv:'Apple TV',smart_tv:'Téléviseur intelligent',ios:'iPhone / iPad',android:'Téléphone / tablette Android',web:'Navigateur Web',other:'Autre'})[t.device_type]||t.device_type)}</span>}
 {t.app_name&&<span><strong>{tr('App','Application')}:</strong> {t.app_name}</span>}
 {t.error_details&&<span><strong>{tr('Error','Erreur')}:</strong> {t.error_details}</span>}
 </div>}<small>{new Date(t.created_at).toLocaleDateString(language==='fr'?'fr-CA':'en-CA')}</small><RelatedIssue issueId={t.main_issue_id} language={language}/><SupportThread ticket={t} userId={user.id} language={language} unread={unreadCounts[t.id]||0} onRead={syncUnread} onStatusChanged={()=>loadTickets({silent:true})}/></article>)}</div>}
 </div>}
 </section>}{active==='My profile'&&<section className="mykioo-profile-card">
 <div className="mykioo-profile-head"><UserRound size={24}/><div><h2>{tr('Your preferred name','Votre nom préféré')}</h2><p>{tr('It can be a nickname, stage name, or any name you want us to call you. It does not need to be your real name.','Il peut s’agir d’un surnom, d’un nom d’artiste ou de tout autre nom. Vous n’avez pas besoin d’utiliser votre vrai nom.')}</p></div></div>
 <form onSubmit={saveProfileName}>
 <label htmlFor="mykioo-profile-name">{tr('What should we call you?','Comment pouvons-nous vous appeler ?')}</label>
 <input id="mykioo-profile-name" type="text" required minLength={2} maxLength={40} value={editName} onChange={e=>{setEditName(e.target.value);setProfileError('');setProfileNotice('')}} placeholder={tr('Preferred name or nickname','Nom ou surnom préféré')}/>
 <label>{tr('Email address','Adresse courriel')}</label><div className="mykioo-profile-readonly">{user.email}</div>
 {profileError&&<p role="alert" className="mykioo-profile-error">{profileError}</p>}
 {profileNotice&&<p role="status" className="mykioo-profile-success">{profileNotice}</p>}
 <button type="submit" disabled={profileSaving||editName.trim()===member.display_name} className="mykioo-profile-save">{profileSaving?tr('Saving…','Enregistrement…'):tr('Save changes','Enregistrer les modifications')}</button>
 </form><div className="mykioo-profile-security"><PasswordSettings language={language}/></div></section>}</main></div></div>}
function Holding({user,member,logout,language='en',onProfileSaved}) {
 const tr=(en,fr)=>language==='fr'?fr:en;
 const pending=(member?.status||'pending')==='pending';
 const setupDone=Boolean(member?.display_name?.trim());
 const needsSetup=(pending||member?.status==='approved')&&!setupDone;
 const [password,setPassword]=useState('');
 const [passwordReady,setPasswordReady]=useState(false);
 const [checkingPassword,setCheckingPassword]=useState(true);
 useEffect(()=>{
  let active=true;
  if(!needsSetup){setCheckingPassword(false);return;}
  setCheckingPassword(true);
  // Only affects onboarding UI, never membership authorization. A password sign-in proves the member already chose a password.
  supabase.auth.mfa.getAuthenticatorAssuranceLevel().then(({data,error})=>{
   if(active&&!error&&data?.currentAuthenticationMethods?.some(method=>method==='password'||method?.method==='password'))setPasswordReady(true);
  }).catch(()=>{}).finally(()=>{if(active)setCheckingPassword(false)});
  return()=>{active=false};
 },[user.id,needsSetup]);
 const [passwordConfirmation,setPasswordConfirmation]=useState('');
 const [displayName,setDisplayName]=useState(member?.display_name||'');
 const [message,setMessage]=useState('');
 const [sessionExpired,setSessionExpired]=useState(false);
 const [working,setWorking]=useState(false);
 const [complete,setComplete]=useState(false);
 useEffect(()=>{if(member?.display_name)setDisplayName(member.display_name)},[member?.display_name]);
 async function saveSetup(e){
  e.preventDefault();
  if(working||checkingPassword)return;
  setMessage('');setSessionExpired(false);
  const name=displayName.trim().replace(/\s+/g,' ');
  if(name.length<2||name.length>40){setMessage(tr('Choose a name between 2 and 40 characters.','Choisissez un nom de 2 à 40 caractères.'));return}
  if(password && password.length<8){setMessage(tr('Your password must contain at least 8 characters.','Votre mot de passe doit contenir au moins 8 caractères.'));return}
  if(password!==passwordConfirmation){setMessage(tr('The passwords do not match.','Les mots de passe ne correspondent pas.'));return}
  if(!password&&!passwordReady){setMessage(tr('Please enter a password to finish account setup.','Veuillez créer un mot de passe pour terminer votre inscription.'));return}
  setWorking(true);
  try{
    // A cached session is not proof that the Auth user still exists.
    // Re-check against the auth server before attempting either write.
    const {data:identity,error:identityError}=await supabase.auth.getUser();
    if(identityError||!identity.user||identity.user.id!==user.id){
      setSessionExpired(true);
      throw new Error(tr('Your invitation session is no longer valid. Sign out and sign in again to continue.','Votre session d’invitation n’est plus valide. Déconnectez-vous, puis reconnectez-vous pour continuer.'));
    }
    const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
    if(sessionError||!sessionData.session){
      setSessionExpired(true);
      throw new Error(tr('Your session has expired. Sign out and sign in again.','Votre session a expiré. Déconnectez-vous, puis reconnectez-vous.'));
    }
    if(password){
      const {error:passwordError}=await supabase.auth.updateUser({password});
      if(passwordError){
        if(/jwt|token|expired|session|sub claim|user.*not exist/i.test(passwordError.message||''))setSessionExpired(true);
        throw passwordError;
      }
      setPasswordReady(true);
      setPassword('');setPasswordConfirmation('');
    }
    const {data:latestSession,error:latestSessionError}=await supabase.auth.getSession();
    if(latestSessionError||!latestSession?.session){
      setSessionExpired(true);
      throw new Error(tr('Session expired. Sign out and sign in again.','Session expirée. Déconnectez-vous, puis reconnectez-vous.'));
    }
    const response=await fetch('https://porpqvphytecuidomcgy.supabase.co/functions/v1/mykioo-profile',{
      method:'POST',
      headers:{'Content-Type':'application/json','apikey':import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+latestSession.session.access_token},
      body:JSON.stringify({display_name:name})
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok||!result.ok){
      if(response.status===401)setSessionExpired(true);
      throw new Error(result.error||tr('Could not save your preferred name.','Impossible d’enregistrer votre nom préféré.'));
    }
    onProfileSaved?.(result.display_name);
    setComplete(true);
    setMessage(pending?tr('Your details are saved. You will enter MYKIOO automatically once approved.','Vos informations sont enregistrées. Vous accéderez automatiquement à MYKIOO après approbation.'):tr('Your account details are saved.','Vos informations sont enregistrées.'));
  }catch(err){
    setMessage(err.message||tr('Unable to save your account details.','Impossible d’enregistrer les informations du compte.'));
  }finally{setWorking(false)}
 }
 return <div className="holding"><Brand/><div className="hold-card">
  <div className="hold-icon">{pending?<Clock3 size={34}/>:<LockKeyhole size={34}/>}</div>
  <div className="eyebrow">{tr('MYKIOO MEMBERSHIP','ADHÉSION MYKIOO')}</div>
  <h1>{needsSetup?tr('Complete your invitation','Complétez votre invitation'):pending?tr('Awaiting approval','En attente d’approbation'):tr('Access restricted','Accès restreint')}</h1>
  <p>{needsSetup?(passwordReady?(pending?tr('Your password is already set. Choose your name, then wait for owner approval.','Votre mot de passe est déjà enregistré. Choisissez votre nom, puis attendez l’approbation du propriétaire.'):tr('Your password is already set. Choose your name to enter MYKIOO.','Votre mot de passe est déjà enregistré. Choisissez votre nom pour accéder à MYKIOO.')):pending?
  tr('Choose your name and password. Once saved, your membership will wait for owner approval.','Choisissez votre nom et votre mot de passe. Après l’enregistrement, votre adhésion sera en attente de l’approbation du propriétaire.'):
  tr('Your membership is approved. Choose your name and password to enter MYKIOO.','Votre adhésion est approuvée. Choisissez votre nom et votre mot de passe pour accéder à MYKIOO.')):pending?
  tr('Your account setup is complete. The owner must approve your membership before you can enter the private dashboard.','Votre compte est créé. Le propriétaire doit approuver votre adhésion avant que vous puissiez accéder à votre espace privé.'):
  tr('Your account currently does not have permission to enter the member space. Please contact the administrator.','Votre compte n’a pas actuellement accès à l’espace membre. Veuillez communiquer avec l’administrateur.')}</p>
  {needsSetup&&<div className="hold-user"><Mail size={17}/>{user.email}</div>}
  {needsSetup&&checkingPassword&&<p role="status">{tr("Checking your account setup…","Vérification de votre compte…")}</p>}
  {needsSetup&&!checkingPassword&&<form className="pending-password mykioo-setup-form" onSubmit={saveSetup}>
   <label htmlFor="member-display-name">{tr('What should we call you?','Comment pouvons-nous vous appeler ?')}</label>
   <p className="member-name-hint">{tr('It does not have to be your real name. Choose a nickname or any name you would like us to use.','Il n’est pas nécessaire d’utiliser votre vrai nom. Choisissez un surnom ou le nom par lequel vous souhaitez être appelé(e).')}</p>
   <input id="member-display-name" type="text" value={displayName} onChange={e=>{setDisplayName(e.target.value);setComplete(false)}} placeholder={tr('Your preferred name or nickname','Votre nom ou surnom préféré')} maxLength={40} minLength={2} autoComplete="nickname" disabled={working} required/>
   {!passwordReady&&<><label htmlFor="pending-password">{tr(member?.display_name?'Change your password (optional)':'Create your member password',member?.display_name?'Modifier votre mot de passe (facultatif)':'Créer votre mot de passe')}</label>
   <input id="pending-password" type="password" value={password} onChange={e=>{setPassword(e.target.value);setComplete(false)}} autoComplete="new-password" placeholder={tr(member?.display_name?'Leave blank to keep your current password':'At least 8 characters',member?.display_name?'Laissez vide pour conserver votre mot de passe':'Au moins 8 caractères')} minLength={8} disabled={working} required={!passwordReady}/>
   <label htmlFor="pending-password-confirmation">{tr('Confirm your password','Confirmez votre mot de passe')}</label>
   <input id="pending-password-confirmation" type="password" value={passwordConfirmation} onChange={e=>{setPasswordConfirmation(e.target.value);setComplete(false)}} autoComplete="new-password" placeholder={tr('Repeat your password','Répétez votre mot de passe')} minLength={8} disabled={working} required={!passwordReady||Boolean(password)}/></>}
   {message&&<p role={sessionExpired?'alert':'status'} className={sessionExpired?'mykioo-setup-error':'member-field-message'}>{message}</p>}
   {sessionExpired?<button type="button" className="outline-button" onClick={logout}>{tr('Sign out and sign in again','Se déconnecter et se reconnecter')}</button>:<button type="submit" className="outline-button" disabled={working||complete}>{working?tr('Saving…','Enregistrement…'):complete?tr('Details saved','Informations enregistrées'):tr('Save my account details','Enregistrer mes informations')}</button>}
  </form>}
  <button className="outline-button" onClick={logout}><LogOut size={17}/>{tr('Sign out','Déconnexion')}</button>
 </div></div>;
}
export default function App(){const [language,setLanguage]=useState(()=>{try{return localStorage.getItem('mykioo-language')||((navigator.language||'en').toLowerCase().startsWith('fr')?'fr':'en')}catch{return 'en'}});function changeLanguage(value){setLanguage(value);try{localStorage.setItem('mykioo-language',value)}catch{}}useEffect(()=>{document.documentElement.lang=language;window.dispatchEvent(new CustomEvent('mykioo-language-changed',{detail:language}));},[language]);const [user,setUser]=useState(null),[member,setMember]=useState(null),[subscriptions,setSubscriptions]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');const [passwordRecovery,setPasswordRecovery]=useState(()=>new URLSearchParams(window.location.search).has('reset_password')),[recoveryComplete,setRecoveryComplete]=useState(false);const authUserIdRef=useRef(null),authLoadGenerationRef=useRef(0);
 const agentAccess=useAgentAccess(user?.id);
 const [invitationLink,setInvitationLink]=useState(()=>{
  const query=new URLSearchParams(window.location.search);
  const token=query.get('invite_token');
  return token?{token,type:['recovery','managed'].includes(query.get('invite_type'))?query.get('invite_type'):'invite'}:null;
 });async function load(sessionUser,{force=false}={}){
  const nextId=sessionUser?.id||null;
  // Supabase can re-emit SIGNED_IN when a browser tab regains focus.
  // Keep the current dashboard mounted for the same authenticated user.
  if(nextId&&authUserIdRef.current===nextId&&!force){
   setUser(current=>current?.id===nextId?current:sessionUser);
   return;
  }
  authUserIdRef.current=nextId;
  const generation=++authLoadGenerationRef.current;
  if(!sessionUser){setUser(null);setMember(null);setSubscriptions([]);setLoading(false);return}
  setLoading(true);
  setUser(sessionUser);
  const {data,error:err}=await supabase.from('mykioo_members')
    .select('user_id,email,display_name,status,role').eq('user_id',sessionUser.id).maybeSingle();
  if(generation!==authLoadGenerationRef.current)return;
  if(err){setError('Unable to confirm membership access. Please try again later.');setMember(null)}
  else{
   setError('');
   setMember(data||{status:'pending'});
   if(data?.status==='approved'){
    const r=await supabase.from('mykioo_subscriptions')
      .select('id,member_id,service_name,contract_days,device_count,service_username,supplier_reference,has_password,status,starts_at,expires_at,created_at,updated_at')
      .eq('member_id',sessionUser.id);
    if(generation!==authLoadGenerationRef.current)return;
    setSubscriptions(r.data||[]);
   }else setSubscriptions([]);
  }
  if(generation===authLoadGenerationRef.current)setLoading(false);
 }useEffect(()=>{
 if(!supabase||!user?.id)return;
 let live=true;
 let checking=false;
 async function syncMember(){
  if(!live||checking)return;
  checking=true;
  try{
   const {data,error:memberError}=await supabase.from('mykioo_members')
     .select('user_id,email,display_name,status,role').eq('user_id',user.id).maybeSingle();
   if(!live)return;
   if(memberError)return;
   if(!data){
     // Do not grant dashboard access if the member row was removed.
     setMember({status:'pending'});
     setSubscriptions([]);
     return;
   }
   setMember(previous=>
     previous?.status===data.status&&previous?.role===data.role&&
     previous?.display_name===data.display_name&&previous?.email===data.email?previous:data
   );
   if(data.status!=='approved'){setSubscriptions([]);return;}
   const r=await supabase.from('mykioo_subscriptions')
     .select('id,member_id,service_name,contract_days,device_count,service_username,supplier_reference,has_password,status,starts_at,expires_at,created_at,updated_at').eq('member_id',user.id);
   if(live&&!r.error)setSubscriptions(previous=>{
      const current=JSON.stringify(previous),incoming=JSON.stringify(r.data||[]);
      return current===incoming?previous:r.data||[];
   });
  }catch(error){console.warn('MYKIOO member sync failed',error)}
  finally{checking=false}
 }
 const channel=supabase.channel('mykioo-member-live-'+user.id)
   .on('postgres_changes',{event:'*',schema:'public',table:'mykioo_members',filter:'user_id=eq.'+user.id},syncMember)
   .on('postgres_changes',{event:'*',schema:'public',table:'mykioo_subscriptions',filter:'member_id=eq.'+user.id},syncMember)
   .subscribe(status=>{if(status==='SUBSCRIBED')syncMember()});
 const timer=window.setInterval(()=>{if(document.visibilityState==='visible')syncMember()},60000);
 const onResume=()=>{if(document.visibilityState==='visible')syncMember()};
 window.addEventListener('focus',onResume);
 window.addEventListener('online',onResume);
 document.addEventListener('visibilitychange',onResume);
 return()=>{
  live=false;
  clearInterval(timer);
  window.removeEventListener('focus',onResume);
  window.removeEventListener('online',onResume);
  document.removeEventListener('visibilitychange',onResume);
  supabase.removeChannel(channel);
 };
},[user?.id]);
useEffect(()=>{
 if(!supabase){setLoading(false);return}
 let live=true;
 const initialGeneration=authLoadGenerationRef.current;
 supabase.auth.getUser().then(({data})=>{
  // Ignore a stale initial lookup if another sign-in/sign-out was processed.
  if(live&&authLoadGenerationRef.current===initialGeneration)load(data.user);
 }).catch(()=>{if(live&&authLoadGenerationRef.current===initialGeneration)setLoading(false)});
 const {data:{subscription}}=supabase.auth.onAuthStateChange((evt,session)=>{
  if(!live)return;
  if(evt==='PASSWORD_RECOVERY'&&!new URLSearchParams(window.location.search).has('invite_token')){
   setPasswordRecovery(true);
   if(session?.user){setUser(session.user);setLoading(false)}
  }
  if(evt==='USER_UPDATED'&&session?.user){
   setUser(current=>current?.id===session.user.id?session.user:current);
  }
  if(['SIGNED_IN','SIGNED_OUT'].includes(evt)){
   setTimeout(()=>{if(live)load(session?.user||null)},0);
  }
 });
 return()=>{live=false;subscription.unsubscribe()};
},[]);
 async function finishInvitation(invitedUser){
  window.history.replaceState(null,'',window.location.pathname);
  setInvitationLink(null);setPasswordRecovery(false);setRecoveryComplete(false);
  await load(invitedUser,{force:true});
 }
 function exitInvitation(){
  window.history.replaceState(null,'',window.location.pathname);
  setInvitationLink(null);
 }
 async function logout(){await supabase.auth.signOut();setUser(null);setMember(null);setSubscriptions([])}
async function completeRecovery(){
 try{await supabase.auth.signOut()}
 finally{
  window.history.replaceState(null,'',window.location.pathname);
  setRecoveryComplete(true);setPasswordRecovery(false);setUser(null);setMember(null);setSubscriptions([]);
 }
}
if(invitationLink)return <InvitationAcceptance tokenHash={invitationLink.token} tokenType={invitationLink.type} language={language}
  onAccepted={finishInvitation} onCancel={exitInvitation}/>;
 if(loading)return <div className="loading"><Brand/><span>Checking your access…</span></div>;
if(passwordRecovery&&user)return <div className="mykioo-recovery-screen"><Brand/>
 <PasswordSettings mode="recovery" language={language} onComplete={completeRecovery}/>
 <p className="mykioo-recovery-footer">{language==='fr'?'Après la modification, reconnectez-vous avec votre nouveau mot de passe.':'After updating, sign in again with your new password.'}</p>
</div>;
if(!user)return <Login onLogin={()=>{}} language={language} onLanguageChange={changeLanguage} recoveryComplete={recoveryComplete}/>;if(error)return <div className="holding"><Brand/><div className="hold-card"><AlertCircle size={32}/><h2>Temporarily unavailable</h2><p>{error}</p><button className="outline-button" onClick={logout}>Sign out</button></div></div>;if(member?.status==='approved' && member.role==='owner')return <AdminDashboard user={user} logout={logout} language={language} onLanguageChange={changeLanguage} logo={LOGO_WEBP} fallbackLogo={LOGO_FALLBACK}/>;if(member?.status==='approved'&&agentAccess.loading)return <div className="loading"><Brand/><span>Checking agent access…</span></div>;
if(member?.status==='approved'&&agentAccess.assignment)return <AgentCustomerDashboard user={user} logout={logout} language={language} onLanguageChange={changeLanguage}/>;
if(member?.status==='approved'&&(member.role!=='member'||member.display_name?.trim()))return <Shell user={user} member={member} subscriptions={subscriptions} logout={logout} language={language} onLanguageChange={changeLanguage} onNameSaved={name=>setMember(current=>({...current,display_name:name}))} agent={agentAccess.agent}/>;return <Holding key={user.id} user={user} member={member} logout={logout} language={language} onLanguageChange={changeLanguage} onProfileSaved={name=>setMember(current=>current?{...current,display_name:name}:current)}/>}
