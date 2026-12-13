import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { LIGHT_TOKENS } from '@/theme/colors';
import { Button, ButtonRow, type ButtonSize } from '../button';

jest.mock('@/providers/theme-context', () => ({ useTheme: () => ({ isDark: false }) }));

function render(element: React.ReactElement): ReactTestRenderer {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(element);
  });
  return renderer;
}

const touchable = (renderer: ReactTestRenderer) => renderer.root.findByType(TouchableOpacity);
const touchableStyle = (renderer: ReactTestRenderer) => StyleSheet.flatten(touchable(renderer).props.style);

describe('Button', () => {
  it.each<[ButtonSize, number]>([
    ['large', 52],
    ['medium', 40],
    ['small', 32],
  ])('a %s button is %ipx high and a full capsule', (size, height) => {
    const style = touchableStyle(render(<Button size={size}>Pay</Button>));
    expect(style.height).toBe(height);
    expect(style.borderRadius).toBe(height / 2);
  });

  it('fills the width only when large', () => {
    expect(touchableStyle(render(<Button>Pay</Button>)).alignSelf).toBe('stretch');
    expect(touchableStyle(render(<Button size="medium">Pay</Button>)).alignSelf).toBe('center');
  });

  it('colours each variant from the theme', () => {
    expect(touchableStyle(render(<Button>Pay</Button>)).backgroundColor).toBe(LIGHT_TOKENS.ctaBackground);
    expect(touchableStyle(render(<Button variant="outlined">Pay</Button>)).backgroundColor).toBe('transparent');
    expect(touchableStyle(render(<Button variant="danger">Delete</Button>)).backgroundColor).toBe(LIGHT_TOKENS.destructive);
    const dangerOutline = touchableStyle(render(<Button variant="danger-outline">Delete</Button>));
    expect(dangerOutline.backgroundColor).toBe('transparent');
    expect(dangerOutline.borderColor).toBe(LIGHT_TOKENS.destructive);
    expect(touchableStyle(render(<Button variant="commit">Pay</Button>)).backgroundColor).toBe(LIGHT_TOKENS.commitButton);
  });

  it('outlines in the card text colour on a card, and in the button colour elsewhere', () => {
    expect(touchableStyle(render(<Button variant="outlined">Details</Button>)).borderColor).toBe(LIGHT_TOKENS.ctaBackground);
    expect(touchableStyle(render(<Button variant="outlined" onCard>Details</Button>)).borderColor)
      .toBe(LIGHT_TOKENS.cardForeground);
  });

  it('shows a spinner and blocks presses while loading', () => {
    const onPress = jest.fn();
    const renderer = render(<Button loading onPress={onPress}>Pay</Button>);
    expect(renderer.root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(touchable(renderer).props.disabled).toBe(true);
    expect(renderer.root.findByType(Text).props.children).toBe('Pay');
  });

  it('ButtonRow shares the width equally and skips a button left out by a condition', () => {
    const showSettings = false;
    const renderer = render(
      <ButtonRow>
        {showSettings && <Button variant="outlined">Open Settings</Button>}
        <Button>Done</Button>
        <Button variant="outlined">Cancel</Button>
      </ButtonRow>,
    );
    const slots = renderer.root.findAll((node) => StyleSheet.flatten(node.props.style)?.flex === 1 && node.type === View);
    expect(slots).toHaveLength(2);
  });

  it('blocks presses and turns grey when disabled', () => {
    const renderer = render(<Button disabled onPress={jest.fn()}>Pay</Button>);
    expect(touchable(renderer).props.disabled).toBe(true);
    expect(touchableStyle(renderer).opacity).toBeUndefined();
    expect(touchableStyle(renderer).backgroundColor).toBe(LIGHT_TOKENS.disabledBackground);
  });
});
