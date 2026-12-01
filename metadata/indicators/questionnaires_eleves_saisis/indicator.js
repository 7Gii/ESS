export function calculateValue(app) {
  return (app.getReports({ form: "questionnaire_eleve" }) || []).length;
}

export function showIndicator(app) {
  return true;
}
