// Exercices d'application après chaque leçon — trilingues.
export const ACADEMY_LESSON_PRACTICE = {
  "start": [
    [
      "Avant de saisir une opération, relevez les quatre paramètres de contexte à contrôler.",
      "قبل إدخال أي عملية، حدد عناصر السياق الأربعة التي يجب التحقق منها.",
      "Before entering a transaction, identify the four context settings that must be checked.",
      "Vérifier la société active, le pays, la devise et l'exercice avant toute saisie.",
      "التحقق من المؤسسة النشطة والبلد والعملة والسنة المالية قبل الإدخال.",
      "Check the active company, country, currency and fiscal year before entry."
    ],
    [
      "À partir du tableau de bord, décrivez le chemin vers une rubrique de saisie puis le retour à l'écran précédent.",
      "انطلاقاً من لوحة التحكم، صف مسار الوصول إلى قسم الإدخال ثم العودة إلى الشاشة السابقة.",
      "From the dashboard, describe how to reach an entry module and return to the previous screen.",
      "Identifier la rubrique adaptée, vérifier son titre, puis utiliser la commande de retour sans abandonner une saisie non enregistrée.",
      "حدد القسم المناسب وتحقق من عنوانه ثم استخدم أمر الرجوع دون ترك إدخال غير محفوظ.",
      "Choose the relevant module, verify its title, and use the back control without abandoning unsaved work."
    ],
    [
      "Établissez une séquence de travail fiable pour traiter une facture.",
      "ضع تسلسلاً عملياً وموثوقاً لمعالجة فاتورة تجارية.",
      "Set out a reliable sequence for processing an invoice.",
      "Préparer et vérifier la pièce, saisir les données, contrôler, valider puis consulter le résultat.",
      "إعداد المستند والتحقق منه، ثم إدخال البيانات ومراجعتها واعتمادها وفحص النتيجة.",
      "Prepare and verify the document, enter data, review, approve, then inspect the result."
    ]
  ],
  "company": [
    [
      "Un utilisateur appartient à deux sociétés. Expliquez pourquoi vous devez contrôler la société active avant de consulter les données.",
      "ينتمي مستخدم إلى مؤسستين. اشرح لماذا يجب التحقق من المؤسسة النشطة قبل الاطلاع على البيانات.",
      "A user belongs to two companies. Explain why the active company must be checked before viewing records.",
      "Les données et autorisations sont cloisonnées par société ; le nom de l'espace actif doit être confirmé avant toute action.",
      "البيانات والصلاحيات مستقلة لكل مؤسسة؛ يجب تأكيد اسم المساحة النشطة قبل أي إجراء.",
      "Data and permissions are isolated by company; confirm the active workspace before acting."
    ],
    [
      "Un collaborateur change de fonction. Citez les vérifications à effectuer sur son rôle.",
      "تغيرت وظيفة أحد العاملين. اذكر المراجعات اللازمة لصلاحيته.",
      "An employee changes role. List the checks required for their permissions.",
      "Comparer les nouvelles missions aux droits existants, retirer les droits inutiles et faire valider le changement selon la procédure.",
      "قارن المهام الجديدة بالصلاحيات الحالية، واسحب غير اللازم واعتمد التغيير وفق الإجراء.",
      "Compare new duties with existing permissions, remove unnecessary access and approve the change through the proper process."
    ],
    [
      "Une invitation est envoyée à la mauvaise adresse. Quelle conduite adopter ?",
      "أُرسلت دعوة إلى عنوان خاطئ. ما التصرف المناسب؟",
      "An invitation was sent to the wrong address. What should be done?",
      "Révoquer l'invitation erronée, vérifier son statut, puis créer une nouvelle invitation vers l'adresse confirmée.",
      "إلغاء الدعوة الخاطئة والتحقق من حالتها ثم إنشاء دعوة جديدة للعنوان المؤكد.",
      "Revoke the incorrect invitation, verify its status, then issue a new invitation to the confirmed address."
    ]
  ],
  "accounting": [
    [
      "Une pièce ne comporte pas de date lisible. Peut-on la comptabiliser immédiatement ? Justifiez.",
      "مستند لا يظهر تاريخه بوضوح. هل يمكن تسجيله محاسبياً فوراً؟ علل.",
      "A source document has no readable date. Can it be posted immediately? Explain.",
      "Non : obtenir une pièce exploitable ou une confirmation fiable, puis contrôler date, tiers, montant et nature avant saisie.",
      "لا؛ يجب الحصول على مستند واضح أو تأكيد موثوق ثم التحقق من التاريخ والطرف والمبلغ والطبيعة قبل التسجيل.",
      "No. Obtain usable evidence or reliable confirmation, then verify date, counterparty, amount and nature before posting."
    ],
    [
      "Une écriture présente un total débit différent du total crédit. Décrivez le contrôle prioritaire.",
      "قيد محاسبي لا يتساوى فيه مجموع المدين والدائن. صف المراجعة الأولى.",
      "An entry has unequal debit and credit totals. Describe the first check.",
      "Reprendre les lignes, montants, sens débit/crédit et comptes, puis corriger à partir de la pièce justificative.",
      "راجع السطور والمبالغ واتجاه المدين والدائن والحسابات ثم صحح بالرجوع إلى المستند.",
      "Review lines, amounts, debit/credit direction and accounts, then correct against the source document."
    ],
    [
      "Une facture est enregistrée deux fois. Quels indices rechercher ?",
      "سُجلت فاتورة مرتين. ما المؤشرات التي ينبغي البحث عنها؟",
      "An invoice was entered twice. What clues should be checked?",
      "Comparer fournisseur, référence, date, montant et pièce ; suivre la procédure de correction sans effacer la piste d'audit.",
      "قارن المورد والمرجع والتاريخ والمبلغ والمستند واتبع إجراء التصحيح مع الحفاظ على أثر المراجعة.",
      "Compare supplier, reference, date, amount and document; follow the correction process while preserving the audit trail."
    ]
  ],
  "commercial": [
    [
      "Un client paie une partie de sa facture. Quelles informations permettent de calculer le reste dû ?",
      "دفع العميل جزءاً من فاتورته. ما البيانات اللازمة لحساب المتبقي؟",
      "A customer pays part of an invoice. Which details are needed to calculate the balance due?",
      "Rapprocher le montant facturé, les règlements affectés et les avoirs validés ; le solde est la différence restante.",
      "طابق قيمة الفاتورة مع الدفعات المخصصة والإشعارات الدائنة المعتمدة؛ والرصيد هو المتبقي.",
      "Reconcile the invoiced amount, allocated payments and approved credit notes; the balance is the remainder."
    ],
    [
      "Une facture est échue sans règlement. Quelles étapes précèdent une relance ?",
      "حل موعد فاتورة دون سداد. ما الخطوات السابقة للتذكير؟",
      "An invoice is overdue and unpaid. What should happen before a reminder?",
      "Vérifier l'échéance, l'absence de paiement ou d'avoir, les coordonnées et l'historique des échanges.",
      "تحقق من تاريخ الاستحقاق وعدم وجود دفع أو إشعار دائن وصحة بيانات الاتصال وسجل المراسلات.",
      "Verify the due date, absence of payment or credit note, contact details and communication history."
    ],
    [
      "Un avoir est émis. Pourquoi faut-il le relier à la facture d'origine ?",
      "صدر إشعار دائن. لماذا ينبغي ربطه بالفاتورة الأصلية؟",
      "A credit note is issued. Why should it be linked to the original invoice?",
      "Pour justifier la réduction, éviter les doubles imputations et présenter correctement le solde client.",
      "لتبرير التخفيض وتجنب التكرار وعرض رصيد العميل بصورة صحيحة.",
      "To justify the reduction, prevent duplicate allocation and report the customer balance accurately."
    ]
  ],
  "stock": [
    [
      "Le comptage physique est inférieur au stock théorique. Que faire avant l'ajustement ?",
      "الجرد الفعلي أقل من المخزون النظري. ماذا تفعل قبل التسوية؟",
      "Physical count is below book stock. What should happen before adjustment?",
      "Recompter, vérifier références et unités, puis tracer réceptions, sorties, transferts et erreurs de saisie.",
      "أعد العد وتحقق من الأصناف ووحدات القياس ثم تتبع الاستلام والصرف والتحويل وأخطاء الإدخال.",
      "Recount, verify item codes and units, then trace receipts, issues, transfers and entry errors."
    ],
    [
      "Deux articles ont des références proches. Quel contrôle réduit le risque d'erreur ?",
      "لصنفين مرجعان متشابهان. ما المراجعة التي تقلل الخطأ؟",
      "Two items have similar codes. Which check reduces error risk?",
      "Contrôler le code complet, la désignation, l'unité et, si disponible, le code-barres avant mouvement.",
      "تحقق من الرمز الكامل والوصف ووحدة القياس والباركود إن وجد قبل الحركة.",
      "Check the full code, description, unit and barcode if available before posting a movement."
    ],
    [
      "Un transfert entre dépôts est saisi dans un seul dépôt. Quel risque apparaît ?",
      "سُجل التحويل بين مستودعين في مستودع واحد فقط. ما الخطر؟",
      "A warehouse transfer is recorded in only one warehouse. What is the risk?",
      "Les quantités par dépôt deviennent fausses ; enregistrer les sorties et entrées liées au même transfert et les contrôler.",
      "تصبح كميات المستودعات غير صحيحة؛ يجب تسجيل الصرف والاستلام المرتبطين بالتحويل ومراجعتهما.",
      "Warehouse quantities become inaccurate; record and verify the linked issue and receipt for the transfer."
    ]
  ],
  "treasury": [
    [
      "Une sortie de trésorerie est prévue demain. Quelles données vérifier ?",
      "هناك دفعة نقدية مقررة غداً. ما البيانات التي يجب التحقق منها؟",
      "A cash outflow is scheduled for tomorrow. What should be checked?",
      "Montant, échéance, bénéficiaire, moyen de paiement, disponibilité prévisionnelle et pièce d'autorisation.",
      "المبلغ والأجل والمستفيد ووسيلة الدفع والسيولة المتوقعة ومستند الإذن.",
      "Amount, due date, beneficiary, payment method, forecast availability and authorization evidence."
    ],
    [
      "Le flux net d'une période est positif. Peut-on conclure que le solde bancaire est positif ?",
      "صافي التدفق خلال فترة موجب. هل يعني ذلك أن رصيد البنك موجب؟",
      "A period's net cash flow is positive. Does that prove the bank balance is positive?",
      "Non : il faut connaître le solde d'ouverture et rapprocher les mouvements du relevé bancaire.",
      "لا؛ يجب معرفة رصيد الافتتاح ومطابقة الحركات مع كشف البنك.",
      "No. The opening balance is required, and movements must be reconciled with the bank statement."
    ],
    [
      "Un encaissement attendu est incertain. Comment le traiter dans une prévision ?",
      "تحصيل متوقع غير مؤكد. كيف تتعامل معه في التوقعات؟",
      "An expected receipt is uncertain. How should it be treated in a forecast?",
      "Le distinguer des encaissements confirmés, documenter son degré de fiabilité et prévoir un scénario prudent.",
      "ميزه عن المقبوضات المؤكدة ووثق درجة موثوقيته وأعد سيناريو متحفظاً.",
      "Separate it from confirmed receipts, document its reliability and prepare a cautious scenario."
    ]
  ],
  "analytics": [
    [
      "Une dépense concerne exclusivement un projet. Comment la classer ?",
      "مصروف يخص مشروعاً واحداً حصراً. كيف تصنفه؟",
      "An expense relates exclusively to one project. How should it be classified?",
      "Comme charge directe du projet, avec une pièce et un axe analytique correctement renseignés.",
      "كتكلفة مباشرة للمشروع مع مستند ومحور تحليلي مضبوطين.",
      "As a direct project cost, supported by evidence and a correctly assigned analytical dimension."
    ],
    [
      "Une charge commune doit être répartie. Que faut-il justifier ?",
      "يجب توزيع تكلفة مشتركة. ما الذي ينبغي تبريره؟",
      "A shared cost must be allocated. What must be justified?",
      "La clé de répartition, sa cohérence avec l'activité, sa stabilité et sa validation ; sinon garder la charge non affectée.",
      "أساس التوزيع ومدى ارتباطه بالنشاط وثباته واعتماده؛ وإلا تبقى التكلفة غير موزعة.",
      "The allocation basis, its link to activity, consistency and approval; otherwise keep the cost unallocated."
    ],
    [
      "Un projet affiche une marge négative. Quels contrôles mener avant conclusion ?",
      "يظهر المشروع هامشاً سلبياً. ما المراجعات قبل الاستنتاج؟",
      "A project shows a negative margin. What should be checked first?",
      "Périmètre, période, revenus affectés, charges directes, allocations et éventuelles écritures manquantes ou erronées.",
      "النطاق والفترة والإيرادات المخصصة والتكاليف المباشرة والتوزيعات والقيود الناقصة أو الخاطئة.",
      "Scope, period, allocated revenue, direct costs, allocations and missing or incorrect entries."
    ]
  ],
  "management": [
    [
      "Un indicateur baisse fortement. Quelle est la première précaution ?",
      "انخفض مؤشر بشكل كبير. ما أول احتياط؟",
      "An indicator falls sharply. What is the first precaution?",
      "Vérifier définition, source, période et périmètre avant de comparer ou d'expliquer la variation.",
      "تحقق من التعريف والمصدر والفترة والنطاق قبل المقارنة أو تفسير التغير.",
      "Verify definition, source, period and scope before comparing or explaining the change."
    ],
    [
      "Deux périodes ont des durées différentes. Comment rendre la comparaison pertinente ?",
      "الفترتان مختلفتان في المدة. كيف تجعل المقارنة مناسبة؟",
      "Two periods have different durations. How can the comparison be made meaningful?",
      "Comparer des périodes homogènes ou expliciter une normalisation adaptée sans masquer les limites.",
      "قارن فترات متجانسة أو وضح طريقة تطبيع مناسبة دون إخفاء القيود.",
      "Compare like-for-like periods or explain a suitable normalization without hiding limitations."
    ],
    [
      "Une hausse du chiffre d'affaires s'accompagne d'une baisse de marge. Quels facteurs analyser ?",
      "ارتفع رقم المعاملات مع انخفاض الهامش. ما العوامل التي تحللها؟",
      "Revenue rises while margin falls. Which factors should be analyzed?",
      "Prix de vente, mix produit, volumes, coûts d'achat, remises et charges variables.",
      "أسعار البيع ومزيج المنتجات والكميات وتكاليف الشراء والخصومات والتكاليف المتغيرة.",
      "Selling prices, product mix, volumes, purchase costs, discounts and variable costs."
    ]
  ],
  "ai": [
    [
      "L'assistant fournit un chiffre sans référence. Quelle demande formuler ?",
      "قدم المساعد رقماً دون مرجع. ما الطلب المناسب؟",
      "The assistant gives a figure without a source. What should you ask?",
      "Demander période, comptes, périmètre, calcul et données sources, puis vérifier dans les états comptables.",
      "اطلب الفترة والحسابات والنطاق وطريقة الحساب ومصدر البيانات ثم تحقق من القوائم المحاسبية.",
      "Request period, accounts, scope, calculation and source data, then verify against accounting reports."
    ],
    [
      "Une réponse de l'IA contredit un état validé. Quelle source prévaut ?",
      "تعارض جواب الذكاء الاصطناعي مع تقرير معتمد. أيهما يقدم؟",
      "An AI answer conflicts with an approved report. Which source takes precedence?",
      "Le document comptable vérifié et la donnée source ; l'écart doit être investigué, pas arbitré par l'IA.",
      "المستند المحاسبي والبيانات الأصلية المتحقق منها؛ ويجب التحقيق في الاختلاف لا ترك الحكم للذكاء الاصطناعي.",
      "The verified accounting record and source data; investigate the discrepancy rather than letting AI decide."
    ],
    [
      "L'IA propose une écriture comptable. Peut-elle la valider seule ?",
      "اقترح الذكاء الاصطناعي قيداً محاسبياً. هل يمكنه اعتماده وحده؟",
      "AI suggests an accounting entry. Can it approve it on its own?",
      "Non : un utilisateur habilité doit contrôler la pièce, les comptes, les montants et valider selon les règles.",
      "لا؛ يجب على مستخدم مخول مراجعة المستند والحسابات والمبالغ والاعتماد وفق الضوابط.",
      "No. An authorized user must review the evidence, accounts and amounts and approve under the applicable controls."
    ]
  ],
  "documents": [
    [
      "Une facture est floue. Quels éléments doivent rester lisibles ?",
      "فاتورة غير واضحة. ما العناصر التي يجب أن تكون مقروءة؟",
      "An invoice is blurred. Which details must remain readable?",
      "Identité du fournisseur, date, référence, montants, taxes et description permettant de comprendre l'opération.",
      "هوية المورد والتاريخ والمرجع والمبالغ والضرائب والوصف الذي يوضح العملية.",
      "Supplier identity, date, reference, amounts, taxes and description sufficient to understand the transaction."
    ],
    [
      "Deux fichiers semblent être la même pièce. Comment éviter un doublon ?",
      "يبدو ملفان أنهما المستند نفسه. كيف تتجنب التكرار؟",
      "Two files appear to be the same document. How can duplication be avoided?",
      "Comparer référence, date, tiers, montant et contenu, puis conserver le lien documentaire retenu et tracer la décision.",
      "قارن المرجع والتاريخ والطرف والمبلغ والمحتوى ثم احتفظ بالوثيقة المعتمدة ووثق القرار.",
      "Compare reference, date, counterparty, amount and content, then retain the selected document link and record the decision."
    ],
    [
      "Un justificatif est remplacé par une nouvelle version. Que faut-il préserver ?",
      "استبدل مستند إثبات بنسخة جديدة. ما الذي يجب الحفاظ عليه؟",
      "A supporting document is replaced by a new version. What must be preserved?",
      "L'historique, la traçabilité de la version et le lien avec l'opération ; ne pas effacer les preuves nécessaires à l'audit.",
      "سجل النسخ وإمكانية التتبع والارتباط بالعملية؛ لا تحذف الأدلة اللازمة للمراجعة.",
      "Version history, traceability and transaction linkage; do not remove evidence needed for audit."
    ]
  ],
  "payroll": [
    [
      "Avant calcul, un salarié a quitté l'entreprise. Quel contrôle effectuer ?",
      "غادر موظف المؤسسة قبل احتساب الرواتب. ما المراجعة اللازمة؟",
      "An employee left before payroll calculation. What should be checked?",
      "Vérifier date de sortie, période travaillée, éléments dus et statut du salarié selon les règles applicables.",
      "تحقق من تاريخ المغادرة والفترة المعمولة والمستحقات وحالة الموظف وفق القواعد السارية.",
      "Check termination date, worked period, amounts due and employee status under applicable rules."
    ],
    [
      "Une absence est signalée sans justificatif. Comment procéder ?",
      "تم الإبلاغ عن غياب دون مستند إثبات. كيف تتصرف؟",
      "An absence is reported without supporting evidence. What should be done?",
      "Demander la pièce ou confirmation requise, laisser l'élément en attente et ne pas valider une donnée non vérifiée.",
      "اطلب المستند أو التأكيد المطلوب واترك العنصر قيد الانتظار ولا تعتمد بيانات غير متحقق منها.",
      "Request the required evidence or confirmation, keep the item pending and do not approve unverified data."
    ],
    [
      "Une prime variable change après validation. Quelle démarche suivre ?",
      "تغيرت منحة متغيرة بعد الاعتماد. ما الإجراء؟",
      "A variable bonus changes after approval. What process should be followed?",
      "Tracer la modification, identifier l'autorité d'approbation et recalculer/valider à nouveau selon le contrôle prévu.",
      "وثق التعديل وحدد جهة الاعتماد وأعد الحساب والمراجعة وفق الإجراء.",
      "Record the change, identify the approving authority and recalculate/reapprove through the required control."
    ]
  ],
  "financial-intelligence": [
    [
      "Un indicateur est signalé en alerte. Quelles données consulter avant décision ?",
      "ظهر تنبيه بشأن مؤشر. ما البيانات التي تراجعها قبل القرار؟",
      "An indicator is flagged. Which data should be reviewed before deciding?",
      "Période, seuil configuré, comptes sources, données sous-jacentes et évolution historique.",
      "الفترة والحد المضبوط والحسابات المصدر والبيانات الأساسية والتطور التاريخي.",
      "Period, configured threshold, source accounts, underlying data and historical trend."
    ],
    [
      "Un graphique montre une hausse des charges. Comment vérifier qu'elle est réelle ?",
      "يظهر الرسم ارتفاع المصروفات. كيف تتحقق من حقيقة الارتفاع؟",
      "A chart shows rising expenses. How can you verify the increase is real?",
      "Comparer les périodes et périmètres, examiner les écritures sources et vérifier les reclassements ou doublons.",
      "قارن الفترات والنطاقات وافحص القيود المصدرية وتحقق من إعادة التصنيف أو التكرار.",
      "Compare periods and scope, inspect source entries and check for reclassifications or duplicates."
    ],
    [
      "L'assistant recommande une décision à partir d'une donnée incomplète. Que faire ?",
      "أوصى المساعد بقرار اعتماداً على بيانات ناقصة. ماذا تفعل؟",
      "The assistant recommends a decision based on incomplete data. What should be done?",
      "Signaler la limite, compléter et vérifier les données, puis confronter la recommandation au contexte et au jugement humain.",
      "صرح بحدود البيانات واستكملها وتحقق منها ثم قارن التوصية بالسياق والحكم البشري.",
      "State the limitation, complete and verify the data, then assess the recommendation against context and human judgment."
    ]
  ]
};
