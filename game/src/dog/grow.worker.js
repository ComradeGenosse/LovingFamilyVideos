// Grows one dog's coat beside the game. The files are handed over by the page, because a worker may not fetch them everywhere (inside Claude it may not).
import { growDog, transfers } from './grow.js';
onmessage = async ({ data: { dog, wasm, share } }) => { try { const d = await growDog(dog, wasm, { share }); postMessage({ done: d }, transfers(d)); } catch (e) { postMessage({ error: String(e.stack || e) }); } };
