import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, FlatList, LayoutAnimation, RefreshControl, ScrollView, Text, View } from "react-native";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useThemeColor } from "@/hooks/use-theme-color";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { ESimDocument } from "@/lib/api/bff/esim";
import type { CatalogueResponse } from "@/lib/api/bff/catalogue";
import { CATALOGUE_KEY, ESIM_USAGE_ALL_KEY, ESIM_USAGE_KEY } from "@/lib/query-keys";
import { useCooldownRefresh } from "@/hooks/use-cooldown-refresh";
import { getServiceRegionsSnapshot } from "@/lib/bootstrap/app-bootstrap";
import { displayItemForLabel, displayItemForPlanId } from "@/features/esim/esim-display";
import { openInstallation } from "@/features/esim/esim-install";
import { useBuyAgain } from "@/features/esim/hooks/use-buy-again";
import { useEsims } from "@/features/esim/hooks/use-esims";
import { cancelOrder } from "@/lib/api/bff/order";
import { BffError, formatBffError, resolveBffErrorMessage } from "@/lib/api/bff/errors";
import { logger } from "@/lib/logger";
import { isTopupOrder } from "./order-status";
import { createStyles } from "./orders-styles";
import { useOrders } from "./hooks/use-orders";
import { usePendingOrders } from "./hooks/use-pending-orders";
import type { PendingOrderRecord } from "./hooks/use-pending-orders";
import type { EnrichedOrder } from "./enriched-order";
import PurchaseDetailsSheet from "./components/purchase-details-sheet";
import { CancelOrderConfirmModal } from "./components/cancel-order-confirm-modal";
import { OrderCard } from "./components/order-card";
import { PendingOrderCard } from "./components/pending-order-card";

const MAX_SCROLL_RETRIES = 10;
const SCROLL_RETRY_MS = 100;

// Key used for FlatList and expand/collapse tracking.
const getOrderKey = (item: EnrichedOrder): string =>
  item.idempotencyKey ?? item.orderId ?? "";

// Every plan the shop has loaded so far.
const loadedPlans = (queryClient: QueryClient) =>
  queryClient
    .getQueriesData<CatalogueResponse>({ queryKey: [CATALOGUE_KEY] })
    .flatMap(([, data]) => data?.plans ?? []);

