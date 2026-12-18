import { strict as assert } from "node:assert";
import {
  ACADEMY_COURSES,
  ACADEMY_COURSE_COUNT,
  createEmptyAcademyProgress,
  normalizeAcademyProgress,
  isAcademyCourseCompleted,
  getAcademyScopeKey,
  searchAcademyCourses,
} from "../js/academy.js";
import { ACADEMY_EN } from "../js/academy-en.js";
import { ACADEMY_DEEP_CONTENT } from "../js/academy-deep-content.js";
import { ACADEMY_EXTRA_QUESTIONS } from "../js/academy-assessments.js";
import { ACADEMY_CASE_STUDIES } from "../js/academy-case-studies.js";
import { ACADEMY_LESSON_PRACTICE } from "../js/academy-lesson-practice.js";

assert.equal(ACADEMY_COURSE_COUNT,12);
assert.equal(ACADEMY_COURSES.length,12);
assert.ok(searchAcademyCourses("inventaire").some(course=>course.id==="stock"));
assert.ok(searchAcademyCourses("Deux sociétés sont accessibles").some(course=>course.id==="start"));
assert.ok(searchAcademyCourses("المخزون").some(course=>course.id==="stock"));
assert.ok(searchAcademyCourses("rapprochement bancaire").some(course=>course.id==="treasury"));
assert.ok(searchAcademyCourses("bulletin de paie").some(course=>course.id==="payroll"));
assert.ok(searchAcademyCourses("assistant financier").some(course=>course.id==="financial-intelligence"));
assert.ok(searchAcademyCourses("payroll").some(course=>course.id==="payroll"));
assert.ok(searchAcademyCourses("financial intelligence").some(course=>course.id==="financial-intelligence"));
assert.ok(searchAcademyCourses("anonymisation").some(course=>course.id==="ai"));
assert.ok(searchAcademyCourses("cash forecast").some(course=>course.id==="treasury"));
assert.equal(searchAcademyCourses("requête-inexistante").length,0);
assert.equal(normalizeAcademyProgress({version:1,courses:{accounting:{completedLessons:["0","1","2"],quizScore:3}}}).courses.accounting.quizScore,3);
assert.equal(searchAcademyCourses("").length,12);
const ids=new Set();
for(const course of ACADEMY_COURSES){
  assert.ok(course.id && !ids.has(course.id), "identifiant de parcours unique");
  ids.add(course.id);
  assert.ok(ACADEMY_EN[course.id], "traduction anglaise présente");
  assert.ok(ACADEMY_DEEP_CONTENT[course.id], "approfondissement présent");
  assert.ok(ACADEMY_CASE_STUDIES[course.id], "étude de cas présente");
  assert.equal(ACADEMY_LESSON_PRACTICE[course.id].length,3,"un exercice par leçon");
  for(const exercise of ACADEMY_LESSON_PRACTICE[course.id]) assert.ok(exercise.every(value=>typeof value==="string"&&value.length>35),"énoncé et correction trilingues");
  for (const lang of ["fr","ar","en"]) assert.ok(ACADEMY_CASE_STUDIES[course.id][lang].length>80, "étude de cas trilingue");
  const applied=ACADEMY_EXTRA_QUESTIONS[course.id];
  assert.ok(applied, "question d’application présente");
  for (const lang of ["fr","ar","en"]) {
    assert.ok(applied[lang].length>25 && applied[lang==="fr"?"frWhy":lang==="ar"?"arWhy":"enWhy"].length>30);
    assert.equal(applied[lang+"Options"].length,3);
  }
  assert.ok(!("correct" in applied), "answer key is not shipped to the browser");
  assert.equal(ACADEMY_DEEP_CONTENT[course.id].length,3);
  for (const lesson of ACADEMY_DEEP_CONTENT[course.id]) {
    for (const locale of ["fr","ar","en"]) assert.ok(typeof lesson[locale]==="string" && lesson[locale].length>180, "contenu approfondi trilingue");
  }
  assert.equal(ACADEMY_EN[course.id].lessons.length,3);
  assert.equal(ACADEMY_EN[course.id].quiz.length,2);
  assert.equal(course.title.length,2);
  assert.equal(course.description.length,2);
  assert.equal(course.lessons.length,3);
  assert.equal(course.quiz.length,2);
  for(const lesson of course.lessons){
    assert.equal(lesson.length,4);
    assert.ok(lesson.every(value=>typeof value==="string"&&value.length>10));
  }
  for(const question of course.quiz){
    assert.equal(question.length,4);
    assert.equal(question[2].length,3);
    assert.ok(Array.isArray(question[3])&&question[3].every(value=>typeof value==="string"&&value.length>10));
    assert.equal(question[0].length>0,true);
    assert.equal(question[1].length>0,true);
  }
}
const empty=createEmptyAcademyProgress();
assert.deepEqual(empty,{version:1,courses:{}});
const course=ACADEMY_COURSES[0];
const complete={version:1,courses:{[course.id]:{completedLessons:["0","1","2","99","0"],quizScore:2,completedAt:"2026-11-27T00:00:00.000Z"},unknown:{completedLessons:["0"],quizScore:99}}};
const normalized=normalizeAcademyProgress(complete);
assert.deepEqual(normalized.courses[course.id].completedLessons,["0","1","2"]);
assert.equal(normalized.courses[course.id].quizScore,2);
assert.deepEqual(normalized.courses[course.id].attempts,[]);
const history=normalizeAcademyProgress({version:1,courses:{[course.id]:{completedLessons:["0"],quizScore:2,attempts:[{score:2,passed:true,at:"2026-12-14T10:00:00.000Z",missed:[1]},{score:99,passed:true,at:"bad"}],certificateId:"MIZ-ABCDEF0123456789ABCDEF0123456789"}}});
assert.equal(history.courses[course.id].attempts.length,1);
assert.equal(history.courses[course.id].attempts[0].score,2);
assert.deepEqual(history.courses[course.id].attempts[0].missed,[1]);
assert.equal(history.courses[course.id].certificateId,"MIZ-ABCDEF0123456789ABCDEF0123456789");
const legacyCertificate=normalizeAcademyProgress({version:1,courses:{[course.id]:{certificateId:"MIZ-ABCDEF012345"}}});assert.equal(legacyCertificate.courses[course.id].certificateId,null);
const invalidCertificate=normalizeAcademyProgress({version:1,courses:{[course.id]:{completedLessons:["0","1","2"],quizScore:3,certificateId:"fake-code"}}});
assert.equal(invalidCertificate.courses[course.id].certificateId,null);
assert.equal(normalized.courses.unknown,undefined);
assert.equal(isAcademyCourseCompleted(course,normalized.courses[course.id]),true);
assert.equal(isAcademyCourseCompleted(course,{completedLessons:["0","1"],quizScore:2}),false);
assert.equal(isAcademyCourseCompleted(course,{completedLessons:["0","1","2"],quizScore:1}),false);
assert.equal(normalizeAcademyProgress({version:9,courses:{}}).courses instanceof Object,true);
assert.notEqual(getAcademyScopeKey("user-a","company-a"),getAcademyScopeKey("user-b","company-a"));
assert.notEqual(getAcademyScopeKey("user-a","company-a"),getAcademyScopeKey("user-a","company-b"));
assert.notEqual(getAcademyScopeKey(null,null),getAcademyScopeKey("user-a",null));
assert.equal(Object.keys(ACADEMY_EXTRA_QUESTIONS).length,12);
assert.equal(Object.keys(ACADEMY_CASE_STUDIES).length,12);
assert.equal(Object.keys(ACADEMY_LESSON_PRACTICE).length,12);
console.log("Académie MIZANE : 12 parcours, 36 questions dont 12 mises en situation trilingues, progression et cloisonnement local vérifiés.");

