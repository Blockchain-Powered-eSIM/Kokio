import React from 'react';
import { FlatList } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import type { Esim } from '@/components/ui/esim-item';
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

function setup(plans: Esim[], allPlans = plans) {
  let view!: TestRenderer.ReactTestRenderer;
  act(() => {
    view = TestRenderer.create(<DataPackTabGroup plans={plans} allPlans={allPlans} />);
  });
  return {
    shown: () => view.root.findByType(FlatList).props.data.map((item: Esim) => item.catalogueId),
    tabs: () => view.root.findAllByType(TabBar),
    openTab: (type: string) => act(() => view.root.findByType(TabBar).props.jumpTo(type)),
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

  it('shows no tabs where only one plan type is sold', () => {
    const list = setup([data]);
    expect(list.tabs()).toHaveLength(0);
    expect(list.shown()).toEqual(['data']);
  });
});
