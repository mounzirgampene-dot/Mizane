// MIZANE — Coffre privé des justificatifs comptables, partagé par entreprise.
import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
import {SUPABASE_URL,SUPABASE_ANON_KEY} from "./supabase-config.js";
import {createAccountingDocumentMetadata,verifyAccountingDocumentFile} from "./accounting-documents.js";
import {syncAccounting} from "./accounting-sync.js";
const ACTIVE_COMPANY_KEY="mizane_active_company_v1",BUCKET="accounting-evidence";
let clientPromise;
async function client(){if(!clientPromise)clientPromise=Promise.resolve(createClient(SUPABASE_URL,SUPABASE_ANON_KEY));return clientPromise;}
async function context(){
 const companyId=localStorage.getItem(ACTIVE_COMPANY_KEY)||"";if(!companyId)return null;
 const supabase=await client(),{data:sessionData,error:sessionError}=await supabase.auth.getSession();if(sessionError)throw sessionError;
 const user=sessionData?.session?.user;if(!user)throw new Error("Connectez-vous au portail MIZANE pour accéder au coffre documentaire partagé.");
 const {data:membership,error}=await supabase.from("company_memberships").select("role,status").eq("company_id",companyId).eq("user_id",user.id).maybeSingle();if(error)throw error;
 if(!membership||membership.status!=="active")throw new Error("Votre compte n’a pas d’accès actif à l’entreprise sélectionnée.");
 return{supabase,companyId,user,role:membership.role,canWrite:["admin","accountant"].includes(membership.role)};
}
function safeFileName(value){return String(value||"justificatif").split(/[\\/]/).pop().replace(/[^a-zA-Z0-9._-]+/g,"_").slice(0,120)||"justificatif";}
function mapDocument(row){return{id:row.id,fileName:row.file_name,mimeType:row.mime_type,size:Number(row.file_size),uploadedAt:row.created_at,storage:"supabase_storage",type:row.document_type||"other",documentDate:row.document_date||"",counterparty:row.counterparty||"",reference:row.document_reference||"",journal:row.journal_code||"",notes:row.notes||""};}
export async function uploadCloudAccountingDocument({file,entryLocalIds,metadata={},documentId,onStatus=()=>{}}={}){
 const ctx=await context();if(!ctx)throw new Error("Aucune entreprise cloud active. Connectez-vous et sélectionnez une entreprise.");
 if(!ctx.canWrite)throw new Error("Le rôle Lecteur ne permet pas de joindre des pièces comptables.");
 await verifyAccountingDocumentFile(file);
 const localIds=[...new Set((entryLocalIds||[]).map(Number))],id=documentId||globalThis.crypto?.randomUUID?.();
 const checked=createAccountingDocumentMetadata({id,file,entryIds:localIds,metadata});if(!checked.ok)throw new Error(checked.errors.join(" "));
 if(!localIds.length)throw new Error("Aucune écriture valide à associer au justificatif.");
 const {data:existing,error:existingError}=await ctx.supabase.from("accounting_documents").select("id,file_name,mime_type,file_size,created_at").eq("company_id",ctx.companyId).eq("id",id).maybeSingle();
 if(existingError)throw existingError;
 if(existing){
  const {data:existingLinks,error:existingLinksError}=await ctx.supabase.from("accounting_document_entry_links").select("entry_id").eq("company_id",ctx.companyId).eq("document_id",id);
  if(existingLinksError)throw existingLinksError;
  let existingLocalStore;try{existingLocalStore=JSON.parse(localStorage.getItem("mizane_v1")||"null");}catch{throw new Error("Les données locales sont illisibles : impossible de vérifier le rattachement du justificatif.");}
  const expectedUids=localIds.map(localId=>String((existingLocalStore?.entries||[]).find(entry=>Number(entry.id)===localId)?.client_uid||"")).filter(Boolean);
  if(expectedUids.length!==localIds.length)throw new Error("Identifiant client manquant pour vérifier le justificatif déjà déposé.");
  const {data:linkedEntries,error:linkedEntriesError}=await ctx.supabase.from("accounting_entries").select("id").eq("company_id",ctx.companyId).in("client_uid",expectedUids);
  if(linkedEntriesError)throw linkedEntriesError;
  const expected=new Set((linkedEntries||[]).map(row=>row.id));
  if(expected.size===localIds.length&&(existingLinks||[]).some(link=>expected.has(link.entry_id)))return{id:existing.id,fileName:existing.file_name,mimeType:existing.mime_type,size:Number(existing.file_size),uploadedAt:existing.created_at,storage:"supabase_storage",alreadyUploaded:true};
  throw new Error("Un justificatif portant déjà cet identifiant existe dans le coffre, mais son association ne correspond pas à cette écriture. Aucune copie supplémentaire n'a été créée.");
 }
 const readLocalClientUids=()=>{
  let localStore;
  try{localStore=JSON.parse(localStorage.getItem("mizane_v1")||"null");}catch{throw new Error("Les données locales sont illisibles : impossible d'identifier l'écriture à associer.");}
  const entries=Array.isArray(localStore?.entries)?localStore.entries:[];
  return new Map(localIds.map(localId=>[localId,String(entries.find(entry=>Number(entry.id)===localId)?.client_uid||"")]).filter(([,uid])=>uid));
 };
 const findEntries=async()=>{
  const clientUids=readLocalClientUids();
  if(clientUids.size!==localIds.length)return new Map();
  const {data,error}=await ctx.supabase.from("accounting_entries").select("id,client_uid").eq("company_id",ctx.companyId).in("client_uid",[...clientUids.values()]);
  if(error)throw error;
  const byUid=new Map((data||[]).map(row=>[String(row.client_uid),row.id]));
  return new Map([...clientUids].filter(([,uid])=>byUid.has(uid)).map(([localId,uid])=>[localId,byUid.get(uid)]));
 };
 let byLocalId=await findEntries(),missing=localIds.filter(value=>!byLocalId.has(value));
 if(missing.length){
  onStatus("Synchronisation de l'écriture avec l'espace professionnel…");
  try{await syncAccounting(ctx.supabase,ctx.companyId,ctx.role);}
  catch(error){throw new Error("La synchronisation préalable a échoué : "+(error?.message||"erreur inconnue")+". Votre justificatif est conservé sur cet appareil. Corrigez le problème puis réessayez.");}
  byLocalId=await findEntries();missing=localIds.filter(value=>!byLocalId.has(value));
  if(missing.length)throw new Error("L'écriture n'a pas été retrouvée dans le cloud après synchronisation. Son identifiant client n'est pas présent dans la comptabilité cloud. Votre justificatif est conservé sur cet appareil.");
 }
 onStatus("Écriture synchronisée. Dépôt du justificatif dans le coffre privé…");
 const form=new FormData();
 form.append("file",file,file.name);
 form.append("metadata",JSON.stringify({
  id,
  company_id:ctx.companyId,
  entry_ids:[...byLocalId.values()],
  document_type:checked.document.type,
  document_date:checked.document.documentDate||null,
  counterparty:checked.document.counterparty||null,
  document_reference:checked.document.reference||null,
  journal_code:checked.document.journal||null,
  notes:checked.document.notes||null
 }));
 onStatus("Vérification du fichier et dépôt sécurisé dans le coffre privé…");
 const {data,error:uploadError}=await ctx.supabase.functions.invoke("upload-accounting-document",{body:form});
 if(uploadError)throw new Error(uploadError.message||"Le dépôt sécurisé du justificatif a échoué.");
 if(!data||data.id!==id||data.storage!=="supabase_storage")throw new Error("Le serveur n’a pas confirmé l’enregistrement du justificatif. Votre copie locale est conservée.");
 return data;
}
export async function listCloudAccountingDocumentsForEntry(entryLocalId){
 const ctx=await context();if(!ctx)return null;
 let localStore;try{localStore=JSON.parse(localStorage.getItem("mizane_v1")||"null");}catch{throw new Error("Les données locales sont illisibles : impossible d'identifier l'écriture.");}
 const clientUid=String((localStore?.entries||[]).find(item=>Number(item.id)===Number(entryLocalId))?.client_uid||"");
 if(!clientUid)return[];
 const {data:entry,error:entryError}=await ctx.supabase.from("accounting_entries").select("id").eq("company_id",ctx.companyId).eq("client_uid",clientUid).maybeSingle();if(entryError)throw entryError;if(!entry)return[];
 const {data:links,error:linkError}=await ctx.supabase.from("accounting_document_entry_links").select("document_id").eq("company_id",ctx.companyId).eq("entry_id",entry.id);if(linkError)throw linkError;
 const ids=[...new Set((links||[]).map(row=>row.document_id))];if(!ids.length)return[];
 const {data:documents,error:documentError}=await ctx.supabase.from("accounting_documents").select("id,file_name,mime_type,file_size,created_at,document_type,document_date,counterparty,document_reference,journal_code,notes").eq("company_id",ctx.companyId).in("id",ids).order("created_at",{ascending:false});if(documentError)throw documentError;
 return(documents||[]).map(mapDocument);
}
export async function downloadCloudAccountingDocument(documentId){
 const ctx=await context();if(!ctx)throw new Error("Aucune entreprise active pour télécharger ce justificatif.");
 const {data:row,error:rowError}=await ctx.supabase.from("accounting_documents").select("storage_path,file_name").eq("company_id",ctx.companyId).eq("id",documentId).single();if(rowError)throw rowError;
 const {data,error}=await ctx.supabase.storage.from(BUCKET).download(row.storage_path);if(error)throw error;return{blob:data,fileName:row.file_name};
}
export async function deleteCloudAccountingDocument(documentId){
 const ctx=await context();if(!ctx||!ctx.canWrite)throw new Error("Droits administrateur ou comptable requis pour supprimer une pièce.");
 const {data:row,error:readError}=await ctx.supabase.from("accounting_documents").select("storage_path").eq("company_id",ctx.companyId).eq("id",documentId).single();if(readError)throw readError;
 const {error:removeError}=await ctx.supabase.storage.from(BUCKET).remove([row.storage_path]);if(removeError)throw removeError;
 const {error:deleteError}=await ctx.supabase.from("accounting_documents").delete().eq("company_id",ctx.companyId).eq("id",documentId);if(deleteError)throw deleteError;return true;
}

export async function listCloudAccountingDocuments(){
 const ctx=await context();if(!ctx)return null;
 const {data,error}=await ctx.supabase.from("accounting_documents").select("id,file_name,mime_type,file_size,created_at,document_type,document_date,counterparty,document_reference,journal_code,notes").eq("company_id",ctx.companyId).order("created_at",{ascending:false}).limit(1000);
 if(error)throw error;return(data||[]).map(mapDocument);
}
