import { mountScene } from './scenes.mjs';

const sections = [
  { key: 'theory', label: 'Quy tắc trên đường đi học', total: 20 },
  { key: 'simulation', label: 'Đọc sa hình', total: 10 },
  { key: 'literacy', label: 'Kiểm chứng bài đăng', total: 10 },
];
const total = sections.reduce((sum, section) => sum + section.total, 0);
const main = document.getElementById('main');
const views = [...document.querySelectorAll('[data-view]')];
const play = document.getElementById('play');
const notice = document.getElementById('notice');
const pageTitle = document.title;
let pageEpoch = 0;
let certificate;
let student;

function cleanText(value) {
  return typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
}

function studentFor(token) {
  if (student?.token === token) return student;
  try {
    // Earlier certificates stored just the name and attempt token in this slot.
    const saved = JSON.parse(sessionStorage.getItem('completion-name'));
    if (saved?.token === token) {
      student = { token, name: cleanText(saved.name), className: cleanText(saved.className), school: cleanText(saved.school) };
      return student;
    }
  } catch { /* Using only memory also works when browser storage is unavailable. */ }
  return null;
}

function rememberStudent(token, details) {
  student = { token, ...details };
  try {
    sessionStorage.setItem('completion-name', JSON.stringify(student));
  } catch { /* The current page keeps the same details in memory. */ }
  return student;
}

const studentFields = [
  { key: 'name', id: 'student-name', label: 'Họ và tên', example: 'Nguyễn Minh An', limit: 72 },
  { key: 'className', id: 'student-class', label: 'Lớp', example: '10A1', limit: 36 },
  { key: 'school', id: 'student-school', label: 'Trường', example: 'Trường THPT Lam Sơn', limit: 150 },
];

function studentInputs() {
  return `<div class="student-fields">${studentFields.map(({ id, label, example, limit }) => `
    <label for="${id}">${label}
      <input id="${id}" name="${id}" type="text" maxlength="${limit}" placeholder="Ví dụ: ${example}" dir="auto" required>
    </label>`).join('')}</div>`;
}

function bindStudentForm(form, token, onSubmit) {
  const saved = studentFor(token);
  for (const field of studentFields) {
    const input = form.elements[field.id];
    input.value = saved?.[field.key] || '';
    input.oninput = () => input.setCustomValidity('');
  }
  form.onsubmit = event => {
    event.preventDefault();
    const skipping = event.submitter?.id === 'skip-profile';
    const details = {};
    for (const field of studentFields) {
      const input = form.elements[field.id];
      const value = cleanText(input.value);
      if (!value && !skipping) {
        input.setCustomValidity('Em hãy điền ' + field.label.toLocaleLowerCase('vi') + '.');
        input.reportValidity();
        return;
      }
      details[field.key] = value;
    }
    onSubmit(rememberStudent(token, details));
  };
}

function renderStudentEntry(attempt, question) {
  play.innerHTML = `<article class="panel result">
    <h1 id="profile-heading" tabindex="-1">Thông tin trên giấy chứng nhận</h1>
    <p class="detail">Điền thông tin một lần để dùng khi hoàn thành bài. Em có thể sửa lại trước khi in.</p>
    <form id="student-profile-form" autocomplete="off">
      ${studentInputs()}
      <div class="quiz-actions"><button class="button primary" type="submit">Bắt đầu làm bài →</button>
        <button class="button small" type="submit" id="skip-profile" formnovalidate>Điền sau</button></div>
      <p class="detail">Họ tên, lớp và trường chỉ được lưu trong tab này.</p>
    </form></article>`;
  bindStudentForm(play.querySelector('form'), attempt.token, () => renderQuestion(attempt, question));
  play.querySelector('#profile-heading').focus({ preventScroll: true });
}

function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function showNotice(message = '') {
  notice.textContent = message;
  notice.hidden = !message;
}

async function api(path, body) {
  const response = await fetch('/api/' + path, body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.status === 409) throw new Error('Lượt làm bài đã thay đổi. Tải lại trang để tiếp tục.');
  if (!response.ok) throw new Error('Chưa kết nối được với bài kiểm tra. Hãy thử lại.');
  return response.json();
}

function locateQuestion(index) {
  let offset = 0;
  for (const [phase, section] of sections.entries()) {
    if (index < offset + section.total) return { section, phase, position: index - offset + 1 };
    offset += section.total;
  }
}

function scoreRows(result) {
  return sections.map(({ key, label, total: count }) => `
    <div><dt>${label}</dt><dd>${escape(result[key])}/${count}</dd></div>`).join('');
}

