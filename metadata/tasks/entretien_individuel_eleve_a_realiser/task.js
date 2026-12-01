/**
 * Mission : relancer l'entretien individuel d'un élève lorsque l'enquêteur a indiqué,
 * à la fin du questionnaire élève, qu'un entretien individuel devait être réalisé,
 * mais qu'aucun guide d'entretien individuel n'a encore été enregistré pour cet élève.
 * app.report = le rapport déclencheur (Questionnaire élève).
 */

export function appliesIf(app) {
  const report = app.report;
  if (!report) return false;

  const demande =
    report.payload?.realiser_maintenant_un_entretien_individuel_avec_cet_eleve === "yes";
  if (!demande) return false;

  const entretiens = app.getReports({
    form: "guide_dentretien_individuel_eleve",
    targetId: report.target_id,
  });

  return (entretiens || []).every(
    (r) => new Date(r.created_at).getTime() < new Date(report.created_at).getTime()
  );
}

export function prefill(app) {
  const report = app.report;
  return {
    origine: "mission_relance",
    questionnaire_id: report?.id ?? null,
    sexe: app.person?.attributes?.sexe ?? null,
    classe: app.person?.attributes?.classe ?? null,
  };
}
