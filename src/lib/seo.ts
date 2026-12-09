// 中文注释：统一聚合页索引阈值，避免 Brand / Price 页后续口径漂移（Market 页已退出索引）。
export const TAXONOMY_INDEX_THRESHOLDS = {
  brand: 3,
  price: 4,
} as const
