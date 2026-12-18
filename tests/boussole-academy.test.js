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
import { ACADEMY_CASE_STUDIES } from "../js/academy-case-studies.js";
import { ACADEMY_LESSON_PRACTICE } from "../js/academy-lesson-practice.js";
import { readFileSync } from "node:fs";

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
assert.equal(searchAcademyCourses("").length,12);

const ids=new Set();
let exerciseCount=0,lessonCount=0;
for(const course of ACADEMY_COURSES){
  assert.ok(course.id && !ids.has(course.id),"identifiant de parcours unique");
  ids.add(course.id);
  assert.ok(ACADEMY_EN[course.id],"traduction anglaise présente");
  assert.ok(ACADEMY_DEEP_CONTENT[course.id],"approfondissement présent");
  assert.ok(ACADEMY_CASE_STUDIES[course.id],"étude de cas présente");
  assert.equal(ACADEMY_LESSON_PRACTICE[course.id].length,3,"un exercice pratique par leçon");
  exerciseCount+=ACADEMY_LESSON_PRACTICE[course.id].length;
  lessonCount+=course.lessons.length;
  for(const exercise of ACADEMY_LESSON_PRACTICE[course.id])assert.ok(exercise.every(value=>typeof value==="string"&&value.length>35),"énoncé et corrigé trilingues");
  for(const lang of ["fr","ar","en"])assert.ok(ACADEMY_CASE_STUDIES[course.id][lang].length>80,"étude de cas trilingue");
  assert.equal(ACADEMY_DEEP_CONTENT[course.id].length,3);
  for(const lesson of ACADEMY_DEEP_CONTENT[course.id])for(const locale of ["fr","ar","en"])assert.ok(typeof lesson[locale]==="string"&&lesson[locale].length>180,"contenu approfondi trilingue");
  assert.equal(ACADEMY_EN[course.id].lessons.length,3);
  assert.equal(course.title.length,2);
  assert.equal(course.description.length,2);
  assert.equal(course.lessons.length,3);
  for(const lesson of course.lessons)assert.ok(lesson.length===4&&lesson.every(value=>typeof value==="string"&&value.length>10));
}
assert.equal(lessonCount,36);
assert.equal(exerciseCount,36);
assert.equal(Object.keys(ACADEMY_CASE_STUDIES).length,12);
assert.equal(Object.keys(ACADEMY_LESSON_PRACTICE).length,12);

const empty=createEmptyAcademyProgress();
assert.deepEqual(empty,{version:2,courses:{}});
const course=ACADEMY_COURSES[0];
const legacy=normalizeAcademyProgress({version:1,courses:{[course.id]:{completedLessons:["0","1","2","99","0"],practiceCompleted:[0,1,2],practiceReviewed:[0,2]}}});
assert.deepEqual(legacy.courses[course.id].completedLessons,["0","1","2"]);
assert.deepEqual(legacy.courses[course.id].practiceCompleted,[],"legacy local-only exercise flags are revalidated server-side");
assert.deepEqual(legacy.courses[course.id].practiceReviewed,[0,2]);
assert.equal(legacy.version,2);

const complete=normalizeAcademyProgress({version:2,courses:{[course.id]:{completedLessons:["0","1","2"],practiceCompleted:[0,1,2],practiceReviewed:[0,1,2]}}});
assert.deepEqual(complete.courses[course.id].practiceCompleted,[0,1,2]);
assert.equal(isAcademyCourseCompleted(course,complete.courses[course.id]),true);
assert.equal(isAcademyCourseCompleted(course,{completedLessons:["0","1","2"],practiceCompleted:[0,1]}),false);
assert.equal(isAcademyCourseCompleted(course,{completedLessons:["0","1"],practiceCompleted:[0,1,2]}),false);
assert.equal(isAcademyCourseCompleted(course,{completedLessons:["0","1","2"],practiceCompleted:[]}),false);
assert.equal(normalizeAcademyProgress({version:9,courses:{}}).version,2);
assert.notEqual(getAcademyScopeKey("user-a","company-a"),getAcademyScopeKey("user-b","company-a"));
assert.notEqual(getAcademyScopeKey("user-a","company-a"),getAcademyScopeKey("user-a","company-b"));
assert.notEqual(getAcademyScopeKey(null,null),getAcademyScopeKey("user-a",null));

