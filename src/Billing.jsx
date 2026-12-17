import React,{useCallback,useEffect,useState} from 'react';
import {mykiooConfirm} from './MykiooDialog.jsx';
import {QRCodeSVG} from 'qrcode.react';
import {supabase} from './supabase';
import {useRememberedState} from './useRememberedState';
import OwnerDiscountCodes from './DiscountCodes';
import {Wallet,RefreshCw,Copy,CheckCircle2,ShieldAlert,AlertTriangle,FileText,Receipt,Clock3,Send,Settings,Bitcoin} from 'lucide-react';
import './Billing.css';
import OwnerPaymentInbox from './OwnerPaymentInbox.jsx';

const endpoint='https://porpqvphytecuidomcgy.supabase.co/functions/v1/mykioo-billing';
const methodNames={interac:'Interac e-Transfer',zelle:'Zelle',btc:'Bitcoin (BTC)',shib:'Shiba Inu (SHIB)'};
const currencyTag={interac:'CAD',zelle:'USD',btc:'BTC',shib:'SHIB'};
const isCrypto=m=>m==='btc'||m==='shib';
const money=(amount,currency)=>amount===null||amount===undefined?'—':['BTC','SHIB'].includes(currency)?Number(amount).toLocaleString('en-CA',{maximumFractionDigits:currency==='BTC'?8:0})+' '+currency: new Intl.NumberFormat('en-CA',{style:'currency',currency:currency||'CAD'}).format(amount);
const when=(value,fr)=>value?new Date(value).toLocaleString(fr?'fr-CA':'en-CA',{dateStyle:'medium',timeStyle:'short'}):'—';
const statusNames={
 awaiting_method:['Choose payment method','Choisir le mode de paiement'],
 awaiting_instructions:['Waiting for payment instructions','En attente des instructions de paiement'],
 awaiting_payment:['Awaiting payment','Paiement attendu'],
 payment_submitted:['Payment reported — verification pending','Paiement signalé — vérification en attente'],
 paid:['Payment verified','Paiement vérifié'],
 partially_refunded:['Partially refunded','Partiellement remboursé'],
 refunded:['Refunded','Remboursé'],
 cancelled:['Invoice cancelled','Facture annulée']
};
const paidStatus=inv=>inv.state==='paid';
const trFor=(language,en,fr)=>language==='fr'?fr:en;