export default function OrdersScreen() {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const bg = useThemeColor({}, "background");
  const queryClient = useQueryClient();
  const { buyAgain, loadingKey } = useBuyAgain();
  const { expandOrderId } = useLocalSearchParams<{ expandOrderId?: string }>();

  // Tabs stay mounted, so poll for new eSIM wallets only while this screen is in view.
  const [isFocused, setIsFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, []),
  );
  const { esims, isLoading: esimsLoading, refetch: refetchEsims } = useEsims({ pollWalletSetup: isFocused });
  const {
    orders, isLoading: ordersLoading, refetch: refetchOrders, hasMore, isLoadingMore, loadMore,
  } = useOrders();
  const { pendingOrders, refetch: refetchPendingOrders, dismiss: dismissPendingOrder } = usePendingOrders();

  const isLoading = esimsLoading || ordersLoading;

  const refreshOrders = useCallback(
    () =>
      Promise.all([
        refetchEsims(),
        refetchOrders(),
        refetchPendingOrders(),
        queryClient.invalidateQueries({ queryKey: [ESIM_USAGE_KEY] }),
        queryClient.invalidateQueries({ queryKey: [ESIM_USAGE_ALL_KEY] }),
      ]),
    [refetchEsims, refetchOrders, refetchPendingOrders, queryClient],
  );
  const { refreshing, onRefresh: handleRefresh } = useCooldownRefresh(refreshOrders);

  // Self-healing: once the server's terminal list catches up with a
  // client-tracked pending order, the local entry is redundant — drop it.
  useEffect(() => {
    if (pendingOrders.length === 0 || orders.length === 0) return;
    const terminalKeys = new Set(orders.map((o) => o.idempotencyKey).filter(Boolean));
    pendingOrders
      .filter((p) => terminalKeys.has(p.correlationId))
      .forEach((p) => dismissPendingOrder(p.correlationId));
  }, [pendingOrders, orders, dismissPendingOrder]);

  // Join orders with their matching ESimDocument by eSimRef.
  const enrichedOrders = useMemo<EnrichedOrder[]>(() => {
    const esimMap = new Map<string, ESimDocument>(esims.map((e) => [e.eSimRef, e]));
    const catalogue = loadedPlans(queryClient);
    return orders.map((order) => {
      const esim = order.eSimRef ? esimMap.get(order.eSimRef) : undefined;
      return { ...order, esim, orderedPlan: esim ? undefined : displayItemForPlanId(order.planId, esims, catalogue) };
    });
  }, [orders, esims, queryClient]);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const toggleExpanded = (key: string) => {
    // Animates the opening card growing and the previous one shrinking.
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId((prev) => (prev === key ? null : key));
  };

  // One sheet for the whole list. The last order is kept after closing so the slide-out animation still has content.
  const [details, setDetails] = useState<{ order: EnrichedOrder; lpa: string | null } | null>(null);
  const [detailsVisible, setDetailsVisible] = useState(false);

  // Default: the order or eSIM targeted via expandOrderId (e.g. tapped from
  // Home) if present, otherwise the top-most order — open until the user
  // selects a different one. Settled once per arrival at this tab, so a later
  // refresh neither moves the list nor reopens a card the user closed.
  // An eSIM opens its original purchase, not one of its top-ups.
  const listRef = useRef<FlatList<EnrichedOrder>>(null);
  const scrollRetriesRef = useRef(0);
  const arrivalSettledRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      arrivalSettledRef.current = false;
    }, []),
  );
  useFocusEffect(
    useCallback(() => {
      if (arrivalSettledRef.current || isLoading || enrichedOrders.length === 0) return;
      const matched = expandOrderId
        ? enrichedOrders.find(
            (o) =>
              o.idempotencyKey === expandOrderId ||
              o.orderId        === expandOrderId ||
              (o.eSimRef === expandOrderId && !isTopupOrder(o)),
          ) ?? (hasMore ? undefined : enrichedOrders.find((o) => o.eSimRef === expandOrderId))
        : undefined;
      // The target may be an older order that is not loaded yet.
      if (expandOrderId && !matched && hasMore) {
        loadMore();
        return;
      }
      setExpandedId(getOrderKey(matched ?? enrichedOrders[0]));
      // A target missing from the list may be a new order the next refresh brings in.
      arrivalSettledRef.current = !expandOrderId || !!matched;
      if (!matched) return;
      scrollRetriesRef.current = 0;
      const index = enrichedOrders.indexOf(matched);
      // After the card has opened, so its final position is used.
      requestAnimationFrame(() => listRef.current?.scrollToIndex({ index, animated: true }));
    }, [expandOrderId, enrichedOrders, hasMore, isLoading, loadMore]),
  );

  // Cards differ in height, so one that is not rendered yet is approached by estimate and tried again.
  const handleScrollToIndexFailed = useCallback(
    ({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
      if (scrollRetriesRef.current >= MAX_SCROLL_RETRIES) return;
      scrollRetriesRef.current += 1;
      listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
      setTimeout(() => listRef.current?.scrollToIndex({ index, animated: true }), SCROLL_RETRY_MS);
    },
    [],
  );

  const [cancelTarget, setCancelTarget] = useState<PendingOrderRecord | null>(null);
  const [cancelMode, setCancelMode] = useState<"confirm" | "notCancellable">("confirm");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const cancelInFlightRef = useRef(false);

  const closeCancelModal = useCallback(() => {
    setCancelTarget(null);
    setCancelMode("confirm");
    setCancelError(null);
  }, []);

  const openCancelModal = useCallback((record: PendingOrderRecord) => {
    setCancelMode("confirm");
    setCancelError(null);
    setCancelTarget(record);
  }, []);

  const handleConfirmCancel = useCallback(async () => {
    if (!cancelTarget) return;
    if (cancelInFlightRef.current) return;
    cancelInFlightRef.current = true;
    const { correlationId } = cancelTarget;
    setCancelLoading(true);
    setCancelError(null);
    try {
      await cancelOrder(correlationId);
      dismissPendingOrder(correlationId);
      closeCancelModal();
    } catch (err) {
      if (err instanceof BffError && err.httpStatus === 404 && err.code === "ORDER_NOT_FOUND") {
        dismissPendingOrder(correlationId);
        closeCancelModal();
      } else if (err instanceof BffError && err.httpStatus === 409 && err.code === "ORDER_NOT_CANCELLABLE") {
        setCancelMode("notCancellable");
      } else {
        logger.debug("ORDER_CANCEL_FAILED", { code: err instanceof BffError ? err.code : undefined });
        setCancelError(formatBffError(err));
      }
    } finally {
      cancelInFlightRef.current = false;
      setCancelLoading(false);
    }
  }, [cancelTarget, dismissPendingOrder, closeCancelModal]);

  const handleHideCancelTarget = useCallback(() => {
    if (cancelTarget) dismissPendingOrder(cancelTarget.correlationId);
    closeCancelModal();
  }, [cancelTarget, dismissPendingOrder, closeCancelModal]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={["bottom"]}>
      <ThemedView style={styles.container}>
        {isLoading ? (
          <ThemedText style={styles.emptyText}>Loading orders…</ThemedText>
        ) : enrichedOrders.length === 0 && pendingOrders.length === 0 ? (
          <ScrollView
            contentContainerStyle={{ flexGrow: 1 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.text}
              />
            }
          >
            <ThemedText style={styles.emptyText}>No orders yet.</ThemedText>
            <Text style={[styles.refreshHint, !isDark && { color: colors.text }]}>Swipe down to refresh</Text>
          </ScrollView>
        ) : (
          <FlatList
            ref={listRef}
            onScrollToIndexFailed={handleScrollToIndexFailed}
            data={enrichedOrders}
            keyExtractor={getOrderKey}
            renderItem={({ item }) => (
              <OrderCard
                order={item}
                onInstall={openInstallation}
                onBuyAgain={(plan) => buyAgain(plan, getOrderKey(item))}
                isBuyAgainLoading={loadingKey === getOrderKey(item)}
                isExpanded={expandedId === getOrderKey(item)}
                onToggle={() => toggleExpanded(getOrderKey(item))}
                onShowDetails={(lpa) => {
                  setDetails({ order: item, lpa });
                  setDetailsVisible(true);
                }}
              />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 16 }}
            ListHeaderComponent={
              pendingOrders.length > 0 ? (
                <View>
                  <Text style={[styles.sectionHeader, { color: isDark ? colors.inactive : colors.text }]}>
                    Processing
                  </Text>
                  {pendingOrders.map((record) => (
                    <PendingOrderCard
                      key={record.correlationId}
                      record={record}
                      plan={
                        record.plan ??
                        loadedPlans(queryClient).find((plan) => plan.catalogueId === record.catalogueId) ??
                        displayItemForLabel(record.planLabel, getServiceRegionsSnapshot()?.countries ?? [])
                      }
                      isExpanded={expandedId === record.correlationId}
                      onToggle={() => toggleExpanded(record.correlationId)}
                      onDismiss={() => openCancelModal(record)}
                    />
                  ))}
                  {enrichedOrders.length > 0 ? (
                    <Text
                      style={[
                        styles.sectionHeader,
                        styles.historyHeader,
                        { color: isDark ? colors.inactive : colors.text },
                      ]}
                    >
                      History
                    </Text>
                  ) : null}
                </View>
              ) : undefined
            }
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              isLoadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color={colors.text} /> : undefined
            }
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.text}
              />
            }
          />
        )}
      </ThemedView>
      {details ? (
        <PurchaseDetailsSheet
          visible={detailsVisible}
          onClose={() => setDetailsVisible(false)}
          order={details.order}
          lpa={details.lpa}
        />
      ) : null}
      <CancelOrderConfirmModal
        visible={cancelTarget !== null}
        mode={cancelMode}
        loading={cancelLoading}
        errorMessage={cancelError}
        notCancellableMessage={resolveBffErrorMessage("ORDER_NOT_CANCELLABLE", 409)}
        onKeep={closeCancelModal}
        onConfirm={handleConfirmCancel}
        onHide={handleHideCancelTarget}
      />
    </SafeAreaView>
  );
}
