// MIZANE — Académie locale trilingue, utilisable hors connexion.
import { matchesBoussoleQuery, normalizeBoussoleQuery } from "./boussole-search.js";
import { ACADEMY_EN } from "./academy-en.js";
import { ACADEMY_EXTRA_QUESTIONS } from "./academy-assessments.js";
import { ACADEMY_DEEP_CONTENT } from "./academy-deep-content.js";
import { ACADEMY_CASE_STUDIES } from "./academy-case-studies.js";
import { ACADEMY_LESSON_PRACTICE } from "./academy-lesson-practice.js";
const COURSES = [
  {
    id:"start", title:["Initiation à MIZANE","التعريف بميزان"], description:["Comprendre l'environnement, la navigation et les principes de travail.","فهم بيئة العمل والتنقل ومبادئ الاستخدام."],
    lessons:[
      ["Découvrir l'espace de travail","اكتشاف مساحة العمل","MIZANE regroupe les fonctions comptables, commerciales et de pilotage dans un espace organisé. Commencez par vérifier l'entreprise active, le pays, la devise et l'exercice avant toute saisie.","يجمع ميزان الوظائف المحاسبية والتجارية والقيادية في مساحة منظمة. تحقق من المؤسسة النشطة والبلد والعملة والسنة المالية قبل أي إدخال."],
      ["Naviguer dans les rubriques","التنقل بين الأقسام","La navigation ouvre les modules. Le tableau de bord donne une vue synthétique ; les rubriques spécialisées servent à saisir, contrôler et consulter les opérations.","يفتح شريط التنقل الوحدات المختلفة. تقدم لوحة التحكم ملخصاً عاماً، بينما تتيح الأقسام المتخصصة إدخال العمليات ومراجعتها والاستعلام عنها."],
      ["Adopter une méthode fiable","اتباع منهج عمل موثوق","Travaillez dans l'ordre : préparer les pièces, saisir, contrôler, valider puis consulter les états. Ne confondez jamais une démonstration fictive avec les données réelles.","اعمل بالترتيب: جهز المستندات، ثم أدخل البيانات وراجعها واعتمدها وبعد ذلك افحص القوائم. لا تخلط أبداً بين بيانات العرض الافتراضية والبيانات الحقيقية."]
    ],
    quiz:[
      ["Que faut-il vérifier avant une première saisie ?","ما الذي ينبغي التحقق منه قبل أول إدخال؟",[["L'entreprise, le pays, la devise et l'exercice","المؤسسة والبلد والعملة والسنة المالية"],["La couleur de l'écran","لون الشاشة"],["Le nombre d'onglets ouverts","عدد علامات التبويب المفتوحة"]],["Ces paramètres déterminent le contexte de travail et les règles proposées.","تحدد هذه الإعدادات سياق العمل والقواعد المقترحة."]],
      ["Quel ordre de travail est le plus sûr ?","ما الترتيب الأكثر أماناً للعمل؟",[["Valider puis chercher les pièces","الاعتماد ثم البحث عن المستندات"],["Préparer, saisir, contrôler, valider","التحضير ثم الإدخال والمراجعة والاعتماد"],["Exporter sans vérifier","التصدير دون مراجعة"]],["La préparation et le contrôle précèdent la validation.","يسبق التحضير والمراجعة عملية الاعتماد."]]
    ]
  },
  {
    id:"company", title:["Configuration de l'entreprise","إعداد المؤسسة"], description:["Paramétrer le contexte comptable et protéger l'espace professionnel.","ضبط السياق المحاسبي وحماية مساحة المؤسسة."],
    lessons:[
      ["Identité et juridiction","هوية المؤسسة والاختصاص","Renseignez la dénomination, le pays et les coordonnées de référence. Le pays oriente le référentiel proposé ; il ne remplace pas la vérification de la réglementation applicable.","أدخل اسم المؤسسة والبلد وبياناتها المرجعية. يوجه البلد الدليل المقترح، لكنه لا يغني عن التحقق من التشريعات المعمول بها."],
      ["Exercice et devise","السنة المالية والعملة","Contrôlez les dates de début et de fin de l'exercice, la devise de tenue et les paramètres de conversion. Une comparaison n'est pertinente que si ses périodes et monnaies sont cohérentes.","تحقق من تاريخي بداية ونهاية السنة المالية وعملة التسجيل وإعدادات التحويل. لا تكون المقارنة سليمة إلا عند توافق الفترات والعملات."],
      ["Accès et responsabilités","الصلاحيات والمسؤوليات","Attribuez les rôles selon les responsabilités réelles. Le principe du moindre privilège limite chaque utilisateur aux actions nécessaires ; un profil de lecture ne doit pas recevoir des droits de saisie.","امنح الأدوار وفق المسؤوليات الفعلية. يحد مبدأ الحد الأدنى من الصلاحيات كل مستخدم في الأعمال اللازمة، ولا ينبغي منح ملف القراءة صلاحيات الإدخال."]
    ],
    quiz:[
      ["Le pays configuré sert principalement à…","يستخدم البلد المحدد أساساً من أجل…",[["Orienter le référentiel et le contexte réglementaire","توجيه الدليل والسياق التنظيمي"],["Déterminer la couleur du tableau de bord","تحديد لون لوحة التحكم"],["Créer automatiquement des écritures","إنشاء قيود تلقائياً"]],["Le pays aide à proposer le cadre adapté, qui doit être vérifié.","يساعد البلد في اقتراح الإطار المناسب الذي يجب التحقق منه."]],
      ["Quel principe doit guider l'attribution des rôles ?","ما المبدأ الذي ينبغي أن يحكم منح الأدوار؟",[["Tous les droits pour tous","منح جميع الصلاحيات للجميع"],["Le moindre privilège","الحد الأدنى من الصلاحيات"],["Un seul compte partagé","حساب واحد مشترك"]],["Chaque profil reçoit uniquement les droits nécessaires à sa mission.","يحصل كل ملف على الصلاحيات اللازمة لمهمته فقط."]]
    ]
  },
  {
    id:"accounting", title:["Comptabilité générale","المحاسبة العامة"], description:["Maîtriser les pièces, journaux, écritures et contrôles fondamentaux.","إتقان المستندات واليوميات والقيود والضوابط الأساسية."],
    lessons:[
      ["Préparer une pièce","إعداد المستند المؤيد","Une écriture doit reposer sur une pièce identifiable : facture, reçu, relevé ou document interne autorisé. Relevez sa date, sa référence, son tiers et son montant avant la saisie.","ينبغي أن يستند القيد إلى مستند محدد: فاتورة أو إيصال أو كشف أو وثيقة داخلية معتمدة. سجل التاريخ والمرجع والطرف والمبلغ قبل الإدخال."],
      ["Construire une écriture","إنشاء القيد","Choisissez le journal et les comptes adaptés, puis renseignez les libellés et les montants. Le total des débits doit être égal au total des crédits ; contrôlez aussi la période et la pièce liée.","اختر اليومية والحسابات المناسبة، ثم أدخل البيانات والمبالغ. يجب أن يساوي مجموع المدين مجموع الدائن، مع مراجعة الفترة والمستند المرتبط."],
      ["Contrôler et consulter","المراجعة والاستعلام","Après validation, consultez le journal, le grand livre et la balance. Recherchez les comptes d'attente, les soldes inhabituels, les doublons et les pièces manquantes avant de produire les états.","بعد الاعتماد، راجع اليومية ودفتر الأستاذ وميزان المراجعة. ابحث عن الحسابات المؤقتة والأرصدة غير المعتادة والتكرار والمستندات الناقصة قبل إعداد القوائم."]
    ],
    quiz:[
      ["Quelle égalité doit respecter une écriture équilibrée ?","ما المساواة التي يجب أن يحترمها القيد المتوازن؟",[["Débit = crédit","المدين = الدائن"],["Actif = chiffre d'affaires","الأصول = رقم المعاملات"],["TVA = résultat","الضريبة = النتيجة"]],["L'égalité des débits et des crédits est le contrôle élémentaire d'équilibre.","تساوي المدين والدائن هو الضابط الأساسي لتوازن القيد."]],
      ["Quel document justifie normalement une opération ?","ما الوثيقة التي تبرر العملية عادة؟",[["Une pièce identifiable","مستند محدد"],["Une supposition","افتراض"],["Un commentaire oral non tracé","تعليق شفهي غير موثق"]],["La traçabilité exige une pièce conservée et identifiable.","تتطلب إمكانية التتبع مستنداً محفوظاً وقابلاً للتحديد."]]
    ]
  },
  {
    id:"commercial", title:["Gestion commerciale","التسيير التجاري"], description:["Suivre clients, fournisseurs, ventes, achats et pièces commerciales.","متابعة العملاء والموردين والمبيعات والمشتريات والمستندات التجارية."],
    lessons:[
      ["Identifier les tiers","تحديد الأطراف","Créez ou sélectionnez le bon client ou fournisseur. Vérifiez la dénomination, les coordonnées, les références fiscales utiles et les comptes collectifs associés.","أنشئ أو اختر العميل أو المورد الصحيح. تحقق من الاسم وبيانات الاتصال والمراجع الضريبية اللازمة والحسابات الجماعية المرتبطة."],
      ["Contrôler factures et achats","مراجعة الفواتير والمشتريات","Avant validation, vérifiez les lignes, quantités, prix unitaires, remises, taxes, devise, échéances et pièces jointes. Distinguez brouillon, document validé, avoir et règlement.","قبل الاعتماد، راجع البنود والكميات والأسعار الفردية والتخفيضات والضرائب والعملة والاستحقاقات والمرفقات. ميز بين المسودة والمستند المعتمد والإشعار الدائن والتسوية."],
      ["Relier commerce et comptabilité","ربط التجارة بالمحاسبة","Contrôlez les écritures générées, les comptes de tiers et les éventuels mouvements de stock. Une facture commerciale ne prouve pas à elle seule le paiement ni la livraison.","راجع القيود الناتجة وحسابات الأطراف وحركات المخزون المحتملة. لا تثبت الفاتورة التجارية وحدها الدفع أو التسليم."]
    ],
    quiz:[
      ["Avant de valider une facture, il faut notamment vérifier…","قبل اعتماد الفاتورة ينبغي خصوصاً مراجعة…",[["Les quantités et prix unitaires","الكميات والأسعار الفردية"],["Uniquement le titre","العنوان فقط"],["Seulement la couleur du document","لون المستند فقط"]],["Les lignes et leurs paramètres conditionnent les montants et taxes.","تحدد البنود وإعداداتها المبالغ والضرائب."]],
      ["Une facture émise prouve-t-elle automatiquement le paiement ?","هل تثبت الفاتورة الصادرة الدفع تلقائياً؟",[["Oui, toujours","نعم دائماً"],["Non, le règlement doit être suivi séparément","لا، يجب تتبع التسوية بشكل مستقل"],["Seulement si elle est imprimée","فقط إذا طبعت"]],["Facturation et encaissement sont deux événements distincts.","الفوترة والتحصيل حدثان منفصلان."]
      ]
    ]
  },
  {
    id:"stock", title:["Gestion des stocks","إدارة المخزون"], description:["Comprendre les articles, dépôts, mouvements, réservations et inventaires.","فهم الأصناف والمستودعات والحركات والحجوزات والجرد."],
    lessons:[
      ["Configurer les articles","إعداد الأصناف","Distinguez biens physiques et services. Vérifiez l'unité de base, les conversions, le dépôt et le mode de suivi : aucun, lot ou numéro de série.","ميز بين السلع المادية والخدمات. تحقق من وحدة الأساس والتحويلات والمستودع وطريقة التتبع: دون تتبع أو بالدفعة أو بالرقم التسلسلي."],
      ["Tracer les mouvements","تتبع الحركات","Les réceptions, sorties, transferts, ajustements et réservations doivent avoir une origine documentée. Vérifiez l'article, le dépôt, la quantité, l'unité et le lien avec la facture ou la commande.","يجب أن يكون للاستلامات والإخراجات والتحويلات والتعديلات والحجوزات مصدر موثق. تحقق من الصنف والمستودع والكمية والوحدة والارتباط بالفاتورة أو الطلب."],
      ["Inventorier et valoriser","الجرد والتقييم","Comparez le comptage physique au stock théorique, expliquez chaque écart et faites approuver les ajustements. Vérifiez la méthode de valorisation et les couches FIFO ou le coût moyen selon le paramétrage.","قارن الجرد الفعلي بالمخزون النظري، وفسر كل فرق واعتمد التسويات. تحقق من طريقة التقييم وطبقات الوارد أولاً صادر أولاً أو متوسط التكلفة وفق الإعداد."]
    ],
    quiz:[
      ["Un article suivi par numéro de série exige…","الصنف المتتبع بالرقم التسلسلي يتطلب…",[["Un identifiant individuel traçable","معرفاً فردياً قابلاً للتتبع"],["Une quantité globale uniquement","كمية إجمالية فقط"],["Aucun contrôle supplémentaire","دون أي مراقبة إضافية"]],["Chaque unité suivie doit conserver son identité et son historique.","يجب أن تحتفظ كل وحدة متتبعة بهويتها وسجلها."]],
      ["Que faire d'un écart d'inventaire ?","ماذا نفعل عند وجود فرق في الجرد؟",[["Le corriger sans justificatif","تصحيحه دون مستند"],["L'expliquer et le faire approuver","تفسيره واعتماده"],["L'ignorer systématiquement","تجاهله دائماً"]],["Un écart doit être documenté avant tout ajustement.","يجب توثيق الفرق قبل أي تسوية."]
      ]
    ]
  },
  {
    id:"treasury", title:["Trésorerie et rapprochements","الخزينة والتسويات"], description:["Suivre les flux financiers, échéances, banques et prévisions.","متابعة التدفقات المالية والاستحقاقات والبنوك والتوقعات."],
    lessons:[
      ["Suivre les encaissements et décaissements","متابعة المقبوضات والمدفوعات","Enregistrez chaque règlement avec sa date, son moyen, sa référence et son affectation. Distinguez paiement partiel, avance, remboursement et compensation.","سجل كل تسوية بتاريخها ووسيلتها ومرجعها وتخصيصها. ميز بين الدفع الجزئي والتسبيق والاسترداد والمقاصة."],
      ["Rapprocher les relevés","مطابقة الكشوف البنكية","Importez ou consultez le relevé, identifiez les mouvements correspondants et examinez les opérations en attente. Ne forcez pas un rapprochement lorsque les dates ou montants divergent.","استورد أو راجع الكشف البنكي، وحدد الحركات المطابقة وافحص العمليات المعلقة. لا تفرض المطابقة عندما تختلف التواريخ أو المبالغ."],
      ["Prévoir les flux","توقع التدفقات","Construisez une prévision à partir des soldes disponibles, créances, dettes et échéances probables. Séparez les flux certains des estimations et mettez à jour les hypothèses.","أنشئ توقعاً انطلاقاً من الأرصدة المتاحة والذمم والديون والاستحقاقات المحتملة. افصل التدفقات المؤكدة عن التقديرات وحدّث الافتراضات."]
    ],
    quiz:[
      ["Un rapprochement bancaire doit reposer sur…","ينبغي أن تستند المطابقة البنكية إلى…",[["Des mouvements et références vérifiables","حركات ومراجع قابلة للتحقق"],["Une égalité supposée","تساوٍ مفترض"],["La date du jour uniquement","تاريخ اليوم فقط"]],["Le rapprochement relie les opérations comptables aux mouvements du relevé.","تربط المطابقة العمليات المحاسبية بحركات الكشف."]],
      ["Une prévision de trésorerie doit distinguer…","ينبغي أن يميز توقع الخزينة بين…",[["Les flux certains et les estimations","التدفقات المؤكدة والتقديرات"],["Les clients et les couleurs","العملاء والألوان"],["Les écritures et les utilisateurs","القيود والمستخدمين"]],["Les hypothèses doivent rester visibles et révisables.","يجب أن تبقى الافتراضات واضحة وقابلة للمراجعة."]
      ]
    ]
  },
  {
    id:"analytics", title:["Comptabilité analytique","المحاسبة التحليلية"], description:["Structurer axes, projets, coûts et budgets pour éclairer les décisions.","تنظيم المحاور والمشاريع والتكاليف والميزانيات لدعم القرار."],
    lessons:[
      ["Définir les axes","تحديد المحاور","Choisissez des axes utiles à la gestion : service, activité, projet, site ou centre de responsabilité. Évitez de multiplier les axes sans objectif de pilotage.","اختر محاور مفيدة للتسيير: المصلحة أو النشاط أو المشروع أو الموقع أو مركز المسؤولية. تجنب الإكثار من المحاور دون هدف قيادي."],
      ["Affecter les charges et produits","تخصيص المصاريف والإيرادات","Définissez des règles d'affectation cohérentes et documentées. Les clés de répartition doivent refléter une relation économique raisonnable et être appliquées de façon constante.","حدد قواعد تخصيص متسقة وموثقة. ينبغي أن تعكس مفاتيح التوزيع علاقة اقتصادية معقولة وأن تطبق باستمرار."],
      ["Comparer budget et réalisé","مقارنة الميزانية بالمنجز","Analysez les écarts en valeur et en pourcentage, recherchez leurs causes et distinguez effet volume, prix et calendrier. Une variation doit conduire à une explication, pas à une conclusion automatique.","حلل الفروق بالقيمة والنسبة، وابحث عن أسبابها وميز أثر الحجم والسعر والتوقيت. ينبغي أن يؤدي التغير إلى تفسير لا إلى استنتاج آلي."]
    ],
    quiz:[
      ["Un axe analytique doit être choisi selon…","ينبغي اختيار المحور التحليلي وفقاً لـ…",[["Un besoin réel de pilotage","حاجة فعلية للقيادة"],["Le nombre maximal de champs","أقصى عدد من الحقول"],["Une préférence esthétique","تفضيل شكلي"]],["Un axe utile éclaire une décision ou une responsabilité.","يساعد المحور المفيد على توضيح قرار أو مسؤولية."]],
      ["L'analyse d'un écart doit commencer par…","ينبغي أن يبدأ تحليل الفرق بـ…",[["La recherche de ses causes","البحث عن أسبابه"],["Une sanction immédiate","عقوبة فورية"],["La suppression de la donnée","حذف البيانات"]],["Il faut comprendre les facteurs avant de conclure.","يجب فهم العوامل قبل الاستنتاج."]
      ]
    ]
  },
  {
    id:"management", title:["Pilotage financier","القيادة المالية"], description:["Lire les états, indicateurs, marges, budgets et besoins de financement.","قراءة القوائم والمؤشرات والهوامش والميزانيات واحتياجات التمويل."],
    lessons:[
      ["Lire les états financiers","قراءة القوائم المالية","Le bilan présente une situation à une date ; le compte de résultat mesure la performance sur une période. Vérifiez le référentiel, la période et la cohérence des soldes.","تعرض الميزانية الوضع في تاريخ معين، بينما يقيس حساب النتائج الأداء خلال فترة. تحقق من الدليل والفترة واتساق الأرصدة."],
      ["Comprendre les équilibres","فهم التوازنات","Le fonds de roulement, le besoin en fonds de roulement et la trésorerie nette éclairent le financement du cycle d'exploitation. Interprétez-les ensemble et dans le temps.","يوضح رأس المال العامل واحتياج رأس المال العامل وصافي الخزينة تمويل دورة الاستغلال. فسرها مجتمعة وعبر الزمن."],
      ["Transformer les chiffres en décisions","تحويل الأرقام إلى قرارات","Reliez les indicateurs à des actions : recouvrement, délais fournisseurs, maîtrise des charges, stocks ou investissements. Documentez les hypothèses et suivez les résultats.","اربط المؤشرات بإجراءات مثل التحصيل وآجال الموردين وضبط المصاريف والمخزون والاستثمارات. وثق الافتراضات وتابع النتائج."]
    ],
    quiz:[
      ["Le bilan décrit principalement…","تعرض الميزانية أساساً…",[["Une situation à une date donnée","وضعاً في تاريخ محدد"],["Les flux de toute l'année sans date","تدفقات السنة كلها دون تاريخ"],["Uniquement les ventes","المبيعات فقط"]],["Le bilan est un état de situation à une date de clôture ou d'arrêté.","الميزانية قائمة وضعية في تاريخ الإقفال أو التوقف."]],
      ["FR, BFR et trésorerie nette doivent être…","ينبغي أن تكون مؤشرات رأس المال العامل والاحتياج وصافي الخزينة…",[["Interprétés ensemble","مفسرة مجتمعة"],["Ignorés séparément","متجاهلة بشكل منفصل"],["Remplacés par le chiffre d'affaires","مستبدلة برقم المعاملات"]],["Ces indicateurs sont complémentaires pour comprendre les équilibres.","هذه المؤشرات متكاملة لفهم التوازنات."]
      ]
    ]
  },
  {
    id:"ai", title:["IA et usage responsable","الذكاء الاصطناعي والاستخدام المسؤول"], description:["Comprendre les limites, les consentements et la vérification des réponses.","فهم الحدود والموافقات والتحقق من الإجابات."],
    lessons:[
      ["Distinguer guide et IA","التمييز بين الدليل والذكاء الاصطناعي","Le guide documentaire local peut fonctionner sans IA. Un assistant génératif est un service distinct qui peut traiter des informations transmises ; son activation doit être explicite.","يمكن للدليل المحلي أن يعمل دون ذكاء اصطناعي. المساعد التوليدي خدمة مستقلة قد تعالج المعلومات المرسلة، ولذلك يجب تفعيلها بموافقة صريحة."],
      ["Protéger les données","حماية البيانات","Ne transmettez pas de données personnelles, financières ou confidentielles sans autorisation précise. Limitez le contenu au strict nécessaire et vérifiez le fournisseur, la finalité et la durée de conservation.","لا ترسل بيانات شخصية أو مالية أو سرية دون إذن محدد. اقتصر على الحد الضروري وتحقق من المزود والغرض ومدة الاحتفاظ."],
      ["Vérifier les résultats","التحقق من النتائج","Une réponse IA peut être incomplète ou erronée. Exigez des références vérifiables, confrontez les textes applicables et faites valider les décisions sensibles par une personne compétente.","قد تكون إجابة الذكاء الاصطناعي ناقصة أو خاطئة. اطلب مراجع قابلة للتحقق وقارن النصوص المعمول بها واعرض القرارات الحساسة على مختص."]
    ],
    quiz:[
      ["Le guide local nécessite-t-il un fournisseur IA ?","هل يحتاج الدليل المحلي إلى مزود ذكاء اصطناعي؟",[["Non, il peut fonctionner sans IA","لا، يمكنه العمل دون ذكاء اصطناعي"],["Oui, obligatoirement","نعم، بالضرورة"],["Uniquement la nuit","فقط ليلاً"]],["Le guide local et l'assistant IA sont deux fonctions distinctes.","الدليل المحلي والمساعد الذكي وظيفتان منفصلتان."]],
      ["Comment traiter une réponse IA sensible ?","كيف نتعامل مع إجابة ذكية حساسة؟",[["La vérifier avec des sources et une personne compétente","التحقق منها بالمصادر وبواسطة مختص"],["La considérer comme une décision officielle","اعتبارها قراراً رسمياً"],["La diffuser sans contrôle","نشرها دون مراجعة"]],["L'IA assiste ; elle ne remplace pas la vérification ni la responsabilité.","يساعد الذكاء الاصطناعي لكنه لا يعوض التحقق والمسؤولية."]
      ]
    ]
  },
  {
    id:"documents", title:["Documents et justificatifs","المستندات والوثائق المؤيدة"], description:["Classer, retrouver, protéger et rapprocher les pièces justificatives.","تصنيف المستندات المؤيدة والعثور عليها وحمايتها وربطها."],
    lessons:[
      ["Classer les pièces","تصنيف المستندات","Adoptez une nomenclature stable : exercice, journal, date, tiers et référence. Évitez les noms ambigus et conservez les originaux selon les règles applicables.","اعتمد تسمية ثابتة تشمل السنة واليومية والتاريخ والطرف والمرجع. تجنب الأسماء الغامضة واحتفظ بالأصول وفق القواعد المعمول بها."],
      ["Relier document et opération","ربط الوثيقة بالعملية","Associez chaque pièce à l'écriture ou au document commercial correspondant. Vérifiez que le lien ouvre le bon fichier et que la version est lisible.","اربط كل مستند بالقيد أو الوثيقة التجارية المقابلة. تحقق من أن الرابط يفتح الملف الصحيح وأن النسخة قابلة للقراءة."],
      ["Sécuriser et sauvegarder","تأمين المستندات ونسخها","Limitez les accès, chiffrez les sauvegardes lorsque cela est prévu et testez régulièrement la restauration. Ne supprimez pas un ancien coffre avant inventaire et rapprochement.","حدد صلاحيات الوصول وشفر النسخ الاحتياطية عند توفر ذلك واختبر الاستعادة بانتظام. لا تحذف خزنة قديمة قبل جردها ومطابقتها."]
    ],
    quiz:[
      ["Une pièce justificative doit être…","ينبغي أن يكون المستند المؤيد…",[["Identifiable et reliée à l'opération","محدداً ومرتبطاً بالعملية"],["Nommée au hasard","مسمى عشوائياً"],["Stockée sans contrôle","مخزناً دون مراجعة"]],["Un classement stable facilite la preuve et la recherche.","يسهل التصنيف الثابت الإثبات والبحث."]],
      ["Avant de supprimer un ancien coffre, il faut…","قبل حذف خزنة قديمة ينبغي…",[["L'inventorier et rapprocher son contenu","جرد محتواها ومطابقته"],["Supprimer d'abord puis chercher","الحذف أولاً ثم البحث"],["Renommer les fichiers uniquement","إعادة تسمية الملفات فقط"]],["La récupération et la vérification précèdent toute suppression.","تسبق الاستعادة والمراجعة أي عملية حذف."]
      ]
    ]
  },
  {
    id:"payroll", title:["Gestion de la paie","إدارة الرواتب"], description:["Préparer, contrôler, valider et suivre la paie dans le cadre du pays et des règles applicables.","إعداد الرواتب ومراجعتها واعتمادها ومتابعتها وفق بلد المؤسسة والقواعد المعمول بها."],
    lessons:[
      ["Préparer les dossiers des salariés","إعداد ملفات الموظفين","Constituez un dossier fiable pour chaque salarié : identité utile, fonction, date d'entrée, statut, éléments de rémunération et paramètres propres à l'entreprise. Vérifiez les droits d'accès avant toute consultation. Les données de paie sont confidentielles ; limitez leur collecte et leur diffusion aux personnes habilitées.","أنشئ ملفاً موثوقاً لكل موظف يتضمن البيانات اللازمة والوظيفة وتاريخ الالتحاق والوضعية وعناصر الأجر والإعدادات الخاصة بالمؤسسة. تحقق من صلاحيات الوصول قبل الاطلاع. بيانات الرواتب سرية، فاحصر جمعها وتداولها في الأشخاص المخولين."],
      ["Préparer et contrôler une période de paie","إعداد فترة الرواتب ومراجعتها","Sélectionnez la société, le mois et l'année concernés. Vérifiez les rémunérations récurrentes, les absences, congés et autres éléments variables avant le calcul. Comparez les résultats aux contrats et justificatifs disponibles, recherchez les valeurs inhabituelles et faites corriger les écarts avant validation. Les règles légales et sociales doivent être confirmées pour le pays concerné.","اختر المؤسسة والشهر والسنة المعنية. راجع الأجور الدورية والغياب والإجازات والعناصر المتغيرة قبل الحساب. قارن النتائج بالعقود والمستندات المتاحة، وابحث عن القيم غير المعتادة وصحح الفروق قبل الاعتماد. يجب التحقق من القواعد القانونية والاجتماعية الخاصة بالبلد المعني."],
      ["Valider, payer et comptabiliser","اعتماد الرواتب ودفعها وتسجيلها محاسبياً","Après les contrôles et autorisations requis, validez la période, consultez les bulletins et suivez le paiement. Utilisez les exports et l'intégration comptable disponibles en vérifiant le journal, les comptes et la période. Un profil juridique marqué comme recherche requise ne constitue pas un barème certifié : n'appliquez aucun taux légal ou social sans source officielle à jour et validation compétente.","بعد المراجعات والتراخيص اللازمة، اعتمد الفترة وراجع كشوف الرواتب وتابع الدفع. استخدم عمليات التصدير والربط المحاسبي المتاحة مع التحقق من اليومية والحسابات والفترة. الملف القانوني الذي يحمل حالة «يتطلب البحث» ليس جدولاً معتمداً؛ فلا تطبق أي نسبة قانونية أو اجتماعية دون مصدر رسمي حديث ومراجعة مختصة."]
    ],
    quiz:[
      ["Avant de calculer la paie, il faut notamment…","قبل حساب الرواتب ينبغي خصوصاً…",[["Vérifier les éléments fixes, variables et justificatifs","مراجعة العناصر الثابتة والمتغيرة والمستندات"],["Appliquer un taux supposé","تطبيق نسبة مفترضة"],["Ignorer les absences","تجاهل الغياب"]],["Le calcul dépend des données du salarié et des éléments de la période, qui doivent être contrôlés.","يعتمد الحساب على بيانات الموظف وعناصر الفترة، ويجب مراجعتها." ]],
      ["Un profil légal marqué « recherche requise » signifie…","ماذا تعني حالة الملف القانوني «يتطلب البحث»؟",[["Que les taux sont certifiés","أن النسب معتمدة"],["Que les règles doivent être vérifiées auprès de sources officielles","أن القواعد يجب التحقق منها عبر مصادر رسمية"],["Que la paie peut être validée sans contrôle","أن الرواتب يمكن اعتمادها دون مراجعة"]],["Une donnée non vérifiée ne doit jamais être présentée comme une règle légale certifiée.","لا يجوز أبداً عرض معلومة غير متحقق منها على أنها قاعدة قانونية معتمدة."]]
    ]
  },
  {
    id:"financial-intelligence", title:["Intelligence financière MIZANE","الذكاء المالي في ميزان"], description:["Lire les analyses automatiques, comprendre les alertes et dialoguer avec l'assistant financier.","قراءة التحليلات الآلية وفهم التنبيهات والتفاعل مع المساعد المالي."],
    lessons:[
      ["Lire les analyses automatiques","قراءة التحليلات الآلية","Commencez par vérifier la société active, la période, la devise et la disponibilité des écritures. Examinez produits, charges, résultat, marges et mouvements de trésorerie, puis comparez les périodes lorsque les données sont comparables. Les mouvements sur une période ne sont pas des soldes de bilan ; une donnée absente ou incomplète doit rester signalée.","ابدأ بالتحقق من المؤسسة النشطة والفترة والعملة ومدى توفر القيود. افحص الإيرادات والمصاريف والنتيجة والهوامش وحركات الخزينة، ثم قارن الفترات عندما تكون البيانات قابلة للمقارنة. الحركات خلال فترة ليست أرصدة ميزانية، ويجب التصريح بالبيانات الناقصة أو غير المكتملة."],
      ["Interpréter rentabilité, alertes et projections","تفسير الربحية والتنبيهات والتوقعات","Analysez les résultats par activité ou projet uniquement lorsque les affectations existent et sont suffisamment fiables. Lisez chaque alerte avec sa période, son seuil et les données qui la déclenchent ; distinguez signal, anomalie à vérifier et décision. Les projections sont indicatives et dépendent de l'historique disponible, elles ne garantissent aucun résultat futur.","حلل النتائج حسب النشاط أو المشروع فقط عند وجود تخصيصات كافية وموثوقة. اقرأ كل تنبيه مع فترته وعتبته والبيانات التي أدت إليه، وميز بين الإشارة والشذوذ الواجب التحقق منه والقرار. التوقعات استرشادية وتعتمد على السجل المتاح ولا تضمن أي نتيجة مستقبلية."],
      ["Dialoguer avec l'assistant en gardant le contrôle","التفاعل مع المساعد مع الحفاظ على الرقابة","Posez une question précise, indiquez la période et demandez les éléments qui justifient la réponse. Vérifiez les chiffres dans les états MIZANE et les pièces sources. L'assistant aide à comprendre ; il ne remplace pas le jugement professionnel et ne doit ni créer ni modifier des écritures, des paies ou des opérations. Les droits de configuration sont distincts des droits de consultation.","اطرح سؤالاً محدداً وحدد الفترة واطلب العناصر التي تسند الإجابة. تحقق من الأرقام في تقارير ميزان والمستندات الأصلية. يساعد المساعد على الفهم ولا يحل محل الحكم المهني، ولا ينبغي له إنشاء القيود أو الرواتب أو العمليات أو تعديلها. صلاحيات الإعداد منفصلة عن صلاحيات الاستعلام."]
    ],
    quiz:[
      ["Que représente un graphique des mouvements de trésorerie sur une période ?","ماذا يمثل رسم حركات الخزينة خلال فترة؟",[["Des mouvements sur la période, pas automatiquement un solde à une date","حركات خلال الفترة، وليس بالضرورة رصيداً في تاريخ معين"],["Un solde bancaire certifié","رصيداً بنكياً معتمداً"],["Une prévision garantie","توقعاً مضموناً"]],["Un flux cumulé sur une période ne doit pas être présenté comme un solde de bilan ou bancaire.","لا يجوز عرض التدفق المتراكم خلال فترة على أنه رصيد ميزانية أو رصيد بنكي." ]],
      ["Quelle est la bonne manière d'utiliser l'assistant financier ?","ما الطريقة الصحيحة لاستخدام المساعد المالي؟",[["Accepter toute réponse sans vérification","قبول كل إجابة دون تحقق"],["Lui demander de modifier les écritures","مطالبته بتعديل القيود"],["Poser une question précise puis vérifier les sources et les chiffres","طرح سؤال محدد ثم التحقق من المصادر والأرقام"]],["L'assistant explique et oriente ; les données et les décisions doivent être vérifiées par l'utilisateur habilité.","المساعد يشرح ويوجه، ويجب على المستخدم المخول التحقق من البيانات والقرارات."]]
    ]
  },
];

