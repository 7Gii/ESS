const KEY =
  "q6a_avezvous_deja_recu_dans_votre_parcours_scolaire_un_cours_sur_la_sexualite_la_sante_reproductive_ou_la_prevention_des_istvih";

export function calculateValue(app) {
  const reports = app.getReports({ form: "questionnaire_eleve" }) || [];
  const oui = reports.filter((r) => r.payload?.[KEY] === "yes").length;
  return { numerator: oui, denominator: reports.length };
}

export function showIndicator(app) {
  return (app.getReports({ form: "questionnaire_eleve" }) || []).length > 0;
}
