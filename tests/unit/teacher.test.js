import { describe, expect, test } from 'vitest';
import { blocksFromText } from '../../src/docs/text.js';
import { guessKind } from '../../src/teacher/kinds.js';
import { aboutThisPage, closest, goesBeyond } from '../../src/teacher/panel.js';
import { needsMore, pageText } from '../../src/teacher/teacher.js';
import { unitsFromBlocks } from '../../src/text/units.js';

const page = (text) => unitsFromBlocks(blocksFromText(text));

describe('the kind of book', () => {
  test.each([
    ['story', '“Who is there?” she asked. He turned and looked at her. “It is only me,” he said, and she smiled as they walked to the door together.'],
    ['poem', 'Tyger Tyger, burning bright,\nIn the forests of the night;\nWhat immortal hand or eye,\nCould frame thy fearful symmetry?\n\nIn what distant deeps or skies,\nBurnt the fire of thine eyes?\nOn what wings dare he aspire?\nWhat the hand, dare seize the fire?'],
    ['play', 'ACT I. SCENE II.\n\nROMEO. It is the east.\n\nJULIET. O Romeo, wherefore art thou Romeo?\n\nROMEO. Shall I hear more, or shall I speak at this?'],
    ['textbook', 'Definition 2.1. The derivative of a function measures change. See Figure 3 and the equation below. Example: calculate the derivative of this function. Exercises follow at the end of the chapter.'],
    ['advice', 'You can build wealth if you buy assets first. Most people spend their income on liabilities and stay in debt. Change your money habits and your life will change.'],
    ['article', 'The city council voted on Tuesday to close the bridge, officials said. Repairs will cost 3 million pounds, according to a report by the government.'],
    ['other', 'Wash at thirty degrees. Do not bleach. Dry flat, away from sunlight and radiators, and iron on the wrong side with a cool iron if you need to do so at all.'],
  ])('%s', (kind, text) => expect(guessKind([page(text)])).toBe(kind));
});

describe('answers', () => {
  const passage = 'You will not be paid 10 cents per hour. The boys worked for Mike’s father on Saturdays.';
  test('a guess is noticed', () => {
    expect(goesBeyond('Rich dad paid the boys $25 per hour.', 'What did he pay?', passage)).toBe(true);
    expect(goesBeyond('Mike’s father works as a banker.', 'What does Mike’s father do?', passage)).toBe(true);
    expect(goesBeyond('The mayor of London is John Snow.', 'Who is the mayor?', passage)).toBe(true);
  });
  test('an answer from the book is left alone', () => {
    expect(goesBeyond('He paid them 10 cents per hour.', 'What did he pay?', passage)).toBe(false);
    expect(goesBeyond('The passage does not say who the mayor is.', 'Who is the mayor?', passage)).toBe(false);
  });
  test('quotes the sentence closest to the question', () => {
    expect(closest(passage, 'When did the boys work?')).toBe('The boys worked for Mike’s father on Saturdays.');
  });
  test('knows a follow-up and a question about this page', () => {
    expect(needsMore('Why?')).toBe(true);
    expect(needsMore('Can you give an example?')).toBe(true);
    expect(needsMore('Who is the mayor?')).toBe(false);
    expect(aboutThisPage('What does this poem mean?')).toBe(true);
    expect(aboutThisPage('What does Juliet want?')).toBe(false);
  });
  test('a play keeps names with their lines', () => {
    expect(pageText(page('ACT I. SCENE II.\n\nROMEO. It is the east.\n\nJULIET. O Romeo!'))).toBe('ACT I. SCENE II.\n\nROMEO: It is the east.\n\nJULIET: O Romeo!');
  });
});