const LABELS = {
  en:{button:"Academy",heading:"MIZANE Academy",intro:"Twelve learning paths to use MIZANE and understand its main workflows.",search:"Search a learning path, lesson or topic…",noResults:"No learning path matches this search.",catalog:"Learning paths",progress:"My progress",lessons:"Lessons",start:"Open",done:"Lesson completed",completed:"Completed",quiz:"Assessment",validate:"Check my answers",back:"Back to learning paths",close:"Close",local:"Progress is kept on this device. Lesson and exercise validations require sign-in and are recorded on the server.",score:"Score",passed:"Learning path completed",notPassed:"Complete all lessons and exercises.",reset:"Reset my progress",confirm:"Reset all Academy progress on this device?",total:"Completed learning paths",lessonTotal:"Completed lessons",empty:"No progress recorded yet.",question:"Question",right:"Correct answer",wrong:"Incorrect answer",retry:"Retry assessment",storage:"Local storage is unavailable. Progress cannot be saved.",direction:"ltr"},
  fr:{button:"Académie",heading:"Académie MIZANE",intro:"Douze parcours pour apprendre à utiliser MIZANE et comprendre les principaux processus.",search:"Rechercher un parcours, une leçon ou un thème…",noResults:"Aucun parcours ne correspond à cette recherche.",catalog:"Parcours",progress:"Ma progression",lessons:"Leçons",start:"Ouvrir",done:"Leçon terminée",completed:"Terminé",quiz:"Évaluation",validate:"Corriger mes réponses",back:"Retour aux parcours",close:"Fermer",local:"La progression est conservée sur cet appareil. Les validations des leçons et des exercices nécessitent une connexion et sont enregistrées côté serveur.",score:"Résultat",passed:"Parcours validé",notPassed:"Terminez toutes les leçons et les exercices.",reset:"Réinitialiser ma progression",confirm:"Réinitialiser toute la progression de l'Académie sur cet appareil ?",total:"Parcours validés",lessonTotal:"Leçons terminées",empty:"Aucune progression pour le moment.",question:"Question",right:"Bonne réponse",wrong:"Réponse incorrecte",retry:"Recommencer l'évaluation",storage:"Le stockage local est indisponible. La progression ne peut pas être enregistrée.",direction:"ltr"},
  ar:{button:"الأكاديمية",heading:"أكاديمية ميزان",intro:"اثنا عشر مساراً للتعلم واستيعاب أهم وظائف ميزان.",search:"ابحث عن مسار أو درس أو موضوع…",noResults:"لا يوجد مسار يطابق هذا البحث.",catalog:"المسارات",progress:"تقدمي",lessons:"الدروس",start:"فتح",done:"إتمام الدرس",completed:"مكتمل",quiz:"التقييم",validate:"تصحيح الإجابات",back:"العودة إلى المسارات",close:"إغلاق",local:"يُحفظ التقدم على هذا الجهاز، ويتطلب اعتماد الدروس والتمارين تسجيل الدخول ليُسجل على الخادم.",score:"النتيجة",passed:"تم اجتياز المسار",notPassed:"أكمل جميع الدروس والتمارين.",reset:"إعادة ضبط التقدم",confirm:"هل تريد إعادة ضبط تقدم الأكاديمية كله على هذا الجهاز؟",total:"المسارات المجتازة",lessonTotal:"الدروس المكتملة",empty:"لا يوجد تقدم مسجل بعد.",question:"سؤال",right:"إجابة صحيحة",wrong:"إجابة غير صحيحة",retry:"إعادة التقييم",storage:"التخزين المحلي غير متاح. لا يمكن حفظ التقدم.",direction:"rtl"}
};

