/**
 * Logic file for the 'guide_dentretien_personne_ressource' form. Export functions here and reference them by
 * name in 'form.json' (form displayExpression, and the displayExpression, required,
 * validationExpression and calculationExpression of sections and fields).
 * Every function receives one argument, app (the same keys everywhere):
 *   app.person     the target person { id, personTypeId, personType, orgUnitId, attributes,
 *                  isPrimary (the primary subject of its place) }
 *   app.orgUnit    the target org unit { id, levelId, level, levelName, parentId, attributes,
 *                  primarySubjectId (its primary subject, one per place, or null) }
 *   app.member     the target member (a user assigned to a place) { id (user id), name,
 *                  username, orgUnitId, role (name), isPrimary, isActive }
 *                  (one of the three, the others null; all null when there is no target)
 *   app.currentUser  { id, username, name, role: { name, permissions }, orgUnitId } or null
 *   app.hasPermission(name)  true when the role of currentUser holds the permission (native,
 *                  create / edit / delete, or defined by the project); false without a user
 *   app.getReports(filter?)  every visible report, newest first, e.g.
 *       app.getReports({ form: 'child_registration' })          by form name or id
 *       app.getReports({ targetId: app.person.id })             the target only (app.orgUnit.id, app.member.id)
 *       app.getReports({ orgUnitId: id })                        an org unit and everything below it
 *       app.getReports({ from: '2026-01-01', to: '2026-02-01' }) a period (to is excluded)
 *     each report: r.form_id, r.target_id, r.target_kind ('person' | 'orgUnit' | 'member'),
 *     r.target_is_person, r.created_at, r.payload
 *     (form values are strings as entered: convert numbers with Number(...))
 *   app.find(table, [{ field, value }])  rows of persons, org_units, person_types,
 *     org_unit_levels, members, notifications (asynchronous: await it; not usable in a
 *     form field expression); a notification row: { id, name, payload (JSON text on the
 *     device), about_id, about_is_person, created_at }; a member row: { id, user_id,
 *     org_unit_id, role_id, name, username, is_primary, is_active }
 *   app.lineage    org units above the target, nearest first (a person or a member: its
 *                  org unit first), each { id, levelId, level, levelName, parentId, attributes };
 *                  synchronous, usable in form expressions (empty on the console)
 *   app.personsAt(orgUnitId)  persons of an org unit, synchronously (same shape as
 *                  app.person; empty on the console)
 *   app.membersAt(orgUnitId)  members (users assigned) of an org unit, the primary
 *                  contact first, each { id (user id), name, username, orgUnitId, role
 *                  (name), isPrimary, isActive } (same shape as app.member); synchronous
 *   app.getTasks(filter)  outcomes of the finished tasks, latest due date first:
 *     each { rule (name), outcome ('done_on_time' | 'done_late' | 'missed'), target_id,
 *     due_date, resolved_at, org_unit_path }; filter: { rule, outcome, orgUnitId,
 *     targetId, from, to } (on the due date), e.g. the share of follow-ups done on time
 *   app.utils      exports of the project utils
 *   app.now        current time of the app clock (epoch ms): the chosen day in deferred
 *                  collection on the mobile app; use it instead of new Date()
 *   app.inputs     in a form only: values handed by what opened it (the prefill of a task,
 *                  the inputs of an openForm save effect); {} from the add menu
 *   app.repeat     in a field of a repeated group entry only: { key, index (0 first),
 *                  number (index + 1), count, entry (its values), path ('women[1]'),
 *                  parent (the enclosing entry, or null) }; a repeated group holds an
 *                  array of entry objects under its key in app.currentForm and r.payload
 *   app.option     in the optionFilter of a select field only: the option being
 *                  checked { value, name, properties }; for a field that picks a person
 *                  or an org unit (selection): { value: id, name, properties: attributes,
 *                  person | orgUnit } (same shape as app.person / app.orgUnit); for a
 *                  field that picks a member: { value: user id, name, properties:
 *                  { username, role, orgUnitId, isPrimary, isActive }, member }
 * In a form, app.currentForm also holds the values being edited, by field key.
 *
 * Save effects: name a function in the form onSave of 'form.json' (e.g. "onSave") and
 * export it here. It runs on the device when a NEW report of this form is saved (never
 * on edit) and returns one effect or an array of effects, applied with the report:
 *   { type: 'createPerson', personType: 'child', attributes: { person_name: '...' },
 *     orgUnitId: id (default: the unit of the target), id: app.newId(), storeIn: 'child_id',
 *     primary: true (the new person becomes the primary subject of its place) }
 *   { type: 'updateAttributes', values: { ... }, targetId: id (default: the target) }
 *     on a place, values.primary_subject = id of one of its subjects (or null) sets
 *     (or removes) its primary subject; one per place, the last designation wins
 *   { type: 'createReport', form: 'visit_summary', payload: { ... }, targetId: id }
 *   { type: 'updateReport', reportId: id, values: { ... } }
 *   { type: 'notify', to: 'parent', name: 'nutrition_alert', payload: { ... },
 *     role: 'supervisor', about: { id }, notice: 'Alert received', open: 'nutrition_advice' }
 *   { type: 'openForm', form: 'child_evaluation', targetId: id, inputs: { ... } }
 * notify sends a notification to the members of another place: to = 'parent',
 * 'children', 'subtree', { level: 'district' } or { orgUnitId: id }, relative to the unit
 * of the user's assignment; role (optional) keeps only that role; about (default: the
 * target; the place of a targeted member) is the person or unit it concerns; the receiving device applies its task rules
 * (appliesTo 'notification', by name), shows notice in a banner, and opens the open form
 * pre-filled with the payload as app.inputs.
 * app.submission is the report being saved ({ id, form_id, target_id, target_kind,
 * target_is_person, created_at, payload }); app.newId() gives an id to link a created person to a later
 * effect; app.inputs holds the values handed by a task or an openForm effect. Values
 * never include files; an invalid effect is skipped and reported, the report is saved.
 * Every created person or report carries source_id and source_type (this report and
 * its form name) in its attributes or payload: the device writes them, never the script.
 * A repeated group (FormGroup.repeat) holds an array of entries under its key: loop
 * over app.currentForm.<group> to create one person per entry, and store each id in
 * the entry with storeIn: '<group>[<index>].<field>'.
 *
 * An information form (kind 'info' in form.json) shows its display fields and the
 * computed value of every other field (defaultValue or calculationExpression, e.g.
 * '(app) => app.person.attributes.last_weight' or app.inputs.message from a task), with
 * no input and one OK button; OK records a consultation report (the task that opened
 * it is resolved, onSave effects apply).
 */