const academySource=readFileSync(new URL("../js/academy.js",import.meta.url),"utf8");
assert.ok(academySource.includes('action:"complete_lesson"'));
assert.ok(academySource.includes('action:"complete_exercise"'));
assert.ok(academySource.includes('action:"issue",course_id:"academy-global",learner_name:learnerName'));
assert.ok(academySource.includes("data-academy-certificate-form"));
assert.ok(academySource.includes("academy-certificate-form"));
assert.ok(academySource.includes("CERTIFICAT DE FORMATION"));
assert.ok(academySource.includes("window.print()"));
assert.ok(academySource.includes("data-academy-practice-form"));
assert.ok(academySource.includes("data-academy-practice-validate"));
assert.ok(academySource.includes("response.length<20"));
assert.ok(!academySource.includes("data-academy-start-quiz"));
assert.ok(!academySource.includes("data-academy-quiz"));
assert.ok(!academySource.includes("academy-quiz-form"));
assert.ok(!academySource.includes('action:"submit"'));
assert.ok(!academySource.includes('action:"start"'));

const assessmentSource=readFileSync(new URL("../supabase/functions/academy-assessment/index.ts",import.meta.url),"utf8");
assert.ok(assessmentSource.includes('body.action==="complete_exercise"'));
assert.ok(assessmentSource.includes("response.length<20"));
assert.ok(assessmentSource.includes('admin.rpc("academy_mark_exercise_complete"'));
assert.ok(assessmentSource.includes('admin.rpc("academy_mark_lesson_complete"'));
assert.ok(assessmentSource.includes('admin.rpc("academy_reset_progress"'));
assert.ok(!assessmentSource.includes("answerKey"));
assert.ok(!assessmentSource.includes('body.action==="submit"'));

const certificateSource=readFileSync(new URL("../supabase/functions/academy-certificate/index.ts",import.meta.url),"utf8");
assert.ok(certificateSource.includes('admin.rpc("academy_can_issue_final_certificate"'));
assert.ok(certificateSource.includes('admin.rpc("academy_issue_final_certificate"'));
assert.ok(certificateSource.includes("p_learner_name:learnerName"));
assert.ok(certificateSource.includes("learner_name:learnerName"));
assert.ok(certificateSource.includes('admin.rpc("academy_find_certificate"'));
assert.ok(certificateSource.includes("36 exercices"));
assert.ok(!certificateSource.includes("academy_assessment_attempts"));

const migration=readFileSync(new URL("../supabase/migrations/20261218000100_academy_exercise_validation.sql",import.meta.url),"utf8");
assert.ok(migration.includes("private.academy_exercise_completions"));
assert.ok(migration.includes("response_sha256"));
assert.ok(migration.includes("response_length between 20 and 5000"));
assert.ok(migration.includes("enable row level security"));
assert.ok(migration.includes("revoke all on function public.academy_issue_final_certificate"));
assert.ok(migration.includes("grant execute on function public.academy_issue_final_certificate(uuid,text) to service_role"));

const personalisedMigration=readFileSync(new URL("../supabase/migrations/20261218000300_academy_personalized_certificate.sql",import.meta.url),"utf8");
assert.ok(personalisedMigration.includes("learner_name text"));
assert.ok(personalisedMigration.includes("organization text"));
assert.ok(personalisedMigration.includes("learner_title text"));
assert.ok(personalisedMigration.includes("country text"));
assert.ok(personalisedMigration.includes("p_learner_name text"));
assert.ok(personalisedMigration.includes("academy_find_certificate(text)"));

console.log("Académie MIZANE : 12 parcours, 36 leçons, 36 exercices trilingues, validation serveur et attestation personnalisée vérifiés.");
