// MIZANE — questions d'application trilingues de l'Académie.
// Une question contextualisée supplémentaire par parcours ; aucune écriture métier n'est exécutée.
export const ACADEMY_EXTRA_QUESTIONS = {
  "start": {
    "fr": "Un utilisateur s’apprête à saisir une facture, mais constate que la mauvaise entreprise est active. Quelle est la première action ?",
    "ar": "يستعد مستخدم لإدخال فاتورة، لكنه يلاحظ أن المؤسسة النشطة غير صحيحة. ما الإجراء الأول؟",
    "en": "A user is about to enter an invoice but notices the wrong company is active. What should they do first?",
    "frOptions": [
      "Changer d’entreprise active puis vérifier le contexte avant la saisie",
      "Saisir la facture et corriger plus tard",
      "Utiliser le compte d’un collègue"
    ],
    "arOptions": [
      "تغيير المؤسسة النشطة ثم التحقق من السياق قبل الإدخال",
      "إدخال الفاتورة وتصحيح الأمر لاحقاً",
      "استخدام حساب زميل"
    ],
    "enOptions": [
      "Switch to the correct active company and verify the context before entry",
      "Enter the invoice and correct it later",
      "Use a colleague’s account"
    ],
    "correct": 0,
    "frWhy": "La société active détermine l’espace de travail et le cloisonnement des opérations. Il faut corriger le contexte avant toute saisie.",
    "arWhy": "تحدد المؤسسة النشطة مساحة العمل وعزل العمليات. يجب تصحيح السياق قبل أي إدخال.",
    "enWhy": "The active company determines the workspace and transaction isolation. The context must be corrected before any entry."
  },
  "company": {
    "fr": "Un salarié quitte l’entreprise et son compte dispose encore d’un accès. Quelle mesure est prioritaire ?",
    "ar": "غادر موظف المؤسسة وما زال حسابه يملك صلاحية الدخول. ما الإجراء ذو الأولوية؟",
    "en": "An employee leaves the company while their account still has access. What is the priority action?",
    "frOptions": [
      "Révoquer son accès et contrôler les autres sessions ou appartenances",
      "Laisser le compte actif au cas où",
      "Partager son mot de passe avec son remplaçant"
    ],
    "arOptions": [
      "إلغاء صلاحية دخوله ومراجعة الجلسات أو العضويات الأخرى",
      "ترك الحساب نشطاً تحسباً للحاجة إليه",
      "مشاركة كلمة مروره مع من سيخلفه"
    ],
    "enOptions": [
      "Revoke access and review other sessions or memberships",
      "Leave the account active just in case",
      "Share the password with the replacement"
    ],
    "correct": 0,
    "frWhy": "Le départ doit déclencher une revue des accès selon le principe du moindre privilège, sans partage d’identifiants.",
    "arWhy": "ينبغي أن يؤدي المغادرة إلى مراجعة الصلاحيات وفق مبدأ الحد الأدنى، دون مشاركة بيانات الدخول.",
    "enWhy": "Departure should trigger an access review under least privilege; credentials must never be shared."
  },
  "accounting": {
    "fr": "Une écriture ne s’équilibre pas : le total débit diffère du total crédit. Que faut-il faire ?",
    "ar": "قيد محاسبي غير متوازن: مجموع المدين يختلف عن مجموع الدائن. ماذا ينبغي فعله؟",
    "en": "A journal entry is unbalanced: total debits differ from total credits. What should be done?",
    "frOptions": [
      "Vérifier les comptes, montants et sens avant validation",
      "Ajouter un montant arbitraire dans un compte quelconque",
      "Valider puis masquer l’écart"
    ],
    "arOptions": [
      "مراجعة الحسابات والمبالغ والجهة قبل الاعتماد",
      "إضافة مبلغ اعتباطي إلى أي حساب",
      "اعتماد القيد ثم إخفاء الفرق"
    ],
    "enOptions": [
      "Review accounts, amounts and debit/credit sides before approval",
      "Add an arbitrary amount to any account",
      "Approve and hide the difference"
    ],
    "correct": 0,
    "frWhy": "L’égalité débit-crédit est un contrôle fondamental. Toute différence doit être expliquée et corrigée à partir de la pièce justificative.",
    "arWhy": "تساوي المدين والدائن ضابط أساسي. يجب تفسير أي فرق وتصحيحه بالرجوع إلى المستند المؤيد.",
    "enWhy": "Debit-credit equality is a fundamental control. Any difference must be explained and corrected against supporting evidence."
  },
  "commercial": {
    "fr": "Un client règle seulement une partie d’une facture. Comment suivre correctement la situation ?",
    "ar": "سدد عميل جزءاً فقط من فاتورة. كيف تتم متابعة الوضعية بشكل صحيح؟",
    "en": "A customer pays only part of an invoice. How should the situation be tracked?",
    "frOptions": [
      "Enregistrer le règlement partiel et conserver le solde restant dû",
      "Marquer la facture comme entièrement payée",
      "Créer une seconde facture pour le montant restant sans vérifier"
    ],
    "arOptions": [
      "تسجيل التسوية الجزئية والإبقاء على الرصيد المتبقي مستحقاً",
      "اعتبار الفاتورة مسددة بالكامل",
      "إنشاء فاتورة ثانية بالمبلغ المتبقي دون تحقق"
    ],
    "enOptions": [
      "Record the partial payment and retain the outstanding balance",
      "Mark the invoice as fully paid",
      "Create a second invoice for the remainder without checking"
    ],
    "correct": 0,
    "frWhy": "La facture, les règlements reçus et le reste à recouvrer sont des éléments distincts qui doivent rester traçables.",
    "arWhy": "الفاتورة والمبالغ المحصلة والمتبقي للتحصيل عناصر مستقلة يجب الحفاظ على إمكانية تتبعها.",
    "enWhy": "The invoice, receipts and remaining amount due are distinct items and must remain traceable."
  },
  "stock": {
    "fr": "Le comptage physique révèle moins d’articles que le stock théorique. Quelle démarche est correcte ?",
    "ar": "أظهر الجرد الفعلي كمية أقل من المخزون النظري. ما الإجراء الصحيح؟",
    "en": "A physical count finds fewer items than the theoretical stock. What is the correct approach?",
    "frOptions": [
      "Recompter, examiner les mouvements et documenter l’écart avant ajustement",
      "Réduire immédiatement le stock sans justificatif",
      "Ignorer l’écart"
    ],
    "arOptions": [
      "إعادة العد وفحص الحركات وتوثيق الفرق قبل التسوية",
      "خفض المخزون فوراً دون مستند",
      "تجاهل الفرق"
    ],
    "enOptions": [
      "Recount, review movements and document the discrepancy before adjustment",
      "Reduce stock immediately without evidence",
      "Ignore the discrepancy"
    ],
    "correct": 0,
    "frWhy": "Un écart peut provenir d’une erreur de saisie, d’un mouvement non enregistré ou d’une perte. Il faut en rechercher la cause et faire approuver la correction.",
    "arWhy": "قد ينتج الفرق عن خطأ إدخال أو حركة غير مسجلة أو فقد. يجب تحديد السبب واعتماد التصحيح.",
    "enWhy": "A discrepancy may result from an entry error, an unrecorded movement or a loss. Its cause must be investigated and the correction approved."
  },
  "treasury": {
    "fr": "Une prévision annonce un déficit de trésorerie le mois prochain. Quelle analyse mener en premier ?",
    "ar": "يتوقع تقرير الخزينة عجزاً في الشهر المقبل. ما التحليل الأول الذي ينبغي إجراؤه؟",
    "en": "A forecast shows a cash shortfall next month. What should be analysed first?",
    "frOptions": [
      "Vérifier les échéances, encaissements attendus et hypothèses de prévision",
      "Assimiler automatiquement le déficit prévisionnel à un solde bancaire actuel",
      "Supprimer les paiements prévus du tableau"
    ],
    "arOptions": [
      "التحقق من الاستحقاقات والتحصيلات المنتظرة وافتراضات التوقع",
      "اعتبار العجز المتوقع رصيداً بنكياً حالياً تلقائياً",
      "حذف المدفوعات المتوقعة من الجدول"
    ],
    "enOptions": [
      "Check due dates, expected receipts and forecast assumptions",
      "Treat the forecast deficit automatically as the current bank balance",
      "Remove planned payments from the schedule"
    ],
    "correct": 0,
    "frWhy": "Une prévision dépend d’hypothèses et de dates. Il faut contrôler les flux attendus et distinguer projection et solde constaté.",
    "arWhy": "يعتمد التوقع على افتراضات وتواريخ. يجب مراجعة التدفقات المنتظرة والتمييز بين التوقع والرصيد الفعلي.",
    "enWhy": "A forecast depends on assumptions and dates. Expected flows must be checked and projections distinguished from observed balances."
  },
  "analytics": {
    "fr": "Une charge de projet n’a pas de dimension analytique fiable. Que faire ?",
    "ar": "مصروف مشروع لا يتوفر على تصنيف تحليلي موثوق. ماذا ينبغي فعله؟",
    "en": "A project expense has no reliable analytical dimension. What should be done?",
    "frOptions": [
      "La laisser non affectée et rechercher une clé documentée avant ventilation",
      "La répartir également entre tous les projets",
      "L’exclure de l’analyse sans le signaler"
    ],
    "arOptions": [
      "إبقاؤها غير مخصصة والبحث عن أساس موثق قبل التوزيع",
      "توزيعها بالتساوي على جميع المشاريع",
      "استبعادها من التحليل دون الإشارة إلى ذلك"
    ],
    "enOptions": [
      "Keep it unallocated and find a documented basis before allocation",
      "Split it equally across all projects",
      "Exclude it from analysis without disclosure"
    ],
    "correct": 0,
    "frWhy": "Une ventilation arbitraire crée une information trompeuse. L’absence d’affectation doit rester visible jusqu’à justification.",
    "arWhy": "يؤدي التوزيع الاعتباطي إلى معلومات مضللة. يجب إظهار عدم التخصيص إلى حين وجود مبرر.",
    "enWhy": "Arbitrary allocation creates misleading information. The unallocated status should remain visible until justified."
  },
  "management": {
    "fr": "Un indicateur se dégrade fortement par rapport au mois précédent. Quelle est la meilleure réaction ?",
    "ar": "تراجع مؤشر بشكل كبير مقارنة بالشهر السابق. ما التصرف الأنسب؟",
    "en": "An indicator deteriorates sharply compared with the previous month. What is the best response?",
    "frOptions": [
      "Vérifier période, périmètre, source et facteurs explicatifs avant décision",
      "Conclure immédiatement à une faute de gestion",
      "Modifier les données pour retrouver le niveau précédent"
    ],
    "arOptions": [
      "التحقق من الفترة والنطاق والمصدر والعوامل المفسرة قبل اتخاذ القرار",
      "استنتاج وجود سوء تدبير فوراً",
      "تغيير البيانات لاستعادة المستوى السابق"
    ],
    "enOptions": [
      "Check period, scope, source and explanatory factors before deciding",
      "Immediately conclude that management failed",
      "Change the data to restore the previous level"
    ],
    "correct": 0,
    "frWhy": "Un indicateur est un signal à expliquer. La comparabilité des périodes et la qualité des données doivent être vérifiées avant toute conclusion.",
    "arWhy": "المؤشر إشارة تحتاج إلى تفسير. يجب التحقق من قابلية مقارنة الفترات وجودة البيانات قبل الاستنتاج.",
    "enWhy": "An indicator is a signal to investigate. Period comparability and data quality must be checked before drawing conclusions."
  },
  "ai": {
    "fr": "L’assistant IA fournit un chiffre sans indiquer son origine. Quelle conduite adopter ?",
    "ar": "قدم المساعد الذكي رقماً دون بيان مصدره. ما التصرف السليم؟",
    "en": "The AI assistant provides a figure without identifying its source. What should the user do?",
    "frOptions": [
      "Vérifier le chiffre dans les données ou états de référence et demander sa justification",
      "Le considérer comme exact parce qu’il vient de l’IA",
      "Le publier immédiatement"
    ],
    "arOptions": [
      "التحقق من الرقم في البيانات أو التقارير المرجعية وطلب تبريره",
      "اعتباره صحيحاً لمجرد صدوره عن الذكاء الاصطناعي",
      "نشره فوراً"
    ],
    "enOptions": [
      "Verify it against source data or reports and ask for its basis",
      "Assume it is correct because it came from AI",
      "Publish it immediately"
    ],
    "correct": 0,
    "frWhy": "Une réponse générée n’est pas une preuve. Les chiffres doivent être rapprochés de sources vérifiables et les limites signalées.",
    "arWhy": "الإجابة المولدة ليست دليلاً. يجب مطابقة الأرقام مع مصادر قابلة للتحقق وبيان الحدود.",
    "enWhy": "A generated answer is not evidence. Figures must be reconciled with verifiable sources and limitations disclosed."
  },
  "documents": {
    "fr": "Un justificatif joint est illisible et ne permet pas de vérifier l’opération. Que faire ?",
    "ar": "المستند المؤيد المرفق غير مقروء ولا يسمح بالتحقق من العملية. ماذا ينبغي فعله؟",
    "en": "An attached supporting document is unreadable and does not allow the transaction to be checked. What should be done?",
    "frOptions": [
      "Obtenir une copie lisible et vérifier sa correspondance avec l’opération",
      "Valider l’opération sans preuve exploitable",
      "Remplacer le document par une note non vérifiée"
    ],
    "arOptions": [
      "الحصول على نسخة مقروءة والتحقق من مطابقتها للعملية",
      "اعتماد العملية دون دليل قابل للاستعمال",
      "استبدال المستند بملاحظة غير متحقق منها"
    ],
    "enOptions": [
      "Obtain a readable copy and verify that it matches the transaction",
      "Approve the transaction without usable evidence",
      "Replace the document with an unchecked note"
    ],
    "correct": 0,
    "frWhy": "La traçabilité suppose une pièce exploitable, identifiable et liée à la bonne opération.",
    "arWhy": "تتطلب إمكانية التتبع مستنداً صالحاً للاستعمال ومحدداً ومرتبطاً بالعملية الصحيحة.",
    "enWhy": "Traceability requires usable, identifiable evidence linked to the correct transaction."
  },
  "payroll": {
    "fr": "Avant de soumettre une paie à validation, quel contrôle est essentiel ?",
    "ar": "قبل إحالة كشف الأجور للاعتماد، ما المراجعة الأساسية؟",
    "en": "Before submitting payroll for approval, which check is essential?",
    "frOptions": [
      "Contrôler salariés, période, éléments variables, absences et justificatifs",
      "Valider uniquement à partir du total général",
      "Appliquer un taux légal non vérifié"
    ],
    "arOptions": [
      "مراجعة الأجراء والفترة والعناصر المتغيرة والغيابات والمستندات",
      "الاعتماد اعتماداً على المجموع العام فقط",
      "تطبيق نسبة قانونية غير متحقق منها"
    ],
    "enOptions": [
      "Check employees, period, variable items, absences and supporting documents",
      "Approve based only on the grand total",
      "Apply an unverified legal rate"
    ],
    "correct": 0,
    "frWhy": "La validation exige des contrôles individuels et documentés. Les paramètres légaux doivent provenir de sources officielles à jour.",
    "arWhy": "يتطلب الاعتماد مراجعات فردية موثقة. ويجب أن تستند الإعدادات القانونية إلى مصادر رسمية محينة.",
    "enWhy": "Approval requires documented individual checks. Legal parameters must come from current official sources."
  },
  "financial-intelligence": {
    "fr": "Un rapport affiche les flux nets de trésorerie d’une période. Peut-on les présenter comme le solde bancaire de clôture ?",
    "ar": "يعرض تقرير صافي تدفقات الخزينة خلال فترة. هل يمكن تقديمه باعتباره الرصيد البنكي الختامي؟",
    "en": "A report shows net cash flows for a period. Can these be presented as the closing bank balance?",
    "frOptions": [
      "Non, il faut connaître le solde d’ouverture et rapprocher les mouvements",
      "Oui, les flux nets sont toujours le solde final",
      "Oui, si la période couvre un mois"
    ],
    "arOptions": [
      "لا، يجب معرفة رصيد الافتتاح ومطابقة الحركات",
      "نعم، صافي التدفقات هو دائماً الرصيد النهائي",
      "نعم، إذا كانت الفترة شهراً"
    ],
    "enOptions": [
      "No; the opening balance and reconciled movements are needed",
      "Yes; net flows are always the final balance",
      "Yes, if the period covers one month"
    ],
    "correct": 0,
    "frWhy": "Un flux mesure une variation sur une période. Un solde à une date exige un point de départ et la prise en compte des mouvements pertinents.",
    "arWhy": "يقيس التدفق تغيراً خلال فترة. أما الرصيد في تاريخ معين فيتطلب نقطة انطلاق واحتساب الحركات ذات الصلة.",
    "enWhy": "A flow measures a change over a period. A balance at a date requires an opening point and the relevant movements."
  }
};
