import { contentFrame } from '../use-content-width';
import { MAX_CONTENT_WIDTH } from '@/lib/constants/layout';

const NO_INSETS = { left: 0, right: 0 };

describe('contentFrame', () => {
  it('fills a phone', () => {
    expect(contentFrame(393, NO_INSETS)).toEqual({ left: 0, width: 393 });
  });

  it('caps and centres on a tablet', () => {
    expect(contentFrame(1000, NO_INSETS)).toEqual({ left: 180, width: MAX_CONTENT_WIDTH });
  });

  it('centres on the whole window when a side inset leaves room', () => {
    // iPhone Duo unfolded, camera column on the right.
    expect(contentFrame(1000, { left: 0, right: 84 })).toEqual({ left: 180, width: MAX_CONTENT_WIDTH });
  });

  it('moves off centre only as far as needed to clear the inset', () => {
    expect(contentFrame(800, { left: 0, right: 84 })).toEqual({ left: 76, width: MAX_CONTENT_WIDTH });
  });

  it('fills the safe area on a screen too narrow to centre', () => {
    // iPhone Duo outer screen.
    expect(contentFrame(466, { left: 0, right: 84 })).toEqual({ left: 0, width: 382 });
  });
});