async function billingAction(payload){
 const {data:{session},error}=await supabase.auth.getSession();
 if(error||!session)throw Error('Your session has expired. Sign in again.');
 const response=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok||!result.ok)throw Error(result.error||'Billing request failed');
 return result;
}
function networkWarning(method,language){
 if(method==='btc')return <div className="mykioo-billing-warning" role="alert"><ShieldAlert size={22}/><div>
  <strong>{trFor(language,'BITCOIN (BTC) — BITCOIN MAINNET ONLY','BITCOIN (BTC) — RÉSEAU PRINCIPAL BITCOIN UNIQUEMENT')}</strong>
  <p>{trFor(language,'DO NOT SEND BITCOIN CASH (BCH), wrapped BTC, or any other cryptocurrency to this address. Bitcoin Cash (BCH) is not Bitcoin (BTC). Never select a different network. Funds may be permanently lost.','NE PAS ENVOYER DE BITCOIN CASH (BCH), de BTC enveloppé ni aucune autre cryptomonnaie à cette adresse. Bitcoin Cash (BCH) est différent de Bitcoin (BTC). Un mauvais réseau peut entraîner une perte définitive.')}</p>
 </div></div>;
 if(method==='shib')return <div className="mykioo-billing-warning" role="alert"><ShieldAlert size={22}/><div>
  <strong>{trFor(language,'SHIBA INU (SHIB) — ETHEREUM MAINNET (ERC-20) ONLY','SHIBA INU (SHIB) — RÉSEAU PRINCIPAL ETHEREUM (ERC-20) UNIQUEMENT')}</strong>
  <p>{trFor(language,'DO NOT USE Shibarium, Base, Polygon, BNB Smart Chain (BEP-20) or any other network. Do not send ETH or a different token. A 0x address alone does NOT prove the selected network is Ethereum. Wrong-network transfers can be permanently lost.','N’UTILISEZ PAS Shibarium, Base, Polygon, BNB Smart Chain (BEP-20) ni un autre réseau. N’envoyez pas d’ETH ni un autre jeton. Une adresse 0x ne prouve PAS que le réseau choisi est Ethereum. Les transferts sur un mauvais réseau peuvent être définitivement perdus.')}</p>
 </div></div>;
 return null;
}
function MethodPicker({invoice,language,onAction,busy}){
 const [method,setMethod]=useState(invoice.method||'interac');
 useEffect(()=>setMethod(invoice.method||'interac'),[invoice.method]);
 const tr=(en,fr)=>trFor(language,en,fr);
 return <div className="mykioo-billing-method">
   <label>{tr('Choose how you want to pay','Choisissez votre mode de paiement')}
    <select value={method} onChange={e=>setMethod(e.target.value)}>
     {Object.entries(methodNames).map(([value,name])=><option value={value} key={value}>{name}</option>)}
    </select>
   </label>
   <p className="mykioo-billing-muted">{method==='interac'?tr('Amount: ','Montant : ')+money(invoice.amount_cad,'CAD'):
    method==='zelle'?(invoice.amount_usd==null?tr('USD amount will be confirmed by the owner before payment.','Le montant USD sera confirmé par le propriétaire avant le paiement.'):tr('Amount: ','Montant : ')+money(invoice.amount_usd,'USD')):
    tr('Your crypto amount will be calculated when the owner prepares the payment address.','Le montant en cryptomonnaie sera calculé lorsque le propriétaire préparera l’adresse de paiement.')}</p>
   {isCrypto(method)&&networkWarning(method,language)}
   <button type="button" className="mykioo-billing-primary" disabled={busy} onClick={()=>onAction({action:'select_method',invoice_id:invoice.id,method})}>{tr('Choose this method','Choisir cette méthode')}</button>
  </div>;
}
function InvoiceCard({invoice,language,onAction,busy,owner=false,memberName}){
 const fr=language==='fr',tr=(en,frText)=>fr?frText:en;
 const [accepted,setAccepted]=useState(false),[revealed,setRevealed]=useState(false),[senderName,setSenderName]=useState(''),[reference,setReference]=useState(''),[note,setNote]=useState('');
 const [overrideAddress,setOverrideAddress]=useState(''),[manual,setManual]=useState(''),[verifyNote,setVerifyNote]=useState(''),[verifyReference,setVerifyReference]=useState('');
 const [verified,setVerified]=useState(false);
 const [refundReference,setRefundReference]=useState(''),[refundNote,setRefundNote]=useState(''),[refundAmount,setRefundAmount]=useState(invoice.refund_amount?String(invoice.refund_amount):'');
 const [localNotice,setLocalNotice]=useState(''),[changeMethod,setChangeMethod]=useState(false),[usdQuote,setUsdQuote]=useState('');
 useEffect(()=>{setAccepted(false);setRevealed(false);setSenderName('');setReference('');setNote('');setRefundReference(invoice.refund_reference||'');setRefundNote(invoice.refund_note||'');setRefundAmount(invoice.refund_amount?String(invoice.refund_amount):'');setLocalNotice('');setChangeMethod(false)},[invoice.id,invoice.method,invoice.destination,invoice.refund_amount,invoice.refund_reference,invoice.refund_note]);
 const isReady=!!invoice.destination&&!!invoice.amount_due;
 const quoteExpired=isCrypto(invoice.method)&&invoice.quote_expires_at&&Date.now()>new Date(invoice.quote_expires_at).getTime();
 const status=statusNames[invoice.state]?.[fr?1:0]||invoice.state;
 const req=invoice.mykioo_subscription_requests;
 async function copyValue(value){
  try{await navigator.clipboard.writeText(String(value));setLocalNotice(tr('Copied to clipboard','Copié dans le presse-papiers'))}
  catch{setLocalNotice(tr('Select the address to copy it manually','Sélectionnez l’adresse pour la copier manuellement'))}
 }
 const displayMethods=invoice.method?methodNames[invoice.method]:'—';
 return <article className="mykioo-billing-invoice">
  <div className="mykioo-billing-invoice-heading"><div>
   <strong>{req?.service_name||tr('Subscription','Abonnement')}</strong>
   <small>#{invoice.id.slice(0,8).toUpperCase()} · {when(invoice.issued_at,fr)}{memberName?' · '+memberName:''}</small>
   <small>{tr('Request','Demande')}: #{invoice.request_id.slice(0,8)} · {req?.contract_days||'—'} {tr('days','jours')}</small>
  </div><span className={'mykioo-billing-chip '+(paidStatus(invoice)?'paid':invoice.state==='payment_submitted'?'submitted':'')}>{status}</span></div>
  <div className="mykioo-billing-price-row"><span>{tr(invoice.discount_code?'Discounted subscription total':'Subscription price',invoice.discount_code?'Total de l’abonnement après réduction':'Prix de l’abonnement')}</span>
    <strong>{invoice.method==='zelle'&&invoice.amount_usd!=null?money(invoice.amount_usd,'USD'):money(invoice.amount_cad,'CAD')}</strong></div>
   {invoice.discount_code&&<div className="mykioo-discount-invoice-details">
    <div className="mykioo-billing-price-row"><span>{tr('Original price','Prix avant réduction')}</span><strong>{invoice.method==='zelle'?money(invoice.gross_amount_usd,'USD'):money(invoice.gross_amount_cad,'CAD')}</strong></div>
    <div className="mykioo-billing-price-row"><span>{tr('Discount','Réduction')} ({invoice.discount_code})</span><strong>−{invoice.method==='zelle'?money(invoice.discount_amount_usd,'USD'):money(invoice.discount_amount_cad,'CAD')}</strong></div>
    <small>{tr('The invoice amount reflects your applied code.','Le montant de la facture tient compte de votre code de réduction.')}</small>
   </div>}
  {invoice.method&&<div className="mykioo-billing-price-row"><span>{tr('Selected method','Mode choisi')}</span><strong>{displayMethods}</strong></div>}
  {invoice.method&&invoice.amount_due!==null&&<div className="mykioo-billing-price-row"><span>{tr('Exact amount to send','Montant exact à envoyer')}</span><strong>{money(invoice.amount_due,invoice.currency)}</strong></div>}
  {invoice.quote_expires_at&&<p className="mykioo-billing-muted">{tr('Crypto quote valid until','Devis crypto valide jusqu’au')} {when(invoice.quote_expires_at,fr)} {quoteExpired&&<strong className="mykioo-billing-danger">{tr('— expired: do not send','— expiré : ne pas envoyer')}</strong>}</p>}
  {!owner&&['awaiting_instructions','awaiting_payment'].includes(invoice.state)&&<button type="button" className="mykioo-billing-outline" onClick={()=>setChangeMethod(v=>!v)}>{changeMethod?tr('Hide payment options','Masquer les modes de paiement'):tr('Change payment method','Modifier le mode de paiement')}</button>}
   {!owner&&(invoice.state==='awaiting_method'||changeMethod)&&<MethodPicker invoice={invoice} language={language} onAction={onAction} busy={busy}/>}
  {!owner&&invoice.state==='awaiting_instructions'&&<p className="mykioo-billing-muted"><Clock3 size={16}/>{tr('Your payment method was saved. The owner must provide your payment address or contact. Do not send money yet.','Votre mode de paiement est enregistré. Le propriétaire doit fournir l’adresse ou les coordonnées. N’envoyez rien pour le moment.')}</p>}
  {!owner&&invoice.state==='awaiting_payment'&&!isCrypto(invoice.method)&&isReady&&<div className="mykioo-billing-payment-details">
   <p><strong>{tr('Send to','Envoyer à')}:</strong> <span className="mykioo-billing-address">{invoice.destination}</span> <button type="button" onClick={()=>copyValue(invoice.destination)}><Copy size={14}/>{tr('Copy','Copier')}</button></p>
   {invoice.method==='interac'&&<p>
    {tr('For the security question, enter your name exactly as it appears on your MYKIOO account. Always use','Dans le champ de la question de sécurité, entrez votre nom exactement comme il apparaît dans votre compte MYKIOO. Utilisez toujours')}{' '}
    <strong>mykiootv</strong>{' '}{tr('as the answer.','comme réponse.')}
   </p>}
   <p>{tr('If your banking app has a message field, include this invoice reference to help us match the transfer:','Si votre application bancaire permet d’ajouter un message, indiquez cette référence pour faciliter le rapprochement :')} <strong>{invoice.id.slice(0,8).toUpperCase()}</strong></p>
  </div>}
  {!owner&&isCrypto(invoice.method)&&['awaiting_payment','payment_submitted','paid'].includes(invoice.state)&&networkWarning(invoice.method,language)}
  {!owner&&invoice.state==='awaiting_payment'&&isCrypto(invoice.method)&&isReady&&!quoteExpired&&<div className="mykioo-billing-payment-details">
    {!revealed?<><label className="mykioo-billing-ack"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/>
     <span>{invoice.method==='btc'?tr('I confirm I will send BTC only on Bitcoin Mainnet — NOT Bitcoin Cash (BCH).','Je confirme l’envoi de BTC uniquement sur Bitcoin Mainnet — PAS de Bitcoin Cash (BCH).'):
      tr('I confirm I will send SHIB on Ethereum Mainnet (ERC-20) only — NOT Shibarium, Base, Polygon or BNB Chain.','Je confirme l’envoi de SHIB uniquement sur Ethereum Mainnet (ERC-20) — PAS Shibarium, Base, Polygon ou BNB Chain.')}</span></label>
     <button type="button" disabled={!accepted} className="mykioo-billing-primary" onClick={()=>setRevealed(true)}>{tr('Show confirmed payment address','Afficher l’adresse après confirmation')}</button></>:
     <div className="mykioo-billing-crypto-address">
      <div className="mykioo-billing-qr"><QRCodeSVG value={invoice.destination} size={156} includeMargin/></div>
      <div><strong>{tr('Receiving address','Adresse de réception')} — {invoice.network}</strong>
      <code className="mykioo-billing-address">{invoice.destination}</code>
      <button type="button" onClick={()=>copyValue(invoice.destination)}><Copy size={14}/>{tr('Copy address','Copier l’adresse')}</button>
      <small>{tr('QR code contains the address only. In your wallet you must independently select the exact token, network and amount.','Le code QR contient seulement l’adresse. Dans votre portefeuille, sélectionnez le jeton, le réseau et le montant exacts.')}</small></div>
     </div>}
  </div>}
  {!owner&&invoice.state==='awaiting_payment'&&isReady&&!quoteExpired&&<form className="mykioo-billing-payment-form" onSubmit={e=>{e.preventDefault();onAction({action:'submit_payment',invoice_id:invoice.id,sender_name:senderName.trim(),payment_reference:reference.trim(),submitted_note:note.trim(),ack_network:isCrypto(invoice.method)?accepted&&revealed:true})}}>
   <strong>{tr("I've sent the payment — confirm the details",'J’ai envoyé le paiement — confirmer les renseignements')}</strong>
   <label>{isCrypto(invoice.method)?tr('Sender name (wallet or exchange account)','Nom de l’expéditeur (portefeuille ou compte de plateforme)'):tr('Name on the sending bank account','Nom du titulaire du compte bancaire expéditeur')}
    <input value={senderName} onChange={e=>setSenderName(e.target.value)} type="text" autoComplete="name" minLength={2} maxLength={120} required placeholder={tr('Name payment was sent from','Nom utilisé pour envoyer le paiement')}/></label>
   {isCrypto(invoice.method)&&<small>{tr('The sender name is not guaranteed to appear on-chain; the owner verifies the transaction separately.','Le nom de l’expéditeur n’apparaît pas nécessairement sur la chaîne de blocs; le propriétaire vérifie la transaction séparément.')}</small>}
   <label>{isCrypto(invoice.method)?tr('Blockchain transaction hash (required)','Hachage de la transaction (obligatoire)'):tr('Bank confirmation number (optional)','Numéro de confirmation bancaire (facultatif)')}
    <input value={reference} onChange={e=>setReference(e.target.value)} minLength={3} maxLength={160} required={isCrypto(invoice.method)} placeholder={isCrypto(invoice.method)?invoice.method==='btc'?'64 hexadecimal characters':'0x followed by 64 hexadecimal characters':tr('Only if your bank provides one','Seulement si votre banque en fournit un')}/></label>
   {!isCrypto(invoice.method)&&<p className="mykioo-billing-muted">{tr('A bank reference is not required. We use your sender name and the invoice amount to help identify your e-transfer, then verify receipt in our bank account.','Aucun numéro bancaire n’est obligatoire. Nous utilisons le nom de l’expéditeur et le montant pour repérer le virement, puis vérifions sa réception dans notre compte.')}</p>}
   <label>{tr('Note (optional)','Note (facultative)')}<textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={500} rows={2}/></label>
   <button type="submit" className="mykioo-billing-primary" disabled={busy||senderName.trim().length<2||(reference.trim().length>0&&reference.trim().length<3)||(isCrypto(invoice.method)&&(!accepted||!revealed||reference.trim().length<3))}>{tr("Confirm I've sent payment",'Confirmer l’envoi du paiement')}</button>
   <small>{tr('This does not confirm payment. Only the owner can verify received funds.','Cette action ne confirme pas le paiement. Seul le propriétaire peut vérifier la réception des fonds.')}</small>
  </form>}
  {!owner&&invoice.state==='payment_submitted'&&<div className="mykioo-billing-info"><Clock3 size={18}/>{tr('Your payment has been reported. The owner will confirm the actual deposit before fulfillment.','Votre paiement a été signalé. Le propriétaire vérifiera la réception réelle avant de fournir le service.')}</div>}
  {paidStatus(invoice)&&<div className="mykioo-billing-info paid"><CheckCircle2 size={18}/>{tr('Payment receipt — verified','Reçu de paiement — vérifié')} · {when(invoice.paid_at,fr)}. {tr('Service activation remains a separate owner action.','L’activation du service demeure une action distincte du propriétaire.')}</div>}
  {['partially_refunded','refunded'].includes(invoice.state)&&<div className="mykioo-billing-warning" role="status"><AlertTriangle size={20}/><div><strong>{invoice.state==='refunded'?tr('REFUNDED','REMBOURSÉ'):tr('PARTIAL REFUND','REMBOURSEMENT PARTIEL')}</strong><p>{tr('Refund recorded','Remboursement enregistré')}: {when(invoice.refunded_at,fr)}.</p>{invoice.refund_amount&&<><p><strong>{tr('Amount refunded','Montant remboursé')}:</strong> {money(invoice.refund_amount,invoice.currency)}</p><p><strong>{tr('Adjusted paid total','Total payé ajusté')}:</strong> {money(Math.max(0,Number(invoice.amount_due||0)-Number(invoice.refund_amount||0)),invoice.currency)}</p></>}{invoice.refund_reference&&<p><strong>{tr('Refund reference','Référence du remboursement')}:</strong> <code>{invoice.refund_reference}</code></p>}{invoice.refund_note&&<p><strong>{tr('Refund note','Note de remboursement')}:</strong> {invoice.refund_note}</p>}</div></div>}
  {invoice.state==='cancelled'&&<p className="mykioo-billing-muted">{tr('This invoice is closed. Contact support for questions.','Cette facture est fermée. Contactez le soutien pour toute question.')}</p>}
  {owner&&invoice.state==='awaiting_method'&&<p className="mykioo-billing-muted">{tr('Waiting for customer to choose Interac, Zelle, Bitcoin or SHIB.','En attente du choix du client : Interac, Zelle, Bitcoin ou SHIB.')}</p>}
  {owner&&['awaiting_instructions','awaiting_payment'].includes(invoice.state)&&invoice.method&&<form className="mykioo-billing-owner-form" onSubmit={e=>{e.preventDefault();onAction({action:'set_destination',invoice_id:invoice.id,destination:overrideAddress.trim(),...(isCrypto(invoice.method)&&manual.trim()?{manual_amount:manual.trim()}:{}),...(invoice.method==='zelle'&&usdQuote.trim()?{amount_usd:usdQuote.trim()}:{})})}}>
   <strong>{tr('Set payment instructions','Définir les instructions de paiement')}</strong>
   <label>{isCrypto(invoice.method)?tr('Paste Coinbase receiving address for this invoice','Collez l’adresse Coinbase pour cette facture'):tr('Recipient email or payment contact','Courriel ou coordonnées du destinataire')}
     <input value={overrideAddress} onChange={e=>setOverrideAddress(e.target.value)} maxLength={254} placeholder={invoice.method==='btc'?'bc1…':invoice.method==='shib'?'0x…':tr('Recipient contact','Coordonnées du destinataire')} required/></label>
   {invoice.method==='zelle'&&<label>{invoice.discount_code?tr('Discounted Zelle total (USD) — locked','Total Zelle réduit (USD) — verrouillé'):tr('Owner-confirmed Zelle amount (USD)','Montant Zelle (USD) confirmé par le propriétaire')}
      <input type="number" step="0.01" min="0.01" value={invoice.discount_code?String(invoice.amount_usd):usdQuote} readOnly={!!invoice.discount_code} onChange={e=>setUsdQuote(e.target.value)}
       placeholder={invoice.amount_usd!=null?String(invoice.amount_usd):tr('Required before Zelle payment','Requis avant paiement Zelle')}/></label>}
    {isCrypto(invoice.method)&&<>
    <p className="mykioo-billing-muted">{tr('A current CAD crypto quote will be fetched when you save. It is valid for 24 hours.','Une cotation crypto en CAD sera récupérée lors de l’enregistrement. Elle sera valide 24 heures.')}</p>
    <label>{tr('Optional: manually verified crypto amount if quote service is unavailable','Facultatif : montant crypto vérifié manuellement si la cotation est indisponible')}
     <input value={manual} type="number" step={invoice.method==='btc'?'0.00000001':'1'} min="0.00000001" placeholder={tr('Leave blank for live quote','Laisser vide pour une cotation en direct')} onChange={e=>setManual(e.target.value)}/></label>
    {networkWarning(invoice.method,language)}
   </>}
   <button type="submit" disabled={busy} className="mykioo-billing-primary">{tr('Issue / refresh payment instructions','Émettre / actualiser les instructions')}</button>
  </form>}
  {owner&&invoice.destination&&<div className="mykioo-billing-owner-address"><strong>{tr('Destination on invoice','Destination sur la facture')}</strong><code>{invoice.destination}</code></div>}
  {owner&&invoice.state==='payment_submitted'&&<p className="mykioo-billing-info"><Clock3 size={18}/>{tr('Customer reports payment sent. Check your bank or Coinbase yourself.','Le client indique avoir payé. Vérifiez vous-même votre banque ou Coinbase.')}</p>}
  {invoice.sender_name&&<p className="mykioo-billing-muted"><strong>{tr('Payment sent from','Paiement envoyé par')}:</strong> {invoice.sender_name}</p>}
  {invoice.payment_reference&&<p className="mykioo-billing-muted"><strong>{tr('Transaction / confirmation number','Numéro de transaction / confirmation')}:</strong> <code>{invoice.payment_reference}</code></p>}
  {invoice.submitted_note&&<p className="mykioo-billing-muted"><strong>{tr('Customer note','Note du client')}:</strong> {invoice.submitted_note}</p>}
  {invoice.submitted_at&&<p className="mykioo-billing-muted">{tr('Customer confirmation submitted','Confirmation du client envoyée')}: {when(invoice.submitted_at,fr)}</p>}
  {owner&&['payment_submitted','awaiting_payment'].includes(invoice.state)&&<form className="mykioo-billing-owner-form" onSubmit={e=>{e.preventDefault();onAction({action:'confirm_paid',invoice_id:invoice.id,verified,verification_note:verifyNote.trim(),payment_reference:verifyReference.trim()})}}>
    <strong>{tr('Confirm received payment','Confirmer le paiement reçu')}</strong>
    {isCrypto(invoice.method)&&!invoice.payment_reference&&<label>{tr('Verified transaction hash','Hachage de la transaction vérifiée')}
     <input value={verifyReference} maxLength={160} onChange={e=>setVerifyReference(e.target.value)} required/></label>}
    <label>{tr('Private verification note (optional)','Note privée de vérification (facultative)')}
      <input value={verifyNote} maxLength={500} onChange={e=>setVerifyNote(e.target.value)}/></label>
    <label className="mykioo-billing-ack"><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)}/>
     {tr('I personally verified the correct amount and recipient in my bank or Coinbase account.','J’ai personnellement vérifié le montant et le destinataire dans ma banque ou mon compte Coinbase.')}</label>
    <button type="submit" className="mykioo-billing-primary" disabled={!verified||busy}>{tr('Mark verified & paid','Marquer comme vérifié et payé')}</button>
   </form>}
  {owner&&['paid','partially_refunded','refunded'].includes(invoice.state)&&<form className="mykioo-billing-owner-form" onSubmit={async e=>{e.preventDefault();if(await mykiooConfirm(tr('Record this payment as refunded? Use this only AFTER the money has actually been returned. If the linked request is still pending and was never activated, MYKIOO will close that wrong request so you can create the corrected one.','Enregistrer ce paiement comme remboursé ? Utilisez cette option seulement APRÈS avoir réellement retourné l’argent. Si la demande liée est encore en attente et n’a jamais été activée, MYKIOO fermera cette mauvaise demande afin que vous puissiez créer la demande corrigée.'),{title:tr('Record issued refund','Enregistrer le remboursement effectué'),confirmText:tr('Yes, record refund','Oui, enregistrer le remboursement')}))onAction({action:'mark_refunded',invoice_id:invoice.id,refund_confirmed:true,refund_amount:Number(refundAmount),refund_reference:refundReference.trim(),refund_note:refundNote.trim()})}}>
    <strong>{tr('Refund / price adjustment','Remboursement / ajustement du prix')}</strong>
    <label>{tr('Amount refunded','Montant remboursé')} ({invoice.currency||'CAD'})<input type="number" min="0.01" max={Number(invoice.amount_due||0)} step={invoice.currency==='BTC'?'0.00000001':'0.01'} value={refundAmount} onChange={e=>setRefundAmount(e.target.value)} required/></label>
    <small>{tr('Original paid amount','Montant payé initial')}: {money(invoice.amount_due,invoice.currency)} · {tr('Adjusted paid total','Total payé ajusté')}: {refundAmount?money(Math.max(0,Number(invoice.amount_due||0)-Number(refundAmount||0)),invoice.currency):'—'}</small>
    <label>{tr('Refund reference (optional)','Référence du remboursement (facultative)')}<input value={refundReference} maxLength={160} onChange={e=>setRefundReference(e.target.value)} placeholder={tr('Bank / PayPal / transaction reference','Référence bancaire / PayPal / transaction')}/></label>
    <label>{tr('Refund note (optional)','Note de remboursement (facultative)')}<input value={refundNote} maxLength={500} onChange={e=>setRefundNote(e.target.value)} placeholder={tr('e.g. Customer ordered wrong duration','ex. Le client a choisi la mauvaise durée')}/></label>
    <button type="submit" className="mykioo-billing-outline" disabled={busy||!refundAmount||Number(refundAmount)<=0||Number(refundAmount)>Number(invoice.amount_due||0)}>{tr(invoice.refund_amount?'Update refund amount':'Record refund','Mettre à jour le remboursement')}</button>
   </form>}
  {owner&&invoice.state==='payment_submitted'&&<button type="button" className="mykioo-billing-outline" disabled={busy} onClick={async()=>{if(await mykiooConfirm(tr('Return this claim for correction? No refund or charge occurs.','Retourner cette déclaration pour correction ? Aucun remboursement ni prélèvement.')))onAction({action:'reject_submission',invoice_id:invoice.id})}}>{tr('Return claim for correction','Retourner la déclaration pour correction')}</button>}
  {owner&&!paidStatus(invoice)&&!['cancelled','refunded'].includes(invoice.state)&&<button type="button" className="mykioo-billing-outline" disabled={busy} onClick={async()=>{if(await mykiooConfirm(tr('Cancel this unpaid invoice? This does not cancel the subscription request.','Annuler cette facture impayée ? Cela n’annule pas la demande d’abonnement.')))onAction({action:'cancel_invoice',invoice_id:invoice.id})}}>{tr('Cancel unpaid invoice','Annuler la facture impayée')}</button>}
  {localNotice&&<p role="status" className="mykioo-billing-muted">{localNotice}</p>}
 </article>;
}
export function MemberBilling({userId,language='en',highlightInvoiceId=null}){
 const tr=(en,fr)=>trFor(language,en,fr);
 const [invoices,setInvoices]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const reload=useCallback(async()=>{
  if(!supabase||!userId)return;
  const {data,error:fetchError}=await supabase.from('mykioo_billing_invoices')
   .select('*,mykioo_subscription_requests(service_name,status,contract_days,request_type)')
   .eq('member_id',userId).order('issued_at',{ascending:false}).limit(100);
  if(fetchError)throw fetchError;
  setInvoices(data||[]);
 },[userId]);
 useEffect(()=>{let active=true;setLoading(true);
  reload().catch(()=>{if(active)setError(tr('Could not load invoices','Impossible de charger les factures'))}).finally(()=>{if(active)setLoading(false)});
  const timer=setInterval(()=>{if(document.visibilityState==='visible')reload().catch(()=>{})},30000);
  return()=>{active=false;clearInterval(timer)}
 },[reload]);
 async function action(payload){setBusy(true);setError('');setNotice('');
  try{await billingAction(payload);await reload();setNotice(tr('Invoice updated','Facture mise à jour'))}
  catch(err){setError(err.message||tr('Unable to update invoice','Impossible de modifier la facture'))}
  finally{setBusy(false)}
 }
 const visibleInvoices=highlightInvoiceId?invoices.filter(invoice=>invoice.id===highlightInvoiceId):invoices;
 return <section className="mykioo-billing">
  <div className="mykioo-billing-head"><div><h2><Receipt size={22}/>{tr('Payments & crypto invoices','Paiements et factures crypto')}</h2>
   <p>{tr('Send payment using the invoice instructions, then confirm you have sent it. The owner verifies actual receipt separately. BTC and SHIB instructions are prepared by the owner.','Effectuez le paiement selon les instructions de la facture, puis confirmez son envoi. Le propriétaire vérifiera la réception réelle. Les instructions BTC et SHIB sont préparées par le propriétaire.')}</p></div>
   <button type="button" onClick={()=>{setLoading(true);reload().catch(()=>setError(tr('Could not refresh','Actualisation impossible'))).finally(()=>setLoading(false))}}><RefreshCw size={17}/>{tr('Refresh','Actualiser')}</button>
  </div>
  {error&&<p className="mykioo-billing-error" role="alert">{error}</p>}{notice&&<p className="mykioo-billing-notice" role="status">{notice}</p>}
  {loading&&<p className="mykioo-billing-muted">{tr('Loading invoices…','Chargement des factures…')}</p>}
  {!loading&&visibleInvoices.length===0&&<p className="mykioo-billing-empty">{tr('No payment instructions are available yet. Submit a subscription request or check back once the owner prepares your crypto invoice.','Aucune instruction de paiement n’est disponible pour le moment. Soumettez une demande ou revenez lorsque le propriétaire préparera votre facture crypto.')}</p>}
  <div className="mykioo-billing-list">{visibleInvoices.map(inv=><InvoiceCard key={inv.id} invoice={inv} language={language} busy={busy} onAction={action}/>)}</div>
 </section>;
}
export function OwnerBilling({language='en',userId='',requests=[],members=[],onSaved,onOpenAgents}){
 const tr=(en,fr)=>trFor(language,en,fr);
 const [settings,setSettings]=useState(null),[invoices,setInvoices]=useState([]),[loading,setLoading]=useState(true);
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[requestId,setRequestId]=useState('');
 const [cad,setCad]=useState('80'),[usd,setUsd]=useState('');
 const [cryptoAddress,setCryptoAddress]=useState(''),[cryptoAmount,setCryptoAmount]=useState('');
 const [packagePrices,setPackagePrices]=useState([]),[usdDrafts,setUsdDrafts]=useState({});
 const [ownerPage,setOwnerPage]=useRememberedState('mykioo-ui:owner:'+userId+':billing-view-v2','inbox');
 const [invoiceFilter,setInvoiceFilter]=useRememberedState('mykioo-ui:owner:'+userId+':billing-filter-v2','all');
 const [form,setForm]=useState({default_cad:'80',default_usd:'60',interac_destination:'',zelle_destination:''});
 const reload=useCallback(async()=>{
  const [s,i,pr]=await Promise.all([
   supabase.from('mykioo_billing_settings').select('*').eq('id',1).single(),
   supabase.from('mykioo_billing_invoices').select('*,mykioo_subscription_requests(service_name,status,contract_days,request_type)').order('issued_at',{ascending:false}).limit(200),
   supabase.from('mykioo_package_prices').select('contract_days,device_count,price_cad,price_usd').order('contract_days').order('device_count')
  ]);
  if(s.error||i.error||pr.error)throw(s.error||i.error||pr.error);
  setSettings(s.data);setInvoices(i.data||[]);setPackagePrices(pr.data||[]);
  setUsdDrafts(current=>{
   const next={...current};
   for(const row of pr.data||[]){
    const k=row.contract_days+':'+row.device_count;
    if(!(k in next))next[k]=row.price_usd==null?'':String(row.price_usd);
   }
   return next;
  });
  setError('');
 },[]);
 useEffect(()=>{let active=true;reload().then(()=>{if(active)setLoading(false)}).catch(()=>{if(active){setError(tr('Billing data could not be loaded.','Impossible de charger les données de facturation.'));setLoading(false)}});
  const timer=setInterval(()=>{if(document.visibilityState==='visible')reload().catch(()=>{})},30000);return()=>{active=false;clearInterval(timer)}
 },[reload]);
 useEffect(()=>{if(settings)setForm({default_cad:String(settings.default_cad),default_usd:String(settings.default_usd),interac_destination:settings.interac_destination||'',zelle_destination:settings.zelle_destination||''})},[settings?.updated_at]);
 const payable=requests.filter(r=>r.request_type!=='trial'&&['pending','in_review'].includes(r.status)&&
   (!r.preferred_payment_method||['btc','shib'].includes(r.preferred_payment_method))&&
   !invoices.some(inv=>inv.request_id===r.id));
 const selectedRequest=payable.find(r=>r.id===requestId);
 useEffect(()=>{
  if(!selectedRequest)return;
  setCad(String(selectedRequest.quoted_price_cad??settings?.default_cad??80));
  setUsd(selectedRequest.preferred_payment_method?
   (selectedRequest.contract_days===365&&selectedRequest.device_count===1?String(settings?.default_usd??60):''):
   String(settings?.default_usd??60));
 },[requestId,selectedRequest?.quoted_price_cad,settings?.default_usd]);
 const accounts=new Map(members.map(m=>[m.user_id,m.display_name||m.email||m.user_id]));
 const reviewCount=invoices.filter(i=>i.state==='payment_submitted').length;
 const cryptoCount=payable.filter(r=>['btc','shib'].includes(r.preferred_payment_method)).length;
 const shownInvoices=invoices.filter(i=>invoiceFilter==='all'||
  invoiceFilter==='review'&&i.state==='payment_submitted'||
  invoiceFilter==='open'&&['awaiting_method','awaiting_instructions','awaiting_payment'].includes(i.state)||
  invoiceFilter==='paid'&&['paid','partially_refunded','refunded'].includes(i.state));
 async function action(payload){
  setBusy(true);setError('');setNotice('');
  try{const result=await billingAction(payload);await reload();await onSaved?.();setNotice(payload.action==='mark_refunded'?(result.request_closed?tr('Refund recorded. The wrong pending request was closed; create a new request with the correct duration and device count.','Remboursement enregistré. La mauvaise demande en attente a été fermée; créez une nouvelle demande avec la bonne durée et le bon nombre d’appareils.'):tr('Refund recorded in payment history.','Remboursement enregistré dans l’historique des paiements.')):tr('Billing change saved','Modification enregistrée'))}
  catch(err){setError(err.message||tr('Billing operation failed','Échec de l’opération de facturation'))}
  finally{setBusy(false)}
 }
 async function saveSettings(e){e.preventDefault();await action({action:'save_settings',...form});}
 async function issue(e){
  e.preventDefault();if(!requestId||busy)return;
  const crypto=['btc','shib'].includes(selectedRequest?.preferred_payment_method);
  if(crypto&&!cryptoAddress.trim()){
   setError(tr('Paste the correct receiving address first.','Collez d’abord l’adresse de réception appropriée.'));return;
  }
  setBusy(true);setError('');setNotice('');
  try{
   const issued=await billingAction({action:'issue_invoice',request_id:requestId,
     ...(crypto?{}:{amount_cad:Number(cad),amount_usd:Number(usd)})});
   if(crypto){
    await billingAction({action:'set_destination',invoice_id:issued.invoice.id,destination:cryptoAddress.trim(),
     ...(cryptoAmount.trim()?{manual_amount:cryptoAmount.trim()}:{})});
   }
   await reload();
   setRequestId('');setCryptoAddress('');setCryptoAmount('');setOwnerPage('payments');setInvoiceFilter('all');
   setNotice(crypto?tr('Crypto invoice and payment instructions are ready for the customer.','La facture et les instructions crypto sont prêtes pour le client.'):tr('Legacy invoice issued.','Ancienne facture émise.'));
  }catch(err){
   await reload().catch(()=>{});
   setError(err.message||tr('Could not issue invoice. If created, finish instructions in its billing card.','Impossible d’émettre la facture. Si elle a été créée, terminez les instructions dans sa fiche.'));
  }finally{setBusy(false)}
 }
 async function saveUsdPrices(e){
  e.preventDefault();if(busy)return;
  const prices=packagePrices.map(row=>({contract_days:row.contract_days,device_count:row.device_count,
    price_usd:String(usdDrafts[row.contract_days+':'+row.device_count]??'').trim()}));
  await action({action:'save_usd_prices',prices});
 }
 return <section className="mykioo-billing">
  <div className="mykioo-billing-head"><div><h2><Wallet size={23}/>{tr('Payments & receipts','Paiements et reçus')}</h2>
   <p>{tr('Review subscriptions, agent package purchases and agent orders together. Confirm real funds in your bank or wallet before marking anything paid.','Retrouvez ici les paiements d’abonnements, de forfaits agents et de commandes agents. Vérifiez les fonds réellement reçus dans votre banque ou portefeuille avant toute confirmation.')}</p></div>
   <button type="button" onClick={()=>reload().catch(()=>setError(tr('Could not refresh','Actualisation impossible')))}><RefreshCw size={17}/>{tr('Refresh','Actualiser')}</button></div>
  {error&&<p className="mykioo-billing-error" role="alert">{error}</p>}{notice&&<p className="mykioo-billing-notice" role="status">{notice}</p>}
  
   <div className="mykioo-owner-billing-tabs" role="tablist" aria-label={tr('Billing sections','Sections de facturation')}>
    <button type="button" role="tab" aria-selected={ownerPage==='inbox'} onClick={()=>setOwnerPage('inbox')}>{tr('Payment Inbox','Paiements à traiter')}</button>
     <button type="button" role="tab" aria-selected={ownerPage==='payments'} onClick={()=>setOwnerPage('payments')}>{tr('All invoices','Toutes les factures')}{reviewCount>0&&<span className="mykioo-owner-billing-count">{reviewCount}</span>}</button>
    <button type="button" role="tab" aria-selected={ownerPage==='crypto'} onClick={()=>setOwnerPage('crypto')}>{tr('Crypto invoices','Factures crypto')}{cryptoCount>0&&<span className="mykioo-owner-billing-count">{cryptoCount}</span>}</button>
    <button type="button" role="tab" aria-selected={ownerPage==='discounts'} onClick={()=>setOwnerPage('discounts')}>{tr('Discount codes','Codes de réduction')}</button>
     <button type="button" role="tab" aria-selected={ownerPage==='settings'} onClick={()=>setOwnerPage('settings')}>{tr('Payment settings','Paramètres de paiement')}</button>
   </div>
   {loading?<p className="mykioo-billing-muted">{tr('Loading billing…','Chargement de la facturation…')}</p>:<>
     {ownerPage==='inbox'&&<OwnerPaymentInbox language={language} invoices={invoices} members={members} onOpenAgents={onOpenAgents} onRefresh={async()=>{await reload();await onSaved?.()}} renderInvoice={inv=><InvoiceCard key={inv.id} invoice={inv} memberName={accounts.get(inv.member_id)} language={language} owner busy={busy} onAction={action}/>}/>}
    {ownerPage==='discounts'&&<div className="mykioo-owner-billing-pane"><OwnerDiscountCodes language={language} userId={userId}/></div>}
     {ownerPage==='settings'&&<div className="mykioo-owner-billing-pane">
     <p className="mykioo-billing-muted">{tr('Set receiving contacts and USD prices for future transactions.','Configurez les coordonnées de réception et les prix USD pour les prochaines transactions.')}</p>
     <form className="mykioo-billing-box" onSubmit={saveSettings}>
    <h3><Settings size={18}/>{tr('Billing defaults & receiving contacts','Tarifs par défaut et coordonnées de réception')}</h3>
    <p className="mykioo-billing-muted">{tr('The package catalog determines new subscription prices in CAD. These amounts are legacy defaults and the USD quote for one device for 12 months.','Le catalogue fixe les prix CAD. Ces montants servent aux anciens dossiers et au devis USD pour 1 appareil sur 12 mois.')}</p>
    <div className="mykioo-billing-form-grid">
      <label>{tr('Legacy default CAD price','Prix CAD par défaut des anciens dossiers')}<input type="number" min="0.01" step="0.01" value={form.default_cad} onChange={e=>setForm(v=>({...v,default_cad:e.target.value}))} required/></label>
      <label>{tr('1-device / 12-month USD default','Prix USD par défaut : 1 appareil / 12 mois')}<input type="number" min="0.01" step="0.01" value={form.default_usd} onChange={e=>setForm(v=>({...v,default_usd:e.target.value}))} required/></label>
      <label>{tr('Interac e-Transfer receiving email','Courriel de réception Interac')}<input type="text" maxLength={254} value={form.interac_destination} onChange={e=>setForm(v=>({...v,interac_destination:e.target.value}))} placeholder={tr('Add your Interac receiving email','Ajoutez votre courriel de réception')}/></label>
      <label>{tr('Zelle receiving email / US phone','Courriel ou numéro américain Zelle')}<input type="text" maxLength={254} value={form.zelle_destination} onChange={e=>setForm(v=>({...v,zelle_destination:e.target.value}))} placeholder={tr('Add your Zelle receiving contact','Ajoutez vos coordonnées Zelle')}/></label>
    </div>
    <button type="submit" className="mykioo-billing-primary" disabled={busy}>{tr('Save billing settings','Enregistrer les paramètres')}</button>
    <p className="mykioo-billing-muted">{tr('BTC and SHIB receiving addresses are entered on each invoice once the customer selects crypto. Never enter your Coinbase password or seed phrase.','Les adresses BTC et SHIB sont saisies sur chaque facture après le choix du client. N’entrez jamais votre mot de passe Coinbase ni votre phrase de récupération.')}</p>
   </form>
   <form className="mykioo-billing-box" onSubmit={saveUsdPrices}>
     <h3><Settings size={18}/>{tr('One-time Zelle USD package prices','Prix des forfaits Zelle en USD (à configurer une fois)')}</h3>
     <p className="mykioo-billing-muted">{tr('CAD prices are fixed. Enter your chosen USD price for any package you want to offer through Zelle. Leave blank to disable Zelle for that package until configured.','Les prix CAD sont fixes. Saisissez votre prix USD pour les forfaits que vous souhaitez proposer avec Zelle. Laissez vide pour désactiver Zelle pour ce forfait jusqu’à sa configuration.')}</p>
     <div className="mykioo-usd-price-grid">
      {packagePrices.map(price=>{
       const key=price.contract_days+':'+price.device_count;
       return <label key={key}>
        <span>{price.contract_days===365?tr('12 months','12 mois'):tr('24 months','24 mois')} · {price.device_count} {tr('device(s)','appareil(s)')} · CA$ {Number(price.price_cad).toFixed(2)}</span>
        <input type="number" step="0.01" min="0.01" placeholder={tr('USD not set','USD non défini')}
          value={usdDrafts[key]??''} onChange={e=>setUsdDrafts(v=>({...v,[key]:e.target.value}))}/>
       </label>;
      })}
     </div>
     <button type="submit" className="mykioo-billing-primary" disabled={busy||packagePrices.length!==10}>{tr('Save USD package prices','Enregistrer les prix USD')}</button>
    </form>
    
    </div>}
    {ownerPage==='crypto'&&<div className="mykioo-owner-billing-pane">
     <form className="mykioo-billing-box" onSubmit={issue}>
     <h3><FileText size={18}/>{tr('Issue cryptocurrency invoice','Émettre une facture en cryptomonnaie')}</h3>
     <p className="mykioo-billing-muted">{tr('Only BTC and SHIB requests need you to issue an invoice. Interac and Zelle payment confirmations arrive automatically in the verification list below.','Seules les demandes BTC et SHIB nécessitent l’émission d’une facture. Les confirmations Interac et Zelle apparaissent automatiquement dans la liste de vérification ci-dessous.')}</p>
     <label>{tr('Crypto subscription request','Demande d’abonnement crypto')}
      <select required value={requestId} onChange={e=>{setRequestId(e.target.value);setCryptoAddress('');setCryptoAmount('')}}>
       <option value="">{tr('Choose request','Choisir une demande')}</option>
       {payable.map(r=><option value={r.id} key={r.id}>{accounts.get(r.member_id)||r.member_id.slice(0,8)} · {r.service_name} · {r.contract_days===365?'12':'24'} {tr('months','mois')} · {r.device_count||1} {tr('device(s)','appareil(s)')} · {(r.preferred_payment_method||'legacy').toUpperCase()} · #{r.id.slice(0,8)}</option>)}
      </select></label>
     {payable.length===0&&<p className="mykioo-billing-muted">{tr('No crypto requests awaiting an invoice.','Aucune demande crypto en attente de facture.')}</p>}
     {selectedRequest&&['btc','shib'].includes(selectedRequest.preferred_payment_method)?<>
      <div className="mykioo-billing-price-row"><span>{tr('Amount after discount (CAD)','Montant après réduction (CAD)')}</span><strong>CA$ {Number(selectedRequest.quoted_price_cad).toFixed(2)}</strong></div>
       {selectedRequest.discount_code&&<p className="mykioo-billing-muted">{tr('Discount code','Code de réduction')}: <strong>{selectedRequest.discount_code}</strong> · {tr('CAD saved','CAD économisés')}: CA$ {Number(selectedRequest.discount_amount_cad||0).toFixed(2)}</p>}
      {networkWarning(selectedRequest.preferred_payment_method,language)}
      <label>{selectedRequest.preferred_payment_method==='btc'?tr('Bitcoin Mainnet bc1 receiving address','Adresse de réception Bitcoin Mainnet bc1'):tr('SHIB Ethereum Mainnet ERC-20 receiving address','Adresse de réception SHIB sur Ethereum Mainnet ERC-20')}
       <input value={cryptoAddress} onChange={e=>setCryptoAddress(e.target.value)} maxLength={254} required placeholder={selectedRequest.preferred_payment_method==='btc'?'bc1…':'0x…'}/>
      </label>
      <label>{tr('Optional: manually confirmed crypto amount','Facultatif : montant crypto vérifié manuellement')}
       <input type="number" min="0.00000001" step={selectedRequest.preferred_payment_method==='btc'?'0.00000001':'1'} value={cryptoAmount} onChange={e=>setCryptoAmount(e.target.value)} placeholder={tr('Blank = automatic live quote','Vide = taux de change en direct')}/>
      </label>
      <p className="mykioo-billing-muted">{tr('One action creates the invoice and prepares the receiving instructions. The crypto quote expires in 24 hours.','Une seule action crée la facture et prépare les instructions. La cotation crypto expire dans 24 heures.')}</p>
     </>:selectedRequest&&<div className="mykioo-billing-form-grid">
      <label>{tr('Legacy amount (CAD)','Ancien montant (CAD)')}<input type="number" step="0.01" min="0.01" value={cad} onChange={e=>setCad(e.target.value)} required/></label>
      <label>{tr('Legacy amount (USD)','Ancien montant (USD)')}<input type="number" step="0.01" min="0.01" value={usd} onChange={e=>setUsd(e.target.value)} required/></label>
     </div>}
     <button type="submit" disabled={busy||!requestId||(['btc','shib'].includes(selectedRequest?.preferred_payment_method)&&!cryptoAddress.trim())} className="mykioo-billing-primary">{busy?tr('Preparing…','Préparation…'):tr('Create crypto invoice and payment instructions','Créer la facture crypto et les instructions de paiement')}</button>
    </form>
   
    </div>}
    {ownerPage==='payments'&&<div className="mykioo-owner-billing-pane">
     <div className="mykioo-owner-billing-filter">
      <label>{tr('Show payments','Afficher les paiements')}
       <select value={invoiceFilter} onChange={e=>setInvoiceFilter(e.target.value)}>
        <option value="review">{tr('Need verification','À vérifier')}</option>
        <option value="open">{tr('Awaiting payment','En attente de paiement')}</option>
        <option value="paid">{tr('Verified','Vérifiés')}</option>
        <option value="all">{tr('All records','Tous les dossiers')}</option>
       </select>
      </label>
      <span>{shownInvoices.length} / {invoices.length} {tr('records','dossiers')}</span>
     </div>
     <div className="mykioo-billing-box">
    <h3><Receipt size={18}/>{tr('Payment confirmations & crypto invoices','Confirmations de paiement et factures crypto')}</h3>
    <p className="mykioo-billing-muted">{tr('Only mark a payment verified after checking the actual bank deposit or confirmed Coinbase transaction. Customer submissions alone are not proof.','Confirmez le paiement seulement après vérification du dépôt bancaire ou de la transaction Coinbase confirmée. Une déclaration du client ne constitue pas une preuve.')}</p>
    {shownInvoices.length===0?<p className="mykioo-billing-empty">{tr('No payments match this filter.','Aucun paiement pour ce filtre.')}</p>:
     <div className="mykioo-billing-list">{shownInvoices.map(inv=><InvoiceCard key={inv.id} invoice={inv} memberName={accounts.get(inv.member_id)} language={language} owner busy={busy} onAction={action}/>)}</div>}
   </div>

    </div>}
   </>}
 </section>;
}