export const ACADEMY_COURSES = COURSES;
export const ACADEMY_COURSE_COUNT = COURSES.length;

export function searchAcademyCourses(query) {
  const value = String(query ?? "").trim();
  if (!value) return COURSES;
  return COURSES.filter(course => {
    const searchable = [
      ...course.title, ...course.description, ...course.lessons.flat(),
      ...course.quiz.flatMap(question => [question[0], question[1], ...question[2].flat(), ...question[3]]), JSON.stringify(ACADEMY_EN[course.id]), JSON.stringify(ACADEMY_DEEP_CONTENT[course.id]),JSON.stringify(ACADEMY_EXTRA_QUESTIONS[course.id]), JSON.stringify(ACADEMY_CASE_STUDIES[course.id]), JSON.stringify(ACADEMY_LESSON_PRACTICE[course.id])
    ].join(" ");
    return matchesBoussoleQuery(searchable, value);
  });
}

export function createEmptyAcademyProgress() {
  return {version:2,courses:{}};
}
export function normalizeAcademyProgress(value) {
  if (!value || typeof value !== "object" || ![1,2].includes(value.version) || !value.courses || typeof value.courses !== "object" || Array.isArray(value.courses)) return createEmptyAcademyProgress();
  const courses = {};
  for (const course of COURSES) {
    const entry = value.courses[course.id];
    if (!entry || typeof entry !== "object") continue;
    const completedLessons = Array.isArray(entry.completedLessons) ? [...new Set(entry.completedLessons.filter(id => course.lessons.some((_lesson,index)=>String(index)===String(id))).map(String))] : [];
    // Version 1 stored exercise validation only on-device. Re-validate those exercises once
    // so the new server-side registry becomes the authoritative certificate source.
    const practiceCompleted = value.version===2 && Array.isArray(entry.practiceCompleted) ? [...new Set(entry.practiceCompleted.filter(index=>Number.isInteger(index)&&index>=0&&index<course.lessons.length))] : [];
    const practiceReviewed = Array.isArray(entry.practiceReviewed) ? [...new Set(entry.practiceReviewed.filter(index=>Number.isInteger(index)&&index>=0&&index<course.lessons.length))] : [];
    courses[course.id] = {completedLessons,practiceCompleted,practiceReviewed,completedAt:typeof entry.completedAt==="string"?entry.completedAt:null,certificateId:typeof entry.certificateId==="string"&&/^MIZ-[A-F0-9]{32}$/.test(entry.certificateId)?entry.certificateId:null};
  }
  return {version:2,courses};
}
export function isAcademyCourseCompleted(course, entry) {
  return Boolean(entry && course.lessons.every((_lesson,index)=>entry.completedLessons?.includes(String(index)) && entry.practiceCompleted?.includes(index)));
}
export function getAcademyScopeKey(userId, companyId) {
  const user = String(userId || "device").slice(0,180);
  const company = String(companyId || "local").slice(0,180);
  return "mizane_academy_progress_v1_" + encodeURIComponent(user) + "_" + encodeURIComponent(company);
}