function verificationCards({ post, evidence }) {
  if (!post) return '';
  return `
    <blockquote class="mock-post">
      <p class="eyebrow">Bài đăng giả lập</p><p>${escape(post)}</p>
    </blockquote>
    <details class="evidence" open>
      <summary>Dữ kiện để đối chiếu</summary>
      <p class="evidence-title">${escape(evidence.title)}</p>
      <p>${escape(evidence.text)}</p>
    </details>`;
}

function answerExplanation(item) {
  const source = typeof item.source === 'string' && item.source.startsWith('https://')
    ? `<a class="text-link" href="${escape(item.source)}" target="_blank" rel="noopener noreferrer">${escape(item.article || 'Xem nguồn')} ↗</a>`
    : '';
  return `<p>Em chọn <strong>${escape(item.options[item.choice])}</strong></p>
    <p>Đáp án <strong>${escape(item.options[item.answer])}</strong></p>
    <p>${escape(item.explanation)}</p>
    ${source}`;
}

function reviewRows(items) {
  return items.map((item, index) => {
    const correct = item.choice === item.answer;
    const { section } = locateQuestion(index);
    return `<details class="review-item" data-correct="${correct}">
      <summary><span class="review-state ${correct ? 'correct' : 'incorrect'}">${correct ? 'Đúng' : 'Sai'}</span>
      <span>Câu ${index + 1}. ${escape(item.prompt)}</span></summary>
      <div class="review-answer">
        <p class="eyebrow">${section.label}</p>
        ${verificationCards(item)}
        ${answerExplanation(item)}
      </div>
    </details>`;
  }).join('');
}

function renderResult(attempt) {
  const { result } = attempt;
  play.innerHTML = `
    <article class="panel result">
      <h1 tabindex="-1" id="result-heading">Em đã hoàn thành cả ba phần.</h1>
      <form id="certificate-form" autocomplete="off">
        <h2>Thông tin trên giấy chứng nhận</h2>
        <p class="detail">Kiểm tra họ tên, lớp và trường trước khi nhận giấy.</p>
        ${studentInputs()}
        <div class="quiz-actions">
          <button class="button primary" type="submit">Nhận giấy chứng nhận <span aria-hidden="true">→</span></button>
        </div>
      </form>
      <h2>Em trả lời đúng ${escape(result.score)}/${total} câu</h2>
      <dl class="score-grid">${scoreRows(result)}</dl>
      <div class="quiz-actions">
        <a class="text-link" href="#so-tay">Xem bảng tra nhanh ↗</a>
        <button type="button" class="button small" id="retry">Làm lại bài</button>
      </div>
    </article>
    <section class="panel review" aria-labelledby="review-title">
      <h2 id="review-title">Xem lại từng tình huống</h2>
      ${result.score < total ? `<p><label><input type="checkbox" id="review-missed"> Chỉ xem ${total - result.score} câu em trả lời sai</label></p>` : ''}
      ${reviewRows(result.review)}
    </section>`;
  play.querySelector('#result-heading').focus({ preventScroll: true });
  const missed = play.querySelector('#review-missed');
  if (missed) missed.onchange = () => {
    for (const row of play.querySelectorAll('.review-item[data-correct="true"]')) row.hidden = missed.checked;
  };
  play.querySelector('#retry').onclick = () => {
    certificate = undefined;
    enterQuiz(pageEpoch, true);
  };
  bindStudentForm(play.querySelector('#certificate-form'), attempt.token, details => {
    certificate = { ...details, result };
    location.hash = 'chung-nhan';
  });
}

function renderCertificate() {
  document.getElementById('certificate-name').textContent = certificate.name;
  document.getElementById('certificate-class').textContent = /^lớp\s/iu.test(certificate.className)
    ? certificate.className : 'Lớp ' + certificate.className;
  document.getElementById('certificate-school').textContent = certificate.school;
  document.getElementById('certificate-scores').innerHTML = sections.map(({ label, total: count }) =>
    `<div><dt>${label}</dt><dd>${count} câu</dd></div>`).join('');
  const day = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'long',
  }).format(new Date(certificate.result.completedAt));
  document.getElementById('certificate-date').textContent = 'Hoàn thành ngày ' + day;
  document.getElementById('certificate-title').focus({ preventScroll: true });
}

