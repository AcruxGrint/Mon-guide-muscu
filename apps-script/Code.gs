/**
 * Gym Library — passerelle sécurisée d'écriture vers Google Sheets.
 * À installer dans Apps Script lié au classeur. Aucun secret dans GitHub.
 */
const GL = {
  spreadsheetId: '1eEUcLvZMZbbOkU2mXMSbBu9srWR2u0kAgA979crL2zk',
  historyGid: 1423671138,
  maxRows: 40
};

function setupPersonalPassword() {
  // Remplace temporairement cette valeur par ton mot de passe (12 caractères minimum).
  // Après exécution réussie, remets la valeur ci-dessous à 'A_REMPLACER' et enregistre.
  const password = 'A_REMPLACER';
  if (!password || password === 'A_REMPLACER' || password.length < 12) {
    throw new Error('Modifie temporairement la constante password avec ton mot de passe (12 caractères minimum).');
  }
  const salt = Utilities.getUuid() + Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperties({
    GL_PASSWORD_SALT: salt,
    GL_PASSWORD_HASH: glHash_(password, salt),
    GL_FAILED_ATTEMPTS: '0',
    GL_LOCK_UNTIL: '0'
  });
  Logger.log('Mot de passe configuré. Le hash est enregistré dans les propriétés du script.');
}

function doPost(e) {
  let requestId = '';
  try {
    const payload = JSON.parse((e && e.parameter && e.parameter.payload) || '{}');
    const password = String((e && e.parameter && e.parameter.password) || '');
    requestId = String(payload.requestId || '');
    if (!/^[a-f0-9-]{30,40}$/i.test(requestId)) throw new Error('Identifiant de demande invalide.');

    const props = PropertiesService.getScriptProperties();
    const now = Date.now();
    if (now < Number(props.getProperty('GL_LOCK_UNTIL') || 0)) {
      glStatus_(requestId, { ok: false, message: 'Trop de tentatives. Réessaie dans 15 minutes.' });
      return glOutput_();
    }
    const salt = props.getProperty('GL_PASSWORD_SALT');
    const expected = props.getProperty('GL_PASSWORD_HASH');
    if (!salt || !expected) throw new Error('Mot de passe non configuré. Lance setupPersonalPassword dans Apps Script.');
    if (glHash_(password, salt) !== expected) {
      const failures = Number(props.getProperty('GL_FAILED_ATTEMPTS') || 0) + 1;
      props.setProperty('GL_FAILED_ATTEMPTS', String(failures >= 5 ? 0 : failures));
      if (failures >= 5) props.setProperty('GL_LOCK_UNTIL', String(now + 15 * 60 * 1000));
      glStatus_(requestId, { ok: false, message: 'Mot de passe incorrect.' });
      return glOutput_();
    }
    props.setProperties({ GL_FAILED_ATTEMPTS: '0', GL_LOCK_UNTIL: '0' });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (props.getProperty('GL_DONE_' + requestId)) {
        glStatus_(requestId, { ok: true, message: 'Séance déjà enregistrée : aucun doublon ajouté.' });
        return glOutput_();
      }
      const rows = Array.isArray(payload.rows) ? payload.rows : [];
      if (!rows.length || rows.length > GL.maxRows) throw new Error('Nombre d’exercices invalide.');
      glAppend_(payload, rows);
      props.setProperty('GL_DONE_' + requestId, '1');
      glStatus_(requestId, { ok: true, message: rows.length + ' exercice(s) ajouté(s) à l’historique.' });
    } finally { lock.releaseLock(); }
  } catch (err) {
    if (requestId) glStatus_(requestId, { ok: false, message: String(err && err.message || 'Erreur').slice(0, 220) });
  }
  return glOutput_();
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const id = String(p.id || '');
  const cb = String(p.callback || '');
  if (!/^[a-f0-9-]{30,40}$/i.test(id) || !/^[a-zA-Z_$][0-9a-zA-Z_$\.]{0,80}$/.test(cb))
    return ContentService.createTextOutput('/* invalid */').setMimeType(ContentService.MimeType.JAVASCRIPT);
  const raw = CacheService.getScriptCache().get('GL_STATUS_' + id);
  const result = raw ? JSON.parse(raw) : { pending: true };
  return ContentService.createTextOutput(cb + '(' + JSON.stringify(result) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function glAppend_(payload, rows) {
  const ss = SpreadsheetApp.openById(GL.spreadsheetId);
  const sheet = ss.getSheets().find(s => s.getSheetId() === GL.historyGid);
  if (!sheet) throw new Error('Onglet Historique introuvable.');
  const lastCol = sheet.getLastColumn();
  const heads = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(glKey_);
  const find = names => heads.findIndex(h => names.includes(h));
  const ix = {
    num: find(['n','numero','no']), date: find(['date']), session: find(['seance']),
    muscles: find(['muscles principaux','muscles']), equipment: find(['materiel']),
    image: find(['image']), exercise: find(['exercice']), sets: find(['sets','series']),
    weight: find(['poids','charge']), reps: find(['repetitions','reps']),
    notes: find(['notes']), volume: find(['volume kg','volume'])
  };
  if (ix.date < 0 || ix.session < 0 || ix.exercise < 0) throw new Error('Colonnes obligatoires manquantes dans Historique.');
  const lastRow = sheet.getLastRow();
  const nextNum = ix.num < 0 ? null : Number(sheet.getRange(Math.max(2, lastRow), ix.num + 1).getValue() || 0) + 1;
  const now = new Date();
  // Enregistrer une date civile uniquement, sans heure.
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const values = rows.map((r, i) => {
    const sets = glNum_(r.sets), weight = glNum_(r.weight), reps = glNum_(r.reps);
    const line = Array(lastCol).fill('');
    glPut_(line, ix.num, nextNum === null ? '' : nextNum);
    glPut_(line, ix.date, date);
    glPut_(line, ix.session, String(payload.sessionName || 'Séance').slice(0, 100));
    glPut_(line, ix.muscles, String(r.muscles || '').slice(0, 200));
    glPut_(line, ix.equipment, String(r.equipment || '').slice(0, 200));
    glPut_(line, ix.image, String(r.image || '').slice(0, 1000));
    glPut_(line, ix.exercise, String(r.exercise || '').slice(0, 200));
    glPut_(line, ix.sets, sets || '');
    glPut_(line, ix.weight, weight || '');
    glPut_(line, ix.reps, reps || '');
    glPut_(line, ix.notes, String(r.notes || '').slice(0, 1000));
    glPut_(line, ix.volume, sets * weight * reps || '');
    return line;
  });
  const start = lastRow + 1;
  sheet.getRange(start, 1, values.length, lastCol).setValues(values);
  sheet.getRange(start, ix.date + 1, values.length, 1).setNumberFormat('dd/MM/yyyy');
}
function glPut_(row, i, v) { if (i >= 0) row[i] = v; }
function glNum_(v) {
  if (v === '' || v === null || v === undefined) return 0;
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 10000) throw new Error('Valeur numérique invalide.');
  return n;
}
function glKey_(s) {
  return String(s || '').toLocaleLowerCase('fr').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
function glHash_(password, salt) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + password, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(bytes);
}
function glStatus_(id, value) {
  CacheService.getScriptCache().put('GL_STATUS_' + id, JSON.stringify(value), 900);
}
function glOutput_() {
  return ContentService.createTextOutput('ok').setMimeType(ContentService.MimeType.TEXT);
}
