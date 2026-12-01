import { questions } from "./questions.js";
import { previousTheory } from "./previous-theory.js";

// Change this ID when the question order or scoring rules change.
const assessmentId = "traffic-school-40-v3";
const previousId = "traffic-school-40-v2";
const theorySize = 20;
const previousQuestions = [...previousTheory, ...questions.slice(theorySize)];
const simulationEnd = 30;
const totalQuestions = 40;
const cookieName = "dung_hinh_player";
const tokenPattern = /^[a-f0-9]{64}$/;

export class ClientError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function verifyQuestions() {
  if (!Array.isArray(questions) || questions.length !== totalQuestions ||
      new Set(questions.map((question) => question.id)).size !== totalQuestions) {
    throw new Error("Expected 40 distinct assessment questions.");
  }
  for (const [index, question] of questions.entries()) {
    const needsScene = index >= theorySize && index < simulationEnd;
    const needsEvidence = index >= simulationEnd;
    const { evidence, post } = question;
    const hasEvidence = [post, evidence?.title, evidence?.text]
      .every((value) => typeof value === "string" && value.trim());
    if (![question.id, question.topic, question.prompt, question.explanation, question.article]
          .every((value) => typeof value === "string" && value.trim()) ||
        !Array.isArray(question.options) || question.options.length < 2 ||
        !question.options.every((value) => typeof value === "string" && value.trim()) ||
        !validChoice(index, question.answer) ||
        typeof question.source !== "string" || !question.source.startsWith("https://") ||
        (needsScene && (typeof question.scene !== "string" || !question.scene.trim())) ||
        (!needsScene && question.scene != null) ||
        (needsEvidence ? !hasEvidence : evidence != null || post != null)) {
      throw new Error(`Invalid assessment question ${question.id || index + 1}.`);
    }
  }
}

function validChoice(index, choice) {
  return Number.isInteger(choice) && choice >= 0 && choice < questions[index].options.length;
}

verifyQuestions();

function randomHex(length) {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)),
    (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function parsePlayer(header) {
  return /(?:^|;\s*)dung_hinh_player=([a-f0-9]{32})(?:;|$)/.exec(header ?? "")?.[1] ?? null;
}

export function playerCookie(id, secure) {
  return `${cookieName}=${id}; Max-Age=31536000; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

function readChoices(row) {
  const choices = JSON.parse(row.choices);
  if (!tokenPattern.test(row.token) || !Array.isArray(choices) || choices.length > totalQuestions ||
      choices.some((choice, index) => !validChoice(index, choice)) ||
      (choices.length === totalQuestions ? !Number.isFinite(Date.parse(row.completed_at)) : row.completed_at !== null)) {
    throw new Error("Invalid stored assessment attempt.");
  }
  return choices;
}

function sameToken(a, b) {
  let difference = 0;
  for (let index = 0; index < 64; index += 1) {
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return difference === 0;
}

function publicQuestion(question) {
  const { id, topic, prompt, options, scene = null, hard = false, post = null, evidence = null } = question;
  return { id, topic, prompt, options, scene, hard, post, evidence };
}

function answeredQuestion(question, choice) {
  const { id, prompt, options, answer, explanation, article, source, post = null, evidence = null } = question;
  return { id, prompt, options, choice, answer, explanation, article, source, post, evidence };
}

function grade(bank, choices, completedAt) {
  let theory = 0;
  let simulation = 0;
  let literacy = 0;
  const review = bank.map((question, index) => {
    const choice = choices[index];
    if (choice === question.answer) {
      if (index < theorySize) theory += 1;
      else if (index < simulationEnd) simulation += 1;
      else literacy += 1;
    }
    return answeredQuestion(question, choice);
  });
  return {
    score: theory + simulation + literacy,
    total: totalQuestions,
    theory,
    simulation,
    literacy,
    passed: theory >= 16 && simulation >= 8 && literacy >= 8,
    completedAt,
    review,
  };
}

function attemptView(row) {
  if (!row) return { attempt: null, question: null };
  const bank = row.assessment_id === previousId ? previousQuestions : questions;
  const choices = readChoices(row);
  const answered = choices.length;
  const completed = answered === totalQuestions;
  return {
    attempt: {
      token: row.token,
      answered,
      completed,
      previous: !completed && answered > 0 ? answeredQuestion(bank[answered - 1], choices[answered - 1]) : null,
      result: completed ? grade(bank, choices, row.completed_at) : null,
    },
    question: completed ? null : publicQuestion(bank[answered]),
  };
}

const queries = {
  get: `SELECT assessment_id, token, choices, completed_at FROM assessment_attempts
    WHERE player_id = ? AND assessment_id IN (?, ?) ORDER BY assessment_id DESC LIMIT 1`,
  add: "INSERT INTO assessment_attempts (assessment_id, player_id, token) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
  reset: `
    UPDATE assessment_attempts SET token = ?, choices = '[]', completed_at = NULL
    WHERE assessment_id = ? AND player_id = ? AND token = ? AND completed_at IS NOT NULL
  `,
  answer: `
    UPDATE assessment_attempts SET choices = ?, completed_at = ?
    WHERE assessment_id = ? AND player_id = ? AND token = ? AND choices = ?
  `,
};

function currentAttempt(store, player) {
  return player ? store.get(queries.get, player, assessmentId, previousId) : null;
}

async function status(store, player) {
  return attemptView(await currentAttempt(store, player));
}

async function start(store, player, { retry = false }) {
  if (typeof retry !== "boolean") throw new ClientError(400, "Yêu cầu làm lại không hợp lệ.");
  const id = player ?? randomHex(16);
  const row = await currentAttempt(store, id);
  if (!row || (retry && row.assessment_id === previousId && row.completed_at)) {
    await store.run(queries.add, assessmentId, id, randomHex(32));
  } else if (retry && readChoices(row).length === totalQuestions) {
    await store.run(queries.reset, randomHex(32), assessmentId, id, row.token);
  } else {
    return { id, view: attemptView(row) };
  }
  const view = await status(store, id);
  if (!view.attempt) throw new Error("Could not start an assessment attempt.");
  return { id, view };
}

async function answer(store, player, { token, index, choice }) {
  if (typeof token !== "string" || !tokenPattern.test(token) ||
      !Number.isInteger(index) || index < 0 || index >= totalQuestions || !validChoice(index, choice)) {
    throw new ClientError(400, "Đáp án không hợp lệ.");
  }
  let row = await currentAttempt(store, player);
  if (!row || !sameToken(row.token, token)) throw invalidAttempt();
  const choices = readChoices(row);
  if (index > choices.length) throw new ClientError(409, "Hãy hoàn thành từng câu theo thứ tự.");
  if (index === choices.length) {
    choices.push(choice);
    const saved = {
      choices: JSON.stringify(choices),
      completed_at: choices.length === totalQuestions ? new Date().toISOString() : null,
    };
    // Each question has one immutable answer, even when requests overlap.
    const changes = await store.run(queries.answer, saved.choices, saved.completed_at,
      row.assessment_id, player, token, row.choices);
    if (changes === 1) {
      row = { ...row, ...saved };
    } else {
      row = await currentAttempt(store, player);
      if (!row || !sameToken(row.token, token)) throw invalidAttempt();
    }
  }
  return attemptView(row);
}

function invalidAttempt() {
  return new ClientError(409, "Lượt làm bài đã thay đổi. Hãy tải lại trang.");
}

export const assessment = { status, start, answer };

export { assessmentId, previousId, attemptView, validChoice, randomHex, totalQuestions };