function renderQuestion(attempt, question) {
  if (attempt.completed) {
    renderResult(attempt);
    return;
  }
  const index = attempt.answered;
  const { section, phase, position } = locateQuestion(index);
  const options = question.options.map((option, value) => `
    <label class="choice"><input type="radio" name="choice" value="${value}">
      <span>${escape(option)}</span></label>`).join('');
  const depiction = question.scene ? `
    <figure class="quiz-visual">
      <figcaption class="art-label">Quan sát tình huống</figcaption>
      <div class="scene" id="question-scene"></div>
      ${question.scene === 'priority' ? `<div class="toggle" aria-label="Đổi tình huống">
        <button type="button" data-variant="equal" aria-pressed="true">A · Hai đường ngang nhau</button>
        <button type="button" data-variant="priority" aria-pressed="false">B · Xe em ở đường ưu tiên</button>
      </div>` : ''}
    </figure>` : '';
  play.innerHTML = `
    <div class="assessment ${question.scene ? '' : 'narrow'}">
      <div class="quiz-header"><a class="text-link" href="#thi">← Trang chính</a>
        <p class="detail">Câu ${index + 1} / ${total}</p></div>
      <div class="progress" role="progressbar" aria-label="Số câu đã trả lời" aria-valuenow="${index}" aria-valuemin="0" aria-valuemax="${total}">
        <span style="width:${index / total * 100}%"></span></div>
      ${attempt.previous ? `<details class="previous-answer">
        <summary>Câu ${index} vừa làm · Xem cách xử lý</summary>
        <div class="review-answer">
          <p>${escape(attempt.previous.prompt)}</p>
          ${answerExplanation(attempt.previous)}
        </div>
      </details>` : ''}
      <div class="${question.scene ? 'quiz-grid' : ''}">
        ${depiction}
        <article class="panel quiz-card">
          <p class="eyebrow">Phần ${phase + 1} · ${section.label} · ${position}/${section.total}</p>
          <h1 tabindex="-1" id="prompt">${escape(question.prompt)}</h1>
          ${verificationCards(question)}
          <form id="answer-form">
            <fieldset class="choices" aria-labelledby="prompt">${options}</fieldset>
            <div class="quiz-actions"><button type="submit" class="button primary" disabled>
              ${index === total - 1 ? 'Nộp bài' : 'Tiếp tục'} <span aria-hidden="true">→</span></button></div>
          </form>
        </article>
      </div>
    </div>`;
  const scene = document.getElementById('question-scene');
  if (scene) {
    mountScene(scene, question.scene, { variant: 'equal', questionId: question.id });
    const switches = [...play.querySelectorAll('[data-variant]')];
    for (const button of switches) button.onclick = () => {
      mountScene(scene, question.scene, { variant: button.dataset.variant, questionId: question.id });
      for (const item of switches) item.setAttribute('aria-pressed', String(item === button));
    };
  }
  document.getElementById('prompt').focus({ preventScroll: true });
  const form = document.getElementById('answer-form');
  const submit = form.querySelector('button');
  const fields = form.querySelector('fieldset');
  const epoch = pageEpoch;
  form.onchange = () => { submit.disabled = false; };
  form.onsubmit = async event => {
    event.preventDefault();
    const option = form.querySelector('input:checked');
    if (!option || submit.disabled) return;
    submit.disabled = fields.disabled = true;
    showNotice();
    try {
      const next = await api('answer', { token: attempt.token, index, choice: Number(option.value) });
      if (epoch !== pageEpoch) return;
      renderQuestion(next.attempt, next.question);
      window.scrollTo(0, 0);
    } catch (error) {
      if (epoch !== pageEpoch) return;
      showNotice(error.message);
      submit.disabled = fields.disabled = false;
      notice.scrollIntoView({ block: 'nearest' });
    }
  };
}

async function enterQuiz(epoch, retry = false) {
  play.setAttribute('aria-busy', 'true');
  play.innerHTML = '<p class="muted">Đang mở bài kiểm tra…</p>';
  showNotice();
  try {
    const { attempt, question } = await api('start', retry ? { retry: true } : {});
    if (epoch !== pageEpoch) return;
    if (attempt.answered === 0 && !studentFor(attempt.token)) renderStudentEntry(attempt, question);
    else renderQuestion(attempt, question);
    window.scrollTo(0, 0);
  } catch (error) {
    if (epoch !== pageEpoch) return;
    play.innerHTML = '<div class="panel result"><p>Chưa mở được bài kiểm tra.</p><button class="button" type="button">Thử lại</button></div>';
    play.querySelector('button').onclick = () => enterQuiz(epoch, retry);
    showNotice(error.message);
  } finally {
    if (epoch === pageEpoch) play.removeAttribute('aria-busy');
  }
}