function readProgress(key) {
  try { return normalizeAcademyProgress(JSON.parse(localStorage.getItem(key) || "null")); }
  catch { return createEmptyAcademyProgress(); }
}
function writeProgress(key, progress) {
  try { localStorage.setItem(key,JSON.stringify(progress)); return true; }
  catch { return false; }
}
let academyCertificateClientPromise;
async function getAcademyCertificateClient(){
 if(!academyCertificateClientPromise)academyCertificateClientPromise=Promise.all([import("https://esm.sh/@supabase/supabase-js@2"),import("./supabase-config.js")]).then(([sdk,config])=>sdk.createClient(config.SUPABASE_URL,config.SUPABASE_ANON_KEY));
 return academyCertificateClientPromise;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

export function initAcademy() {
  const toggle = document.getElementById("academy-toggle");
  if (!toggle || toggle.dataset.initialized === "true") return;
  toggle.dataset.initialized = "true";
  const dialog = document.createElement("dialog");
  dialog.id = "academy-dialog";
  dialog.className = "academy-dialog";
  dialog.innerHTML = '<div class="academy-shell"><header class="academy-header"><div><p class="academy-eyebrow">MIZANE</p><h2 class="academy-heading"></h2></div><button type="button" class="secondary small" data-academy-close aria-label="Fermer">×</button></header><div class="academy-body" id="academy-body"></div><p class="academy-local"></p></div>';
  document.body.append(dialog);
  const style = document.createElement("style");
  style.textContent = `
    .academy-final-card{background:linear-gradient(135deg,#0b2530 0%,#123e46 58%,#14665f 100%);color:#f7fffd;border:1px solid #267c74;padding:22px;box-shadow:0 14px 36px #062c3326}
    .academy-final-card h3{color:#b8fff0;font-size:1.2rem}.academy-final-card p{color:#e2f5f1}.academy-final-card .academy-progress{background:#ffffff30;height:9px}.academy-final-card .academy-progress span{background:#5eead4}
    .academy-final-kicker{font-size:.68rem;letter-spacing:.16em;font-weight:800;color:#8cebd9;margin-bottom:10px}
    .academy-certificate-form{margin:14px 0 20px;padding:20px;border:1px solid var(--border);border-radius:16px;background:var(--card);box-shadow:0 12px 32px #0000000c}
    .academy-form-heading span{font-size:.68rem;letter-spacing:.15em;font-weight:800;color:var(--teal-dark)}.academy-form-heading h3{margin:6px 0;color:var(--text);font-size:1.15rem}.academy-form-heading p,.academy-form-privacy{font-size:.86rem;line-height:1.55;color:var(--muted)}
    .academy-certificate-form label{display:flex;flex-direction:column;gap:6px;font-size:.86rem;font-weight:650;margin:12px 0}
    .academy-certificate-form input{box-sizing:border-box;width:100%;padding:12px 13px;border:1px solid var(--border);border-radius:10px;background:var(--bg);color:var(--text);font:inherit;min-height:46px}
    .academy-certificate-form input:focus{outline:2px solid #14b8a6;outline-offset:1px}.academy-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px}
    .academy-form-actions{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:16px}
    .academy-dialog{border:0;border-radius:16px;padding:0;width:min(920px,94vw);max-width:920px;max-height:88vh;background:var(--card);color:var(--text);box-shadow:0 18px 60px rgba(0,0,0,.28)}
    .academy-dialog::backdrop{background:rgba(15,23,42,.62)}
    .academy-shell{display:flex;flex-direction:column;max-height:88vh}
    .academy-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 22px;border-bottom:1px solid var(--border)}
    .academy-header h2{margin:0;color:var(--teal-dark);font-size:1.25rem}
    .academy-eyebrow{margin:0 0 4px;color:var(--muted);font-size:.7rem;letter-spacing:.12em}
    .academy-body{padding:18px 22px;overflow:auto}
    .academy-local{margin:0;padding:12px 22px;border-top:1px solid var(--border);font-size:.78rem;color:var(--muted)}
    .academy-tabs,.academy-actions{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}
    .academy-tabs button[aria-current=true]{background:var(--teal-dark);color:white}
    .academy-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
    .academy-card{border:1px solid var(--border);border-radius:12px;padding:14px;background:var(--bg)}
    .academy-card h3{font-size:1rem;margin:0 0 8px;color:var(--teal-dark)}
    .academy-card p{font-size:.88rem;line-height:1.55;margin:0 0 12px;color:var(--text)}
    .academy-meta{font-size:.76rem;color:var(--muted);margin-bottom:10px}
    .academy-progress{height:7px;background:var(--border);border-radius:20px;overflow:hidden;margin:8px 0 12px}
    .academy-progress span{display:block;height:100%;background:var(--teal);width:0}
    .academy-lesson{border:1px solid var(--border);border-radius:10px;padding:12px;margin:10px 0;background:var(--bg)}
    .academy-lesson h3{margin:0 0 8px;font-size:.98rem}
    .academy-lesson p{line-height:1.7;margin:0 0 12px}.academy-lesson-content{border-top:1px solid var(--border);margin-top:12px;padding-top:10px}.academy-lesson-content p{line-height:1.75;margin:0 0 12px;white-space:pre-wrap}.academy-depth-label{font-size:.76rem;font-weight:700;color:var(--teal-dark);letter-spacing:.02em}
    .academy-quiz-question{padding:12px;border:1px solid var(--border);border-radius:10px;margin:10px 0}
    .academy-quiz-question legend{font-weight:650;padding:0 4px}
    .academy-quiz-option{display:flex;align-items:flex-start;gap:8px;margin:10px 0;font-size:.9rem}
    .academy-quiz-option input{width:auto;margin-top:3px}
    .academy-result{padding:12px;border-radius:10px;background:var(--th-bg);margin:12px 0}
    .academy-dialog [dir=rtl]{text-align:right}
    .academy-dialog button{white-space:normal}
    @media(max-width:600px){.academy-form-grid{grid-template-columns:1fr}.academy-dialog{width:96vw;max-height:92vh}.academy-header,.academy-body{padding:14px}.academy-shell{max-height:92vh}.academy-grid{grid-template-columns:1fr}}
  `;
  document.head.append(style);
  const body = dialog.querySelector("#academy-body");
  const heading = dialog.querySelector(".academy-heading");
  const localNote = dialog.querySelector(".academy-local");
  let view = "catalog";
  let activeCourse = null;
  let catalogQuery = "";
  let certificateFormOpen = false;
  let progress = createEmptyAcademyProgress();
  let storageKey = "";
  const locale = () => document.documentElement.lang === "ar" ? "ar" : document.documentElement.lang === "en" ? "en" : "fr";
  const safeGet = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const text = (pair) => Array.isArray(pair) ? pair[locale()==="ar"?1:0] : String(pair ?? "");
  const courseText = (course, part, index) => locale()==="en" ? (part==="lessonTitle" ? ACADEMY_EN[course.id].lessons[index][0] : part==="lessonContent" ? ACADEMY_EN[course.id].lessons[index][1] : ACADEMY_EN[course.id][part]) : part==="lessonTitle" ? text([course.lessons[index][0],course.lessons[index][1]]) : part==="lessonContent" ? text([course.lessons[index][2],course.lessons[index][3]]) : text(course[part]);
  const renderLessonContent = (course,index) => {
    const lang=locale();
    const base=courseText(course,"lessonContent",index);
    const extra=ACADEMY_DEEP_CONTENT[course.id]?.[index]?.[lang] || "";
    const paragraphs=extra.split(/\\n\\s*\\n/).filter(Boolean);
    const labels=lang==="ar"
      ? {objective:"الهدف التعليمي",prerequisite:"المتطلبات السابقة",explanation:"الشرح الأساسي",analysis:"التحليل والتفصيل",example:"مثال تطبيقي",procedure:"خطوات العمل",control:"نقاط المراقبة",exercise:"تمرين عملي",caution:"تنبيه مهم",practice:"تطبيق عملي",first:"لا يتطلب هذا الدرس معرفة سابقة خاصة؛ ابدأ بمراجعة سياق العمل في ميزان."}
      : lang==="en"
        ? {objective:"Learning objective",prerequisite:"Prerequisites",explanation:"Core explanation",analysis:"Analysis and detail",example:"Worked example",procedure:"Procedure",control:"Control points",exercise:"Practical exercise",caution:"Important caution",practice:"Practical application",first:"No specific prior lesson is required; begin by reviewing the MIZANE workspace context."}
        : {objective:"Objectif pédagogique",prerequisite:"Prérequis",explanation:"Explication essentielle",analysis:"Analyse et approfondissement",example:"Exemple guidé",procedure:"Procédure",control:"Points de contrôle",exercise:"Exercice pratique",caution:"Précaution importante",practice:"Mise en pratique",first:"Aucun prérequis spécifique : commencez par vérifier le contexte de travail dans MIZANE."};
    const title=courseText(course,"lessonTitle",index);
    const prerequisite=index===0?labels.first:courseText(course,"lessonTitle",index-1);
    const objective=lang==="ar"?"بنهاية هذا الدرس، ينبغي أن تكون قادراً على فهم «"+title+"» وتطبيق ضوابطه الأساسية."
      :lang==="en"?"By the end of this lesson, you should be able to understand “"+title+"” and apply its essential controls."
      :"À la fin de cette leçon, vous devez pouvoir comprendre « "+title+" » et appliquer ses contrôles essentiels.";
    const section=(label,content)=>'<section class="academy-lesson-section"><h4>'+escapeHtml(label)+'</h4><p>'+escapeHtml(content)+'</p></section>';
    const classify=(paragraph)=>{
      const value=paragraph.trim();
      if(/^(exemple|مثال|example)\\s*[:：]/i.test(value)) return labels.example;
      if(/^(méthode|étapes|procédure|طريقة|خطوات|procedure|steps)\\s*[:：]/i.test(value)) return labels.procedure;
      if(/^(contrôle|vérification|مراقبة|تحقق|control|check)\\s*[:：]/i.test(value)) return labels.control;
      if(/^(exercice|cas pratique|تمرين|حالة تطبيقية|exercise|case study|practice)\\s*[:：]/i.test(value)) return labels.exercise;
      if(/^(attention|précaution|تنبيه|تحذير|caution|legal caution)\\s*[:：]/i.test(value)) return labels.caution;
      return labels.analysis;
    };
    const developed=paragraphs.map(paragraph=>section(classify(paragraph),paragraph)).join("");
    const caseStudy=index===2?ACADEMY_CASE_STUDIES[course.id]?.[lang]:"";
    return '<div class="academy-lesson-content">'+
      section(labels.objective,objective)+section(labels.prerequisite,prerequisite)+
      section(labels.explanation,base)+developed+(caseStudy?section(lang==="ar"?"دراسة حالة ختامية":lang==="en"?"Capstone case study":"Étude de cas de synthèse",caseStudy):"")+
      '</div>';
  };
  const labels = () => LABELS[locale()];
  const entry = (course) => progress.courses[course.id] || {completedLessons:[],practiceCompleted:[],practiceReviewed:[],completedAt:null};
  const save = () => { if (!writeProgress(storageKey,progress)) localNote.textContent=labels().storage; };
  const open = () => {
    storageKey=getAcademyScopeKey(safeGet("mizane_active_user_v1"),safeGet("mizane_active_company_v1"));
    progress=readProgress(storageKey);
    view="catalog";activeCourse=null;catalogQuery="";certificateFormOpen=false;
    render();
    dialog.showModal();
  };
  const progressStats = () => {
    let lessons=0,exercises=0,completed=0;
    for(const course of COURSES){
      const item=entry(course);
      lessons+=item.completedLessons.length;
      exercises+=item.practiceCompleted.length;
      if(isAcademyCourseCompleted(course,item))completed++;
    }
    return {lessons,exercises,completed,totalLessons:36,totalExercises:36};
  };
  function render() {
    const l=labels();
    heading.textContent=l.heading;localNote.textContent=l.local;
    dialog.dir=l.direction;
    body.dir=l.direction;
    const stats=progressStats();
    const tabs='<div class="academy-tabs"><button type="button" data-academy-view="catalog" aria-current="'+(view==="catalog"||view==="course")+'">'+l.catalog+'</button><button type="button" data-academy-view="progress" aria-current="'+(view==="progress")+'">'+l.progress+'</button></div>';
    if(view==="catalog"){
      body.innerHTML=tabs+'<p>'+escapeHtml(l.intro)+'</p><input class="academy-search" type="search" aria-label="'+escapeHtml(l.search)+'" placeholder="'+escapeHtml(l.search)+'" value="'+escapeHtml(catalogQuery)+'" autocomplete="off" style="box-sizing:border-box;width:100%;max-width:560px;padding:11px;margin:8px 0 16px;border:1px solid var(--border);border-radius:10px;background:var(--bg);color:var(--text);font:inherit"><p class="academy-no-results" hidden>'+escapeHtml(l.noResults)+'</p><div class="academy-grid">'+COURSES.map(course=>{
        const item=entry(course),done=isAcademyCourseCompleted(course,item),percent=Math.round(((item.completedLessons.length+item.practiceCompleted.length)/(course.lessons.length*2))*100);
        const searchable=[...course.title,...course.description,...course.lessons.flat(),...course.quiz.flatMap(question=>[question[0],question[1],...question[2].flat(),...question[3]]),JSON.stringify(ACADEMY_EN[course.id]),JSON.stringify(ACADEMY_DEEP_CONTENT[course.id]),JSON.stringify(ACADEMY_CASE_STUDIES[course.id])].join(" ");
        return '<article class="academy-card" data-academy-search="'+escapeHtml(normalizeBoussoleQuery(searchable))+'"><h3>'+escapeHtml(courseText(course,"title"))+'</h3><p>'+escapeHtml(courseText(course,"description"))+'</p><div class="academy-meta">'+item.completedLessons.length+'/'+course.lessons.length+' '+escapeHtml(l.lessons)+' · '+item.practiceCompleted.length+'/3 '+escapeHtml(locale()==="ar"?"تمارين":locale()==="en"?"exercises":"exercices")+(done?' · '+escapeHtml(l.completed):'')+'</div><div class="academy-progress"><span style="width:'+percent+'%"></span></div><button type="button" data-academy-course="'+course.id+'">'+escapeHtml(l.start)+'</button></article>';
      }).join("")+'</div>';
      return;
    }
    if(view==="course"&&activeCourse){
      const course=activeCourse,item=entry(course),lang=locale();
      const practiceDone=(item.practiceCompleted||[]).length;
      body.innerHTML=tabs+'<div class="academy-actions"><button type="button" class="secondary small" data-academy-view="catalog">'+escapeHtml(l.back)+'</button></div><h2>'+escapeHtml(courseText(course,"title"))+'</h2><div class="academy-meta">'+item.completedLessons.length+'/3 '+escapeHtml(l.lessons)+' · '+practiceDone+'/3 '+escapeHtml(lang==="ar"?"تمارين منجزة":lang==="en"?"exercises validated":"exercices validés")+'</div>'+course.lessons.map((lesson,index)=>{
        const done=item.completedLessons.includes(String(index));
        const practice=ACADEMY_LESSON_PRACTICE[course.id]?.[index];
        const answer=practice?practice[lang==="ar"?4:lang==="en"?5:3]:"";
        const prompt=practice?practice[lang==="ar"?1:lang==="en"?2:0]:"";
        const reviewed=(item.practiceReviewed||[]).includes(index),practiceValidated=(item.practiceCompleted||[]).includes(index);
        const exerciseTitle=lang==="ar"?"تمرين تطبيقي":lang==="en"?"Practical exercise":"Exercice pratique";
        const responseLabel=lang==="ar"?"اكتب إجابتك قبل الاطلاع على التصحيح":lang==="en"?"Write your response before viewing the correction":"Rédige ta réponse avant de consulter le corrigé";
        const compareLabel=lang==="ar"?"عرض التصحيح ومقارنة الإجابة":lang==="en"?"Show correction and compare":"Afficher le corrigé et comparer";
        const validateLabel=lang==="ar"?"اعتماد إنجاز التمرين":lang==="en"?"Validate exercise completion":"Valider l’exercice";
        const validatedLabel=lang==="ar"?"تم اعتماد التمرين":lang==="en"?"Exercise validated":"Exercice validé";
        const guidanceLabel=lang==="ar"?"التصحيح المقترح":lang==="en"?"Suggested correction":"Corrigé proposé";
        const lessonDoneLabel=done?(lang==="ar"?"الدرس مكتمل":lang==="en"?"Lesson completed":"Leçon terminée"):(lang==="ar"?"تأكيد إتمام الدرس":lang==="en"?"Mark lesson complete":"Marquer la leçon comme terminée");
        return '<article class="academy-lesson"><h3>'+(index+1)+'. '+escapeHtml(courseText(course,"lessonTitle",index))+'</h3>'+renderLessonContent(course,index)+'<button type="button" class="'+(done?'secondary small':'')+'" data-academy-lesson="'+index+'" '+(done?'disabled':'')+'>'+escapeHtml(lessonDoneLabel)+'</button>'+(practice?'<section class="academy-practice"><h4>'+escapeHtml(exerciseTitle)+'</h4><p>'+escapeHtml(prompt)+'</p><form data-academy-practice-form="'+index+'"><label>'+escapeHtml(responseLabel)+'</label><textarea name="practice-response" rows="3" minlength="20" maxlength="5000" required style="box-sizing:border-box;width:100%;max-width:100%;margin:8px 0;padding:10px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font:inherit"></textarea><button type="submit" class="secondary small">'+escapeHtml(compareLabel)+'</button></form><div '+(reviewed?'':'hidden')+' data-academy-practice-review="'+index+'"><h5>'+escapeHtml(guidanceLabel)+'</h5><p>'+escapeHtml(answer)+'</p><button type="button" class="secondary small" data-academy-practice-validate="'+index+'" '+(practiceValidated?'disabled':'')+'>'+escapeHtml(practiceValidated?validatedLabel:validateLabel)+'</button></div><p role="status" data-academy-practice-status="'+index+'">'+(practiceValidated?escapeHtml(validatedLabel):"")+'</p></section>':"")+'</article>';
      }).join("");
      return;
    }
    if(view==="progress"){
      const percent=Math.round(((stats.lessons+stats.exercises)/Math.max(1,stats.totalLessons+stats.totalExercises))*100);
      const finalReady=stats.completed===COURSES.length&&stats.lessons===36&&stats.exercises===36;
      const finalLabel=locale()==="ar"?"الحصول على الشهادة النهائية":locale()==="en"?"Get final certificate":"Obtenir l’attestation finale";
      const finalMessage=finalReady
        ? (locale()==="ar"?"اكتملت المسارات الاثنا عشر والدروس الستة والثلاثون والتمارين الستة والثلاثون.":locale()==="en"?"All 12 paths, 36 lessons and 36 practical exercises are complete.":"Les 12 parcours, les 36 leçons et les 36 exercices pratiques sont validés.")
        : (locale()==="ar"?"أكمل الدروس والتمارين التطبيقية في المسارات الاثني عشر للحصول على الشهادة النهائية.":locale()==="en"?"Complete the lessons and practical exercises in all 12 paths to unlock the final certificate.":"Terminez les 36 leçons et les 36 exercices pratiques des 12 parcours pour débloquer l’attestation finale.");
      body.innerHTML=tabs+'<div class="academy-card academy-final-card"><div class="academy-final-kicker">MIZANE ACADEMY · CERTIFICATION</div><h3>'+stats.completed+'/'+COURSES.length+' — '+escapeHtml(l.total)+'</h3><p>'+stats.lessons+'/36 '+escapeHtml(l.lessonTotal)+' · '+stats.exercises+'/36 '+escapeHtml(locale()==="ar"?"تمارين مكتملة":locale()==="en"?"exercises completed":"exercices validés")+'</p><div class="academy-progress"><span style="width:'+percent+'%"></span></div><p>'+escapeHtml(finalMessage)+'</p><button type="button" data-academy-final-certificate>'+escapeHtml(finalLabel)+'</button></div>'+(certificateFormOpen?'<form class="academy-certificate-form" data-academy-certificate-form><div class="academy-form-heading"><span>ÉTAPE FINALE</span><h3>'+escapeHtml(locale()==="ar"?"بيانات صاحب الشهادة":locale()==="en"?"Certificate holder details":"Informations du titulaire")+'</h3><p>'+escapeHtml(locale()==="ar"?"أدخل بياناتك كما تريد ظهورها في الشهادة.":"Renseignez les informations exactement comme elles doivent apparaître sur votre attestation.")+'</p></div><label>'+escapeHtml(locale()==="ar"?"الاسم الكامل *":locale()==="en"?"Full name *":"Nom et prénom(s) *")+'<input name="learner_name" required minlength="2" maxlength="120" autocomplete="name" value="'+escapeHtml(safeGet("mizane_profile_name_v1")||safeGet("mizane_user_name_v1")||"")+'"></label><div class="academy-form-grid"><label>'+escapeHtml(locale()==="ar"?"المؤسسة (اختياري)":locale()==="en"?"Organization (optional)":"Organisation ou établissement (facultatif)")+'<input name="organization" maxlength="160" autocomplete="organization"></label><label>'+escapeHtml(locale()==="ar"?"الصفة أو الوظيفة (اختياري)":locale()==="en"?"Role or title (optional)":"Fonction ou titre (facultatif)")+'<input name="learner_title" maxlength="120"></label><label>'+escapeHtml(locale()==="ar"?"البلد (اختياري)":locale()==="en"?"Country (optional)":"Pays (facultatif)")+'<input name="country" maxlength="80" autocomplete="country-name"></label></div><p class="academy-form-privacy">'+escapeHtml(locale()==="ar"?"ستظهر هذه البيانات على الشهادة. لا تدخل معلومات لا تريد نشرها على وثيقة قد تشاركها.":"Ces informations figureront sur l’attestation. N’indiquez que les éléments que vous acceptez de faire apparaître sur un document partageable.")+'</p><div class="academy-form-actions"><button type="button" class="secondary" data-academy-certificate-cancel>'+escapeHtml(locale()==="ar"?"إلغاء":locale()==="en"?"Cancel":"Annuler")+'</button><button type="submit">'+escapeHtml(locale()==="ar"?"إنشاء الشهادة":locale()==="en"?"Create certificate":"Générer mon attestation")+'</button></div></form>':'')+'<div class="academy-grid">'+COURSES.map(course=>{
        const item=entry(course),done=isAcademyCourseCompleted(course,item);
        return '<article class="academy-card"><h3>'+escapeHtml(courseText(course,"title"))+'</h3><p>'+item.completedLessons.length+'/3 '+escapeHtml(l.lessons)+' · '+item.practiceCompleted.length+'/3 '+escapeHtml(locale()==="ar"?"تمارين":locale()==="en"?"exercises":"exercices")+' · '+(done?escapeHtml(l.completed):escapeHtml(l.notPassed))+'</p><button type="button" data-academy-course="'+course.id+'">'+escapeHtml(l.start)+'</button></article>';
      }).join("")+'</div><div class="academy-actions" style="margin-top:16px"><button type="button" class="danger small" data-academy-reset>'+escapeHtml(l.reset)+'</button></div>';
      return;
    }
    body.innerHTML=tabs+'<p>'+escapeHtml(l.empty)+'</p>';
  }
  body.addEventListener("input",event=>{
    if(!event.target.matches(".academy-search"))return;
    catalogQuery=event.target.value;
    const query=event.target.value;
    const cards=[...body.querySelectorAll("[data-academy-search]")];
    let visible=0;
    for(const card of cards){const show=!query.trim()||matchesBoussoleQuery(card.dataset.academySearch,query);card.hidden=!show;if(show)visible++;}
    const empty=body.querySelector(".academy-no-results");
    if(empty)empty.hidden=visible!==0;
  });
  toggle.addEventListener("click",open);
  dialog.querySelector("[data-academy-close]").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("submit",async event=>{
    const form=event.target;
    if(!(form instanceof HTMLFormElement)||!form.matches("[data-academy-certificate-form]"))return;
    event.preventDefault();
    const values=new FormData(form);
    const learnerName=String(values.get("learner_name")||"").trim();
    const organization=String(values.get("organization")||"").trim();
    const learnerTitle=String(values.get("learner_title")||"").trim();
    const country=String(values.get("country")||"").trim();
    if(learnerName.length<2){window.alert("Veuillez saisir votre nom complet.");return;}
    const submitButton=form.querySelector('button[type="submit"]');
    submitButton.disabled=true;
    const certificateWindow=window.open("about:blank","_blank");
    if(!certificateWindow){submitButton.disabled=false;window.alert("Autorisez les fenêtres contextuelles pour afficher votre attestation.");return;}
    try{
      const client=await getAcademyCertificateClient();
      const {data:sessionData,error:sessionError}=await client.auth.getSession();
      if(sessionError||!sessionData.session)throw new Error("Connectez-vous pour émettre une attestation vérifiable.");
      const {data,error}=await client.functions.invoke("academy-certificate",{body:{action:"issue",course_id:"academy-global",learner_name:learnerName,organization,learner_title:learnerTitle,country}});
      if(error||!data?.code)throw new Error(data?.error||error?.message||"L’émission de l’attestation a échoué.");
      const lang=locale(),rtl=lang==="ar";
      const date=new Date(data.issued_at||Date.now()).toLocaleDateString(lang==="ar"?"ar":lang==="en"?"en":"fr",{day:"2-digit",month:"long",year:"numeric"});
      const heading=lang==="ar"?"شهادة إتمام أكاديمية ميزان":lang==="en"?"MIZANE Academy — Certificate of Completion":"Attestation de réussite — Académie MIZANE";
      const statement=lang==="ar"?"تشهد أكاديمية ميزان بأن":"L’Académie MIZANE certifie que";
      const completed=lang==="ar"?"قد أتم بنجاح المسارات التعليمية الاثني عشر، بما يشمل 36 درساً و36 تمريناً تطبيقياً.":lang==="en"?"has successfully completed all twelve learning paths, comprising 36 lessons and 36 practical exercises.":"a achevé avec succès les douze parcours de formation, comprenant 36 leçons et 36 exercices pratiques.";
      const verify=lang==="ar"?"التحقق من صحة الشهادة":lang==="en"?"Verify certificate":"Vérifier l’authenticité";
      const print=lang==="ar"?"طباعة الشهادة":lang==="en"?"Print certificate":"Imprimer l’attestation";
      const verificationUrl="https://mounzirgampene-dot.github.io/Mizane/academy-verification.html?code="+encodeURIComponent(data.code);
      const optional=[organization,learnerTitle,country].filter(Boolean);
      const details=optional.map((v)=>'<span>'+escapeHtml(v)+'</span>').join('<i>·</i>');
      const html='<!doctype html><html lang="'+lang+'" dir="'+(rtl?"rtl":"ltr")+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(heading)+'</title><style>*{box-sizing:border-box}body{margin:0;background:#eef2f3;color:#18313b;font-family:Inter,Arial,sans-serif}.toolbar{max-width:1120px;margin:22px auto 12px;display:flex;justify-content:flex-end;gap:10px;padding:0 18px}.toolbar button,.toolbar a{border:0;border-radius:9px;padding:11px 16px;background:#0d766e;color:white;text-decoration:none;font-weight:700;font-size:14px;cursor:pointer}.toolbar a{background:#fff;color:#164b50;border:1px solid #d5e1e2}.page{width:min(1120px,calc(100% - 36px));min-height:790px;margin:0 auto 30px;padding:54px 66px;background:#fff;box-shadow:0 18px 60px #102b3520;position:relative;overflow:hidden}.page:before{content:"";position:absolute;inset:15px;border:1px solid #c5a76b;pointer-events:none}.page:after{content:"";position:absolute;width:330px;height:330px;border:1px solid #e7edf0;border-radius:50%;right:-160px;top:-170px;box-shadow:0 0 0 22px #f7f9f9,0 0 0 23px #e7edf0}.brand{display:flex;align-items:center;justify-content:center;gap:12px;color:#126b66;font-size:14px;letter-spacing:.22em;font-weight:800}.brand-mark{width:42px;height:42px;border:2px solid #b89655;transform:rotate(45deg);display:grid;place-items:center;color:#126b66;font-size:20px;letter-spacing:0}.brand-mark span{transform:rotate(-45deg)}.rule{width:86px;height:2px;background:#b89655;margin:30px auto}.eyebrow{text-align:center;color:#a17e42;font-size:11px;letter-spacing:.24em;font-weight:800;margin:34px 0 10px}.title{text-align:center;font-family:Georgia,serif;font-size:clamp(27px,4vw,43px);font-weight:500;color:#173b43;margin:0 0 20px}.statement{text-align:center;font-size:17px;color:#53666b;line-height:1.7;margin:0 auto 14px;max-width:760px}.name{text-align:center;font-family:Georgia,serif;font-size:clamp(28px,4.5vw,46px);font-weight:700;color:#0e6e68;margin:18px auto 14px;overflow-wrap:anywhere}.details{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;color:#66777a;font-size:14px}.details i{color:#b89655;font-style:normal}.completion{text-align:center;font-size:16px;line-height:1.8;color:#53666b;max-width:780px;margin:24px auto 34px}.stats{display:flex;justify-content:center;gap:0;margin:0 auto 38px;max-width:580px;border-block:1px solid #e4e9e7;padding:17px 0}.stats div{flex:1;text-align:center;color:#183d43;font-size:13px;font-weight:700}.stats strong{display:block;font-family:Georgia,serif;font-size:25px;color:#14766e}.footer{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-top:38px}.sign{width:220px;text-align:center;border-top:1px solid #aab8b6;padding-top:9px;font-size:12px;color:#647579}.seal{width:108px;height:108px;border:2px solid #b89655;border-radius:50%;display:grid;place-items:center;text-align:center;color:#9a783f;font-size:10px;font-weight:800;letter-spacing:.1em;outline:1px dashed #c9b27f;outline-offset:-8px}.meta{text-align:center;margin-top:26px;font-size:11px;color:#758488;line-height:1.8}.code{font-weight:800;letter-spacing:.12em;color:#234b50}.verify{color:#0e6e68;text-decoration:none;font-weight:700}@media(max-width:650px){.page{padding:40px 28px;min-height:0}.footer{align-items:center;flex-direction:column}.sign{order:2}.seal{order:1}.stats{gap:10px}.toolbar{justify-content:center}}@page{size:A4 landscape;margin:0}@media print{body{background:white}.toolbar{display:none}.page{width:297mm;height:210mm;min-height:210mm;margin:0;padding:17mm 22mm;box-shadow:none;page-break-after:avoid}.page:before{inset:7mm}.page:after{right:-42mm;top:-45mm}.title{font-size:34px}.name{font-size:40px}.footer{margin-top:24px}.meta{margin-top:14px}}</style></head><body><nav class="toolbar"><button onclick="window.print()">'+escapeHtml(print)+'</button><a href="'+escapeHtml(verificationUrl)+'">'+escapeHtml(verify)+'</a></nav><main class="page"><div class="brand"><span class="brand-mark"><span>M</span></span><span>MIZANE ACADEMY</span></div><div class="rule"></div><p class="eyebrow">'+(lang==="ar"?"شهادة إتمام وتقدير":lang==="en"?"CERTIFICATE OF ACHIEVEMENT":"CERTIFICAT DE FORMATION")+'</p><h1 class="title">'+escapeHtml(heading)+'</h1><p class="statement">'+escapeHtml(statement)+'</p><div class="name">'+escapeHtml(learnerName)+'</div><div class="details">'+details+'</div><p class="completion">'+escapeHtml(completed)+'</p><section class="stats"><div><strong>12</strong>'+ (lang==="ar"?"مساراً":lang==="en"?"LEARNING PATHS":"PARCOURS")+'</div><div><strong>36</strong>'+(lang==="ar"?"درساً":lang==="en"?"LESSONS":"LEÇONS")+'</div><div><strong>36</strong>'+(lang==="ar"?"تمريناً":lang==="en"?"EXERCISES":"EXERCICES")+'</div></section><div class="footer"><div class="sign">'+escapeHtml(lang==="ar"?"إدارة أكاديمية ميزان":lang==="en"?"MIZANE Academy Administration":"Direction de l’Académie MIZANE")+'</div><div class="seal">'+(lang==="ar"?"موثقة<br>ميزان":lang==="en"?"MIZANE<br>VERIFIED":"MIZANE<br>VÉRIFIÉE")+'</div><div class="sign">'+escapeHtml(date)+'<br>'+(lang==="ar"?"تاريخ الإصدار":lang==="en"?"DATE OF ISSUE":"DATE DE DÉLIVRANCE")+'</div></div><div class="meta"><span class="code">'+escapeHtml(data.code)+'</span><br>'+escapeHtml(lang==="ar"?"يمكن التحقق من هذه الشهادة عبر الرابط الرسمي":lang==="en"?"This certificate can be verified online":"Cette attestation peut être vérifiée en ligne")+' · <a class="verify" href="'+escapeHtml(verificationUrl)+'">'+escapeHtml(verificationUrl)+'</a></div></main></body></html>';
      certificateWindow.document.open();certificateWindow.document.write(html);certificateWindow.document.close();
      localNote.textContent="Attestation personnalisée créée. Vous pouvez l’imprimer ou l’enregistrer en PDF.";
      certificateFormOpen=false;render();
    }catch(error){
      if(certificateWindow&&!certificateWindow.closed)certificateWindow.close();
      window.alert(error?.message||"Impossible de préparer l’attestation finale.");
    }finally{if(submitButton.isConnected)submitButton.disabled=false;}
  });
  dialog.addEventListener("click",async event=>{
    if(event.target===dialog)dialog.close();
    const button=event.target instanceof Element?event.target.closest("button"):null;
    if(!button)return;
    if(button.dataset.academyPracticeValidate!==undefined&&activeCourse){
      const index=Number(button.dataset.academyPracticeValidate),item=entry(activeCourse);
      if(!Number.isInteger(index)||index<0||index>2||!item.completedLessons.includes(String(index)))return;
      const form=dialog.querySelector('form[data-academy-practice-form="'+index+'"]');
      const response=String(form?.querySelector('textarea[name="practice-response"]')?.value||"").trim();
      if(response.length<20||response.length>5000){
        window.alert(locale()==="ar"?"اكتب إجابة من 20 إلى 5000 حرفاً.":locale()==="en"?"Enter a response between 20 and 5,000 characters.":"Rédige une réponse de 20 à 5 000 caractères.");
        return;
      }
      button.disabled=true;
      try{
        const client=await getAcademyCertificateClient();
        const {data:sessionData,error:sessionError}=await client.auth.getSession();
        if(sessionError||!sessionData?.session)throw new Error("Connectez-vous pour enregistrer la validation de l’exercice.");
        const {data,error}=await client.functions.invoke("academy-assessment",{body:{action:"complete_exercise",course_id:activeCourse.id,lesson_index:index,response}});
        if(error||!data?.completed)throw new Error(data?.error||error?.message||"Impossible d’enregistrer l’exercice côté serveur.");
        item.practiceCompleted=[...new Set([...(item.practiceCompleted||[]),index])];
        progress.courses[activeCourse.id]=item;save();render();
      }catch(error){
        button.disabled=false;
        window.alert(error?.message||"Impossible de valider cet exercice.");
      }
      return;
    }
    if(button.hasAttribute("data-academy-final-certificate")){
      certificateFormOpen=true;render();return;
    }
    if(button.hasAttribute("data-academy-certificate-cancel")){
      certificateFormOpen=false;render();return;
    }
    if(button.dataset.academyView){view=button.dataset.academyView;render();return;}
    if(button.dataset.academyCourse){activeCourse=COURSES.find(course=>course.id===button.dataset.academyCourse)||null;view="course";render();return;}
    if(button.dataset.academyLesson!==undefined&&activeCourse){
      const item=entry(activeCourse),id=String(button.dataset.academyLesson),lessonIndex=Number(id);
      try{
        const client=await getAcademyCertificateClient();
        const {data:sessionData,error:sessionError}=await client.auth.getSession();
        if(sessionError||!sessionData?.session)throw new Error("Connectez-vous pour enregistrer la progression de l’Académie.");
        const {data,error}=await client.functions.invoke("academy-assessment",{body:{action:"complete_lesson",course_id:activeCourse.id,lesson_index:lessonIndex}});
        if(error||!data?.completed)throw new Error(data?.error||error?.message||"Impossible d’enregistrer cette leçon côté serveur.");
        if(!item.completedLessons.includes(id))item.completedLessons.push(id);
        progress.courses[activeCourse.id]=item;save();render();
      }catch(error){window.alert(error?.message||"Impossible d’enregistrer la leçon.");}
      return;
    }
    if(button.hasAttribute("data-academy-reset")){
      if(window.confirm(labels().confirm)){
        try{
          const client=await getAcademyCertificateClient();
          const {data:sessionData,error:sessionError}=await client.auth.getSession();
          if(!sessionError&&sessionData.session){
            const {data,error}=await client.functions.invoke("academy-assessment",{body:{action:"reset_all"}});
            if(error||!data?.reset)throw new Error(data?.error||error?.message||"Impossible de réinitialiser la progression côté serveur.");
          }
          progress=createEmptyAcademyProgress();save();view="progress";render();
        }catch(error){window.alert(error?.message||"Impossible de réinitialiser la progression.");}
      }
    }
  });
  dialog.addEventListener("submit",async event=>{
    const practiceForm=event.target.closest("form[data-academy-practice-form]");
    if(practiceForm&&activeCourse){
      event.preventDefault();
      const index=Number(practiceForm.dataset.academyPracticeForm),response=String(new FormData(practiceForm).get("practice-response")||"").trim();
      if(response.length<20||response.length>5000){window.alert(locale()==="ar"?"اكتب إجابة من 20 إلى 5000 حرفاً.":locale()==="en"?"Enter a response between 20 and 5,000 characters.":"Rédige une réponse de 20 à 5 000 caractères.");return;}
      const item=entry(activeCourse);item.practiceReviewed=[...new Set([...(item.practiceReviewed||[]),index])];progress.courses[activeCourse.id]=item;save();
      const review=dialog.querySelector('[data-academy-practice-review="'+index+'"]');if(review)review.hidden=false;
      const status=dialog.querySelector('[data-academy-practice-status="'+index+'"]');if(status)status.textContent=locale()==="ar"?"قارن إجابتك بالتصحيح ثم اعتمد إنجاز التمرين.":locale()==="en"?"Compare your answer with the guidance, then mark the exercise complete.":"Compare ta réponse à la correction, puis valide l’exercice.";
      const button=review?.querySelector("button");if(button)button.focus();
      return;
    }
  });
}

