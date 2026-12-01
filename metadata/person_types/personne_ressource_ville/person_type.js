/**
 * Logic for the 'personne_ressource_ville' person type: functions of its summary cards, computed offline on
 * the details view of each person (the target of app).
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
 *
 * A card's displayExpression returns a boolean; a field's value returns a string or a
 * number (null or '' hides the field). A sort predicate (sortPredicates, Sort menu of the
 * lists) returns a boolean or a number: true or a positive number ranks the row first
 * (numbers highest first), false or null leaves it in name order.
 */