// Server-side integrity: the browser starts and submits a server attempt; it never sends a score to certificate issuance.
const academySource = (await import('node:fs')).readFileSync(new URL('../js/academy.js', import.meta.url), 'utf8');
assert.ok(academySource.includes('functions.invoke("academy-assessment"'));
assert.ok(academySource.includes('action:"submit"'));
assert.ok(academySource.includes('action:"complete_lesson"'));
assert.ok(academySource.includes('functions.invoke("academy-certificate",{body:{action:"issue",course_id:"academy-global"}})'));
assert.ok(academySource.includes("data-academy-final-certificate"));
assert.ok(!academySource.includes("data-academy-certificate="));
assert.ok(!academySource.includes('action:"issue",course_id:course.id,score:record.quizScore'));
const assessmentSource = (await import('node:fs')).readFileSync(new URL('../supabase/functions/academy-assessment/index.ts', import.meta.url), 'utf8');
assert.ok(assessmentSource.includes('answerKey'));
assert.ok(assessmentSource.includes('status:"submitted"'));
assert.ok(assessmentSource.includes('score>=2'));

assert.ok(academySource.includes('action:"reset_all"'));
assert.ok(assessmentSource.includes('body.action==="reset_all"'));

// Final certificate window must be opened synchronously in the click event (mobile popup blockers).
const finalCertificateHandler = academySource.slice(academySource.indexOf('if(button.hasAttribute("data-academy-final-certificate"))'), academySource.indexOf('if(button.dataset.academyView)'));
assert.ok(finalCertificateHandler.includes('window.open("about:blank","_blank")'));
assert.ok(finalCertificateHandler.indexOf('window.open("about:blank","_blank")') < finalCertificateHandler.indexOf('await getAcademyCertificateClient'));
assert.ok(finalCertificateHandler.includes('Le navigateur a bloqué le nouvel onglet'));

// The final certificate control remains clickable when requirements are incomplete and explains what is missing.
assert.ok(academySource.includes('<button type="button" data-academy-final-certificate>'));
assert.ok(!academySource.includes("data-academy-final-certificate '+(finalReady?'':'disabled')"));
assert.ok(academySource.includes('Attestation non encore disponible'));

// Practice exercises require a written response, guidance review, then explicit completion.
assert.ok(academySource.includes('data-academy-practice-form'));
assert.ok(academySource.includes('data-academy-practice-validate'));
assert.ok(academySource.includes('practiceCompleted'));
assert.ok(academySource.includes('Soumettre mon évaluation'));
assert.ok(academySource.includes('au moins 2 bonnes réponses sur 3'));

assert.ok(academySource.includes('data-academy-retry-quiz'));
assert.ok(academySource.includes('Retake assessment'));
