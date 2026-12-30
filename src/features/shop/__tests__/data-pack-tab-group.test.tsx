import React from 'react';
import { FlatList } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import type { Esim } from '@/components/ui/esim-item';
import { Button } from '@/components/ui/button';
import DataPackTabGroup from '../components/data-pack-tab-group';
import TabBar from '../components/tab-bar';

jest.mock('expo-router', () => ({ router: {} }));
jest.mock('@/hooks/use-bottom-inset', () => ({ useBottomInset: () => 0 }));
jest.mock('@/hooks/use-colors', () => ({ useColors: () => ({}) }));
jest.mock('@/components/ui/esim-item', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/ui/esim-item-skeleton', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/ui/button', () => ({ Button: () => null }));
jest.mock('@/components/themed-text', () => ({ ThemedText: () => null }));
jest.mock('@/components/themed-view', () => ({ ThemedView: ({ children }: { children: React.ReactNode }) => children }));

const plan = (catalogueId: string, planType: Esim['planType'], actualSellingPrice: number) =>
  ({ catalogueId, planType, actualSellingPrice }) as Esim;
const data = plan('data', 'DATA', 5);
const calls = plan('calls', 'DATA_CALLS_SMS', 9);
const cheapCalls = plan('cheap-calls', 'DATA_CALLS_SMS', 6);

let mockPlanType = 'ANY';
jest.mock('../shop-filters-context', () => ({ useShopFilters: () => ({ filters: { planType: mockPlanType } }) }));
beforeEach(() => {
  mockPlanType = 'ANY';
});

let view: TestRenderer.ReactTestRenderer;
// Stops the list's render timer, which would otherwise fire after the tests end.
afterEach(() => act(() => view.unmount()));

function setup(plans: Esim[], allPlans = plans) {
  act(() => {
    view = TestRenderer.create(<DataPackTabGroup plans={plans} allPlans={allPlans} />);
  });
  return {
    shown: () => view.root.findByType(FlatList).props.data.map((item: Esim) => item.catalogueId),
    tabs: () => view.root.findAllByType(TabBar),
    openTab: (type: string) => act(() => view.root.findByType(TabBar).props.jumpTo(type)),
    showMore: () => view.root.findAllByType(Button).filter((button) => button.props.children === 'Show more plans'),
    filterTo: (next: Esim[]) => act(() => view.update(<DataPackTabGroup plans={next} allPlans={allPlans} filtersActive />)),
  };
}

describe('DataPackTabGroup', () => {
  it('opens on call plans, cheapest first, with data plans on the other tab', () => {
    const list = setup([calls, data, cheapCalls]);
    expect(list.shown()).toEqual(['cheap-calls', 'calls']);
    list.openTab('DATA');
    expect(list.shown()).toEqual(['data']);
  });

  it('opens on data plans when a filter leaves no call plans, and keeps both tabs', () => {
    const list = setup([data], [data, calls]);
    expect(list.tabs()).toHaveLength(1);
    expect(list.shown()).toEqual(['data']);
    list.openTab('DATA_CALLS_SMS');
    expect(list.shown()).toEqual([]);
  });

  it('shows only the plan type chosen in the filters, without tabs', () => {
    mockPlanType = 'DATA';
    const list = setup([data], [data, calls]);
    expect(list.tabs()).toHaveLength(0);
    expect(list.shown()).toEqual(['data']);
  });

  it('shows 20 plans at a time, with the button only while more are left', () => {
    const list = setup(Array.from({ length: 45 }, (_, i) => plan(`p${i}`, 'DATA', i)));
    expect(list.shown()).toHaveLength(20);
    act(() => list.showMore()[0].props.onPress());
    expect(list.shown()).toHaveLength(40);
    act(() => list.showMore()[0].props.onPress());
    expect(list.shown()).toHaveLength(45);
    expect(list.showMore()).toHaveLength(0);
  });

  it('shows no button for exactly 20 plans', () => {
    const list = setup(Array.from({ length: 20 }, (_, i) => plan(`p${i}`, 'DATA', i)));
    expect(list.showMore()).toHaveLength(0);
  });

  it('goes back to the first 20 when a filter changes the plans, and hides the button when none match', () => {
    const plans = Array.from({ length: 45 }, (_, i) => plan(`p${i}`, 'DATA', i));
    const list = setup(plans);
    act(() => list.showMore()[0].props.onPress());
    list.filterTo(plans.slice(0, 30));
    expect(list.shown()).toHaveLength(20);
    list.filterTo([]);
    expect(list.shown()).toEqual([]);
    expect(list.showMore()).toHaveLength(0);
  });

  it('shows no tabs where only one plan type is sold', () => {
    const list = setup([data]);
    expect(list.tabs()).toHaveLength(0);
    expect(list.shown()).toEqual(['data']);
  });
});
