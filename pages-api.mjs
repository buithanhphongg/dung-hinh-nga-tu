import { assessmentId, previousId, attemptView, validChoice, randomHex, totalQuestions } from './assessment.mjs';

// Project Pages sites can share an origin. Scope both stores to this site's directory.
const scope = new URL('./', import.meta.url).pathname;
export const profileKey = 'completion-name:' + scope;
let database;

function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('dung-hinh-nga-tu:' + scope, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('progress');
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); database = undefined; };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
    }).catch(error => { database = undefined; throw error; });
  }
  return database;
}

// Read, check and update the active attempt in a single transaction across browser tabs.
function changeAttempt(db, path, body) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('progress', path === 'assessment' ? 'readonly' : 'readwrite');
    const store = transaction.objectStore('progress');
    const request = store.get('active');
    let view;
    let failure;
    request.onsuccess = () => {
      try {
        let row = request.result;
        if (row && row.assessment_id !== assessmentId && row.assessment_id !== previousId) row = null;
        if (path === 'start' && (!row || (body?.retry === true && row.completed_at))) {
          row = { assessment_id: assessmentId, token: randomHex(32), choices: '[]', completed_at: null };
          store.put(row, 'active');
        } else if (path === 'answer') {
          const { token, index, choice } = body;
          if (!row || token !== row.token) throw new Error('Lượt làm bài đã thay đổi. Tải lại trang để tiếp tục.');
          const choices = JSON.parse(row.choices);
          if (!Number.isInteger(index) || index < 0 || index >= totalQuestions || !validChoice(index, choice)) {
            throw new Error('Đáp án không hợp lệ.');
          }
          if (index > choices.length) throw new Error('Hãy hoàn thành từng câu theo thứ tự.');
          if (index === choices.length) {
            choices.push(choice);
            row.choices = JSON.stringify(choices);
            if (choices.length === totalQuestions) row.completed_at = new Date().toISOString();
            store.put(row, 'active');
          }
        }
        view = attemptView(row);
      } catch (error) {
        failure = error;
        transaction.abort();
      }
    };
    transaction.oncomplete = () => resolve(view);
    transaction.onabort = () => reject(failure || transaction.error || new Error('Chưa lưu được tiến độ.'));
  });
}

export async function api(path, body) {
  let db;
  try {
    db = await openDatabase();
  } catch {
    throw new Error('Hãy cho phép trình duyệt lưu dữ liệu của trang để bắt đầu bài học.');
  }
  return changeAttempt(db, path, body);
}
