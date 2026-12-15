import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
import {SUPABASE_URL,SUPABASE_ANON_KEY} from "./supabase-config.js";
const client=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const form=document.getElementById("verify-form"),input=document.getElementById("certificate-code"),result=document.getElementById("verify-result");
const names={"academy-global":"Académie MIZANE — 12 parcours et 36 leçons",start:"Initiation à MIZANE",company:"Configuration de l’entreprise",accounting:"Comptabilité générale",commercial:"Gestion commerciale",stock:"Gestion des stocks",treasury:"Trésorerie",analytics:"Analyses et statistiques",management:"Pilotage de l’entreprise",ai:"Intelligence artificielle",documents:"Gestion documentaire",payroll:"Gestion de la paie","financial-intelligence":"Intelligence financière"};
const show=(state,html)=>{result.hidden=false;result.dataset.state=state;result.innerHTML=html;};
form.addEventListener("submit",async event=>{
 event.preventDefault();const code=input.value.trim().toUpperCase();input.value=code;
 if(!/^MIZ-[0-9A-F]{32}$/.test(code)){show("invalid","Identifiant invalide. Vérifiez le code et réessayez.");return;}
 const button=form.querySelector("button");button.disabled=true;button.textContent="Vérification…";
 try{
  const {data,error}=await client.functions.invoke("academy-certificate",{body:{action:"verify",code}});
  if(error)throw error;
  if(!data?.valid){show("invalid","<strong>Attestation non reconnue.</strong><p>Ce code n’existe pas dans le registre ou l’attestation a été révoquée.</p>");return;}
  const date=new Date(data.issued_at).toLocaleDateString("fr-FR");
  show("valid","<strong>Attestation enregistrée et valide.</strong><dl><dt>Attestation</dt><dd>"+(names[data.course_id]||"Académie MIZANE")+"</dd><dt>Résultat enregistré</dt><dd>"+Number(data.score)+"/"+Number(data.total)+"</dd><dt>Date d’émission</dt><dd>"+date+"</dd></dl><p class=\"muted\">Le registre confirme l’émission et le statut de l’attestation. Il ne publie pas l’identité du titulaire.</p>");
 }catch{show("invalid","Vérification indisponible pour le moment. Réessayez ultérieurement.");}
 finally{button.disabled=false;button.textContent="Vérifier";}
});
const code=new URLSearchParams(location.search).get("code");if(code){input.value=code;form.requestSubmit();}
