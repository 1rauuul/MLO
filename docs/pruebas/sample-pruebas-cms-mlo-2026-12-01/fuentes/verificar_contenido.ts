import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { parseExerciseInput, parseExampleInput, parseQuestionInput } from 'D:/devvv/MLO-content/mlo-teachers/lib/content/validate';

const root='D:/devvv/MLO/MLO-Ingenieria-software/docs/pruebas/sample-pruebas-cms-mlo-2026-12-01';
const report=[];
for (const folder of ['03_curso_bases_de_datos','04_curso_diseno_ui']) {
  const course=JSON.parse(fs.readFileSync(path.join(root,folder,'contenido_referencia.json'),'utf8').replace(/^\uFEFF/,''));
  let checked=0;
  const check=(result: any,id: string)=>{assert.ok(!('error' in result),`${id}: ${result.error}`);checked++;};
  for (const e of course.exercises) check(parseExerciseInput({...e,correctOrder:e.correct_order},{strict:true}),e.id);
  for (const e of course.examples) {
    if (e.type==='order') {
      check(parseExerciseInput({...e,correctOrder:e.correct_order,example:{title:e.title,steps:e.steps,hints:e.hints}},{strict:true}),e.id);
    } else check(parseExampleInput(e,{strict:true}),e.id);
  }
  for (const q of course.questions) check(parseQuestionInput(q,{strict:true}),q.id);
  for (const topic of ['1.1','2.1']) {
    for (const list of [course.exercises,course.examples]) {
      const group=list.filter((e:any)=>e.topic===topic);
      assert.equal(group.length,10);
      for (const type of ['order','fill','match','crossword']) assert.ok(group.filter((e:any)=>e.type===type).length>=2);
    }
  }
  for (const evaluation of course.evaluations) {
    assert.equal(evaluation.bank_question_ids.length+evaluation.new_question_ids.length,14);
    const es=evaluation.exercise_ids.map((id:string)=>course.exercises.find((e:any)=>e.id===id));
    assert.equal(es.length,8); assert.ok(es.every(Boolean));
    for (const type of ['order','fill','match','crossword']) assert.equal(es.filter((e:any)=>e.type===type).length,2);
    for (const id of [...evaluation.bank_question_ids,...evaluation.new_question_ids]) assert.ok(course.questions.find((q:any)=>q.id===id));
  }
  report.push({course:course.key,validatedInputs:checked,lessons:course.lessons.length+1,examples:course.examples.length,exercises:course.exercises.length,questions:course.questions.length,evaluations:course.evaluations.length});
}
fs.writeFileSync(path.join(root,'fuentes/verificacion_contenido.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
