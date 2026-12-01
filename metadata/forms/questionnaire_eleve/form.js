/**
 * Logique du formulaire 'questionnaire_eleve' (Questionnaire élève).
 * showForm : le formulaire est proposé dans le menu "+" d'un élève.
 * onSave   : si l'enquêteur a coché « Réaliser maintenant un entretien individuel »,
 *            le guide d'entretien individuel s'ouvre aussitôt sur le même élève,
 *            pré-rempli avec son sexe, sa classe et son école.
 */

export function showForm(app) {
  return app.person?.personType === "eleve";
}

export function onSave(app) {
  const faireEntretien =
    app.currentForm.realiser_maintenant_un_entretien_individuel_avec_cet_eleve === "yes";
  if (!faireEntretien) return [];

  const ecole = app.lineage?.find((u) => u.levelName === "ecole") || null;

  return {
    type: "openForm",
    form: "guide_dentretien_individuel_eleve",
    inputs: {
      origine: "questionnaire_eleve",
      questionnaire_id: app.submission?.id ?? null,
      sexe: app.person?.attributes?.sexe ?? null,
      classe: app.person?.attributes?.classe ?? null,
      ecole_id: ecole?.id ?? app.person?.orgUnitId ?? null,
    },
  };
}
