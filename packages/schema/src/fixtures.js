import fs from 'node:fs';
import { validateCourse } from './entities.js';

const KOALA_FIXTURE_URL = new URL('../fixtures/koala-sampler-course.json', import.meta.url);

/**
 * Loads and validates the committed Koala Sampler seed fixture as a fresh Course object.
 */
export function loadKoalaSamplerFixture() {
  const raw = fs.readFileSync(KOALA_FIXTURE_URL, 'utf8');
  return validateCourse(JSON.parse(raw));
}
