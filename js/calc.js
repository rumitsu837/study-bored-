/* =========================================================
   الحسابات
   ========================================================= */
function assessmentProgress(a) {
  const done = a.stages.filter(s => s.done).length;
  const total = a.stages.length;
  return { done, total, complete: total > 0 && done === total, pct: total ? done / total * 100 : 0 };
}
function contentProgress(subject) {
  const list = subject.content || [];
  const done = list.filter(c => c.done).length;
  const total = list.length;
  return { done, total, pct: total ? done / total * 100 : 0 };
}
function subjectStats(subjectId) {
  const list = state.assessments.filter(a => a.subjectId === subjectId);
  let doneStages = 0, totalStages = 0, doneTasks = 0;
  list.forEach(a => {
    const p = assessmentProgress(a);
    doneStages += p.done; totalStages += p.total;
    if (p.complete) doneTasks++;
  });
  return { doneStages, totalStages, doneTasks, totalTasks: list.length, pct: totalStages ? doneStages / totalStages * 100 : 0, assessments: list };
}
function attendanceStats(subject) {
  const classes = subject.classesPerWeek === 2 ? 2 : 3;
  const perAbsence = PENALTY_PER_ABSENCE[classes];
  const absencesCount = subject.absences.length;
  const totalPenalty = absencesCount * perAbsence;
  const pct = Math.min(totalPenalty / ATTENDANCE_LIMIT * 100, 100);
  const banned = totalPenalty >= ATTENDANCE_LIMIT;
  const maxAbsences = Math.floor(ATTENDANCE_LIMIT / perAbsence);
  const remaining = Math.max(maxAbsences - absencesCount, 0);
  return { classes, perAbsence, absencesCount, totalPenalty, pct, banned, maxAbsences, remaining };
}
function penaltyColorClass(pct) {
  if (pct >= 100) return 'banned';
  if (pct >= 70) return 'danger';
  if (pct >= 40) return 'warn';
  return '';
}
function penaltyTextColorClass(pct) {
  if (pct >= 70) return 'red';
  if (pct >= 40) return 'amber';
  return 'green';
}