async function route() {
  const epoch = ++pageEpoch;
  const target = location.hash.slice(1);
  const page = views.some(view => view.dataset.view === target) ? target : 'thi';
  if (page === 'chung-nhan' && !certificate) {
    try {
      const { attempt } = await api('assessment');
      if (epoch !== pageEpoch) return;
      if (attempt?.completed) {
        const saved = studentFor(attempt.token);
        if (saved?.name && saved.className && saved.school) certificate = { ...saved, result: attempt.result };
      }
    } catch { /* The result screen also supports reissuing the certificate. */ }
    if (epoch !== pageEpoch) return;
    if (!certificate) {
      location.replace('#lam-bai');
      return;
    }
  }
  showNotice();
  for (const view of views) view.hidden = view.dataset.view !== page;
  for (const tab of document.querySelectorAll('[data-route]')) {
    if (tab.dataset.route === page) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  document.title = page === 'chung-nhan' ? 'Giấy chứng nhận học tập' : pageTitle;
  window.scrollTo(0, 0);
  if (page === 'lam-bai') await enterQuiz(epoch);
  if (page === 'chung-nhan') renderCertificate();
  if (page === 'thi') {
    try {
      const { attempt } = await api('assessment');
      if (epoch !== pageEpoch) return;
      const label = attempt?.completed ? 'Về kết quả và nhận giấy' : attempt ? 'Tiếp tục từ câu ' + (attempt.answered + 1) : 'Vào bài học 40 câu';
      document.getElementById('start-link').innerHTML = label + ' <span aria-hidden="true">→</span>';
    } catch {
      // The start link stays available if the status request fails.
    }
  }
}

function setupPractice() {
  const scene = document.getElementById('hero-scene');
  const prompt = document.getElementById('demo-prompt');
  const sign = document.getElementById('demo-sign');
  const feedback = document.getElementById('demo-feedback');
  const variants = [...document.querySelectorAll('[data-demo-variant]')];
  const choices = [...document.querySelectorAll('[data-demo-choice]')];
  const examples = {
    equal: {
      prompt: 'Xe nào nhường ở ngã tư này?',
      sign: 'Biển tam giác vàng có dấu cộng đen, hai nét rộng bằng nhau. Biển báo trước nơi hai đường cùng cấp giao nhau.',
      answer: 'me',
      correct: 'Đúng rồi. Hai đường cùng cấp, ô tô đến từ bên phải. Em giảm tốc, nhường ô tô qua, nhìn lại các hướng rồi mới đi.',
      retry: 'Nhìn dấu cộng trên biển tam giác. Hai đường cùng cấp. Nếu ngồi trên xe em, ô tô đang đến từ phía nào?',
    },
    priority: {
      prompt: 'Đã đổi biển. Xe nào nhường?',
      sign: 'Biển hình thoi vàng viền trắng đánh dấu bắt đầu đường ưu tiên theo hướng em đi. Bên đường ô tô có biển STOP.',
      answer: 'car',
      correct: 'Đúng rồi. Em ở trên đường ưu tiên. Ô tô phải dừng và nhường. Em vẫn giảm tốc, quan sát và chỉ đi khi thấy an toàn.',
      retry: 'Biển hình thoi vàng nằm bên đường em đi. Phía ô tô có biển STOP. Xe nào đang đi trên đường ưu tiên?',
    },
  };
  let variant;
  function draw(playback) {
    mountScene(scene, 'priority', { variant, practice: true, playback, animate: playback });
  }
  function selectVariant(next) {
    variant = next;
    const example = examples[variant];
    for (const button of variants) button.setAttribute('aria-pressed', String(button.dataset.demoVariant === variant));
    for (const button of choices) button.setAttribute('aria-pressed', 'false');
    feedback.textContent = '';
    prompt.textContent = example.prompt;
    sign.textContent = example.sign;
    sign.closest('details').open = false;
    draw(false);
  }
  for (const button of variants) button.onclick = () => selectVariant(button.dataset.demoVariant);
  for (const button of choices) button.onclick = () => {
    const choice = button.dataset.demoChoice;
    const example = examples[variant];
    const correct = choice === example.answer;
    for (const item of choices) item.setAttribute('aria-pressed', String(item === button));
    feedback.dataset.correct = String(correct);
    feedback.textContent = correct ? example.correct : choice === 'unsafe'
      ? 'Khoan đi. Hai hướng xe sẽ cắt nhau. Giảm tốc, nhìn cả hai phía rồi chọn xe cần nhường.' : example.retry;
    draw(correct);
  };
  selectVariant('equal');
}

setupPractice();
document.querySelector('.skip').onclick = event => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
};
document.getElementById('print-guide').onclick = () => window.print();
document.getElementById('print-certificate').onclick = () => window.print();
window.addEventListener('hashchange', route);
await route();