// Decides whether the form is offered in the add menu of the selected person, org unit
// or member (app.person / app.orgUnit / app.member, the others are null). Return false
// for a form that is only opened by a task.
export function showForm(app) {
  return app.person?.personType === "personne_ressource_ville";
}

// Save effects (set onSave: "onSave" in form.json to enable them), e.g.:
// export function onSave(app) {
//   const childId = app.newId();
//   return [
//     { type: 'createPerson', personType: 'child', id: childId, storeIn: 'child_id',
//       attributes: { person_name: app.currentForm.child_name } },
//     { type: 'openForm', form: 'child_evaluation', targetId: childId },
//   ];
// }
// Alert the parent place (its members read the advice on reception):
// export function onSave(app) {
//   return { type: 'notify', to: 'parent', name: 'nutrition_alert',
//     payload: { message: app.currentForm.alert_message }, notice: 'Nutrition alert received',
//     open: 'nutrition_advice' };
// }
// With a repeated group 'women' (one person per entry, its id kept in the entry):
// export function onSave(app) {
//   return (app.currentForm.women ?? []).map((woman, i) => ({
//     type: 'createPerson', personType: 'adult', id: app.newId(), storeIn: `women[${i}].person_id`,
//     attributes: { person_name: woman.woman_name },
//   }));
// }
