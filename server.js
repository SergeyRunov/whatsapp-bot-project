const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const CONFIG_DIR = path.join(__dirname, 'config');
const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(__dirname, 'uploads');

for (const dir of [DATA_DIR, UPLOAD_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const formConfig = JSON.parse(fs.readFileSync(path.join(CONFIG_DIR, 'residenceForm.json'), 'utf8'));
const messages = JSON.parse(fs.readFileSync(path.join(CONFIG_DIR, 'messages.json'), 'utf8'));

const upload = multer({
  dest: UPLOAD_DIR,
  limits: { fileSize: 15 * 1024 * 1024 }
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

function isQuestionActive(question, answers) {
  if (!question.conditions || question.conditions.length === 0) return true;
  return question.conditions.every((c) => {
    if (c.op === 'equals') return String(answers[c.question_id] || '') === String(c.value);
    return true;
  });
}

function validateQuestion(question, value, filesMap) {
  if (question.type === 'file') {
    if (question.required && !filesMap[question.id]) return 'Brak wymaganego pliku';
    return null;
  }

  if (question.required) {
    if (value === undefined || value === null || String(value).trim() === '') return 'Pole wymagane';
  }

  if (value === undefined || value === null || String(value).trim() === '') return null;

  const v = question.validation || {};
  const str = String(value).trim();

  if (v.min_len && str.length < v.min_len) return `Minimum ${v.min_len} znaki`;
  if (v.regex) {
    const re = new RegExp(v.regex);
    if (!re.test(str)) return 'Nieprawidłowy format';
  }
  if (question.type === 'email') {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(str)) return 'Nieprawidłowy email';
  }
  if (question.type === 'number') {
    const num = Number(value);
    if (Number.isNaN(num)) return 'Musi być liczbą';
    if (v.min !== undefined && num < v.min) return `Minimum ${v.min}`;
  }
  if (question.type === 'checkbox') {
    const truthy = value === 'on' || value === true || value === 'true';
    if (question.required && !truthy) return 'To pole musi być zaznaczone';
  }
  return null;
}

function validateSubmission(config, body, files) {
  const missingFields = [];
  const answers = { ...body };
  const filesMap = {};
  for (const f of files || []) filesMap[f.fieldname] = f;

  for (const step of config.steps) {
    for (const question of step.questions) {
      if (!isQuestionActive(question, answers)) continue;
      const err = validateQuestion(question, body[question.id], filesMap);
      if (err) {
        missingFields.push({ id: question.id, label: question.label, error: err });
      }
    }
  }
  return missingFields;
}

function saveSubmission(payload) {
  const id = `app_${Date.now()}`;
  fs.writeFileSync(path.join(DATA_DIR, `${id}.json`), JSON.stringify(payload, null, 2), 'utf8');
  return id;
}

app.get('/', (req, res) => {
  res.redirect('/form');
});

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.get('/form-config', (req, res) => {
  res.json(formConfig);
});

app.get('/messages-config', (req, res) => {
  res.json(messages);
});

app.get('/form', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const uploadFields = [];
for (const step of formConfig.steps) {
  for (const q of step.questions) {
    if (q.type === 'file') uploadFields.push({ name: q.id, maxCount: 1 });
  }
}

app.post('/submit', upload.fields(uploadFields), (req, res) => {
  const files = Object.values(req.files || {}).flat();
  const missingFields = validateSubmission(formConfig, req.body, files);

  const uploadedFiles = files.map((f) => ({
    field: f.fieldname,
    originalName: f.originalname,
    storedName: f.filename,
    path: `/uploads/${f.filename}`,
    mimeType: f.mimetype,
    size: f.size
  }));

  const status = missingFields.length ? 'INCOMPLETE' : 'APPROVED_FOR_PAYMENT';
  const price = 1200;

  const payload = {
    createdAt: new Date().toISOString(),
    status,
    approved_price_pln: price,
    answers: req.body,
    files: uploadedFiles,
    missingFields
  };

  const applicationId = saveSubmission(payload);

  res.json({
    applicationId,
    status,
    approved_price_pln: price,
    missingFields,
    whatsappMessage: status === 'APPROVED_FOR_PAYMENT'
      ? messages.APPROVED_FOR_PAYMENT.text.replace('{{price}}', String(price))
      : messages.INCOMPLETE.text
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
