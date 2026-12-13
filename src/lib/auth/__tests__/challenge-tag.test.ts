import { tagAuthChallenge } from '../challenge-tag';

// Same vector the auth server checks against: challenge bytes 0x00..0x1f.
const SERVER_CHALLENGE = 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8';
const TAGGED_CHALLENGE = '6FF1-zqAT0iMHqdGdINRUjVxLdJl4zMDh3wcWCW3lCk';

describe('tagAuthChallenge', () => {
  it('matches the auth server test vector', () => {
    expect(tagAuthChallenge(SERVER_CHALLENGE)).toBe(TAGGED_CHALLENGE);
  });

  it('never returns the raw challenge', () => {
    expect(tagAuthChallenge(SERVER_CHALLENGE)).not.toBe(SERVER_CHALLENGE);
  });
});
