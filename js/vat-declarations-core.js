// MIZANE TVA — déclarations, validations humaines, paiements et échéances sourcées.
const text = value => String(value ?? "").trim();
const round = value => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
const validDate = value => {
  const raw = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const date = new Date(raw + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === raw;
};
const id = prefix => prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);

export function buildVatDeclarationDrafts({ report, countryCode, countryName, profileStatus, rulesVersion, engineVersion, startDate, endDate, periodicity = "monthly" } = {}) {
  if (!report?.ok || !validDate(startDate) || !validDate(endDate) || startDate > endDate) {
    return { ok: false, declarations: [], errors: ["Rapport TVA ou période invalide : impossible de préparer la déclaration."] };
  }
  if (!["active", "review_required"].includes(profileStatus)) {
    return { ok: false, declarations: [], errors: ["Le référentiel fiscal de ce pays n'est pas activé : préparation de déclaration bloquée."] };
  }
  const entries = Object.entries(report.byCurrency || {});
  if (!entries.length) return { ok: false, declarations: [], errors: ["Aucune opération TVA exploitable sur cette période."] };
  const declarations = entries.map(([currency, totals]) => ({
    id: id("vat-declaration"), type: "vat", countryCode: text(countryCode).toUpperCase(),
    countryName: text(countryName), startDate, endDate, periodicity,
    currency: text(currency).toUpperCase(),
    totals: {
      outputVat: round(totals.outputVat), deductibleInputVat: round(totals.deductibleInputVat),
      netVatPayable: round(totals.netVatPayable), salesBase: round(totals.salesBase),
      purchaseBase: round(totals.purchaseBase),
    },
    rulesVersion: text(rulesVersion), engineVersion: text(engineVersion),
    profileStatus, warnings: Array.isArray(report.warnings) ? report.warnings.map(item => text(item.message || item)) : [],
    status: profileStatus === "review_required" || (report.warnings || []).length ? "review_required" : "draft",
    payments: [], createdAt: new Date().toISOString(), validatedAt: null, filedAt: null,
    filingReference: "", validationNote: "", archived: true,
  }));
  return { ok: true, declarations, errors: [] };
}

export function validateVatDeclaration(declaration, { actorRole, actorId = "", acknowledgeWarnings = false, note = "" } = {}) {
  const errors = [];
  if (!declaration || !text(declaration.id)) errors.push("Déclaration introuvable.");
  if (!["admin", "accountant"].includes(actorRole)) errors.push("Seuls l'Administrateur et le Comptable peuvent valider une déclaration.");
  if (declaration && !["draft", "review_required"].includes(declaration.status)) errors.push("Cette déclaration ne peut plus être validée dans son état actuel.");
  if (declaration && (!declaration.totals || !/^[A-Z]{3}$/.test(text(declaration.currency)))) errors.push("Instantané fiscal incomplet.");
  if (declaration && (declaration.profileStatus === "review_required" || declaration.warnings?.length) && acknowledgeWarnings !== true) {
    errors.push("La revue juridique et les avertissements doivent être explicitement confirmés.");
  }
  if (errors.length) return { ok: false, errors, declaration };
  return {
    ok: true, errors: [],
    declaration: { ...declaration, status: "validated", validatedAt: new Date().toISOString(),
      validatedBy: text(actorId), validationNote: text(note), warningsAcknowledged: acknowledgeWarnings === true },
  };
}

export function markVatDeclarationFiled(declaration, { actorRole, filingDate, filingReference, receiptReference = "" } = {}) {
  const errors = [];
  if (!declaration || !text(declaration.id)) errors.push("Déclaration introuvable.");
  if (!["admin", "accountant"].includes(actorRole)) errors.push("Droit insuffisant pour enregistrer le dépôt.");
  if (declaration && declaration.status !== "validated") errors.push("Validez la déclaration avant d'enregistrer son dépôt manuel.");
  if (!validDate(filingDate)) errors.push("Date de dépôt invalide.");
  if (!text(filingReference)) errors.push("Référence de dépôt ou numéro d'accusé obligatoire.");
  if (errors.length) return { ok: false, errors, declaration };
  return { ok: true, errors: [], declaration: { ...declaration, status: "filed", filedAt: filingDate,
    filingReference: text(filingReference), receiptReference: text(receiptReference), archived: true } };
}

export function recordVatDeclarationPayment(declaration, input = {}) {
  const errors = [];
  const date = text(input.date), amount = Number(input.amount), reference = text(input.reference);
  if (!declaration || !text(declaration.id)) errors.push("Déclaration introuvable.");
  if (!["validated", "filed", "partially_paid"].includes(declaration?.status)) errors.push("La déclaration doit être validée avant l'enregistrement d'un paiement.");
  if (!validDate(date)) errors.push("Date de paiement invalide.");
  if (!Number.isFinite(amount) || amount <= 0) errors.push("Montant de paiement invalide.");
  if (!reference) errors.push("Référence du paiement obligatoire.");
  if (declaration && declaration.totals?.netVatPayable <= 0) errors.push("Cette déclaration ne présente pas de TVA nette positive à payer.");
  const payments = Array.isArray(declaration?.payments) ? declaration.payments : [];
  const alreadyPaid = round(payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0));
  const balance = round(Math.max(0, Number(declaration?.totals?.netVatPayable || 0) - alreadyPaid));
  if (Number.isFinite(amount) && amount > balance + 0.0001) errors.push("Le paiement dépasse le solde restant de la déclaration.");
  if (errors.length) return { ok: false, errors, declaration };
  const payment = { id: id("vat-declaration-payment"), date, amount: round(amount),
    currency: declaration.currency, reference, method: text(input.method) || "unspecified",
    recordedAt: new Date().toISOString() };
  const nextPayments = [...payments, payment];
  const totalPaid = round(nextPayments.reduce((sum, item) => sum + item.amount, 0));
  const status = totalPaid + 0.0001 >= Number(declaration.totals.netVatPayable) ? "paid" : "partially_paid";
  return { ok: true, errors: [], payment, declaration: { ...declaration, payments: nextPayments, status } };
}

export function createVatDeadline(input = {}) {
  const errors = [];
  const title = text(input.title), dueDate = text(input.dueDate), sourceLabel = text(input.sourceLabel), sourceUrl = text(input.sourceUrl);
  if (!title) errors.push("Intitulé de l'échéance obligatoire.");
  if (!validDate(dueDate)) errors.push("Date d'échéance invalide.");
  if (!/^[A-Z]{2}$/.test(text(input.countryCode).toUpperCase())) errors.push("Code pays invalide.");
  if (!sourceLabel || !/^https?:\/\/\S+$/i.test(sourceUrl)) errors.push("Une source juridique ou administrative vérifiable (intitulé et URL) est obligatoire.");
  if (errors.length) return { ok: false, errors };
  return { ok: true, errors: [], deadline: { id: id("vat-deadline"), title, dueDate,
    countryCode: text(input.countryCode).toUpperCase(), periodLabel: text(input.periodLabel),
    sourceLabel, sourceUrl, status: "open", createdAt: new Date().toISOString(), completedAt: null } };
}

export function completeVatDeadline(deadline, { actorRole } = {}) {
  if (!deadline?.id) return { ok: false, errors: ["Échéance introuvable."] };
  if (!["admin", "accountant"].includes(actorRole)) return { ok: false, errors: ["Droit insuffisant pour modifier le calendrier fiscal."] };
  if (deadline.status === "completed") return { ok: false, errors: ["Cette échéance est déjà clôturée."] };
  return { ok: true, errors: [], deadline: { ...deadline, status: "completed", completedAt: new Date().toISOString() } };
}
