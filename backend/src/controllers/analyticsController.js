import PurchaseOrder from '../models/PurchaseOrder.js';
import { getTodayUtcDay } from '../utils/dateUtils.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Compute consecutive late delivery streaks from a chronologically ordered
 * list of completed deliveries: [{ isLate: boolean }].
 */
function computeConsecutiveLateMetrics(completedTimeline = []) {
  let maxConsecutiveLate = 0;
  let running = 0;

  for (const entry of completedTimeline) {
    if (entry.isLate) {
      running += 1;
      if (running > maxConsecutiveLate) {
        maxConsecutiveLate = running;
      }
    } else {
      running = 0;
    }
  }

  return {
    maxConsecutiveLate,
    currentConsecutiveLate: running,
  };
}

/**
 * Evaluate supplier recurring delay rules:
 * 1. OTD rate < 75% (with at least 2 completed orders)
 * 2. 2 or more consecutive late deliveries
 * 3. 3 or more total late deliveries overall
 */
function evaluateSupplierRisk(stats) {
  const flagReasons = [];

  if (stats.completedOrders >= 2 && stats.otdRate !== null && stats.otdRate < 75) {
    flagReasons.push(
      `OTD rate (${stats.otdRate}%) is below 75% across ${stats.completedOrders} completed orders`
    );
  }

  if (stats.maxConsecutiveLate >= 2) {
    flagReasons.push(`${stats.maxConsecutiveLate} consecutive late deliveries recorded`);
  }

  if (stats.lateCount >= 3) {
    flagReasons.push(`${stats.lateCount} total late deliveries overall`);
  }

  const isFlagged = flagReasons.length > 0;

  let riskStatus = 'Healthy';
  if (isFlagged) {
    riskStatus = 'Recurring Delay';
  } else if (
    stats.lateCount > 0 ||
    stats.overduePendingOrders > 0 ||
    (stats.otdRate !== null && stats.otdRate < 90)
  ) {
    riskStatus = 'Watchlist';
  }

  return {
    isFlagged,
    flagReasons,
    reason: flagReasons.length > 0 ? flagReasons.join('; ') : null,
    riskStatus,
  };
}

export async function getSupplierAnalytics(_req, res, next) {
  try {
    const todayUtc = getTodayUtcDay();

    const pipeline = [
      // Sort chronologically so completedTimeline preserves delivery order
      {
        $sort: {
          actualDeliveryDate: 1,
          orderDate: 1,
          createdAt: 1,
        },
      },
      {
        $addFields: {
          promisedDay: {
            $dateFromString: {
              dateString: {
                $dateToString: { format: '%Y-%m-%d', date: '$promisedDeliveryDate', timezone: 'UTC' },
              },
            },
          },
          actualDay: {
            $cond: [
              { $ne: ['$actualDeliveryDate', null] },
              {
                $dateFromString: {
                  dateString: {
                    $dateToString: { format: '%Y-%m-%d', date: '$actualDeliveryDate', timezone: 'UTC' },
                  },
                },
              },
              null,
            ],
          },
        },
      },
      {
        $addFields: {
          isCancelled: { $eq: ['$status', 'Cancelled'] },
          isCompleted: {
            $and: [{ $ne: ['$status', 'Cancelled'] }, { $ne: ['$actualDay', null] }],
          },
          isActiveOpen: {
            $and: [{ $in: ['$status', ['Pending', 'Delayed']] }, { $eq: ['$actualDay', null] }],
          },
        },
      },
      {
        $addFields: {
          isOnTime: {
            $and: ['$isCompleted', { $lte: ['$actualDay', '$promisedDay'] }],
          },
          isLateCompleted: {
            $and: ['$isCompleted', { $gt: ['$actualDay', '$promisedDay'] }],
          },
          deliveryDelayDays: {
            $cond: [
              { $and: ['$isCompleted', { $gt: ['$actualDay', '$promisedDay'] }] },
              {
                $round: [
                  { $divide: [{ $subtract: ['$actualDay', '$promisedDay'] }, MS_PER_DAY] },
                  0,
                ],
              },
              0,
            ],
          },
          isOverduePending: {
            $and: [
              '$isActiveOpen',
              {
                $or: [{ $eq: ['$status', 'Delayed'] }, { $gt: [todayUtc, '$promisedDay'] }],
              },
            ],
          },
        },
      },
      {
        $group: {
          _id: '$supplierName',
          totalOrders: { $sum: 1 },
          completedOrders: { $sum: { $cond: ['$isCompleted', 1, 0] } },
          pendingOrders: { $sum: { $cond: ['$isActiveOpen', 1, 0] } },
          overduePendingOrders: { $sum: { $cond: ['$isOverduePending', 1, 0] } },
          cancelledOrders: { $sum: { $cond: ['$isCancelled', 1, 0] } },
          onTimeCount: { $sum: { $cond: ['$isOnTime', 1, 0] } },
          lateCount: { $sum: { $cond: ['$isLateCompleted', 1, 0] } },
          totalLateDelayDays: {
            $sum: { $cond: ['$isLateCompleted', '$deliveryDelayDays', 0] },
          },
          totalOrderValue: {
            $sum: { $cond: ['$isCancelled', 0, '$orderValue'] },
          },
          completedTimeline: {
            $push: {
              $cond: [
                '$isCompleted',
                {
                  poNumber: '$poNumber',
                  isLate: '$isLateCompleted',
                  delayDays: '$deliveryDelayDays',
                  actualDeliveryDate: '$actualDay',
                },
                '$$REMOVE',
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          supplierName: '$_id',
          totalOrders: 1,
          completedOrders: 1,
          pendingOrders: 1,
          overduePendingOrders: 1,
          cancelledOrders: 1,
          onTimeCount: 1,
          lateCount: 1,
          totalLateDelayDays: 1,
          totalOrderValue: 1,
          completedTimeline: 1,
          otdRate: {
            $cond: [
              { $gt: ['$completedOrders', 0] },
              {
                $round: [
                  { $multiply: [{ $divide: ['$onTimeCount', '$completedOrders'] }, 100] },
                  1,
                ],
              },
              null,
            ],
          },
          avgDelayDays: {
            $cond: [
              { $gt: ['$lateCount', 0] },
              { $round: [{ $divide: ['$totalLateDelayDays', '$lateCount'] }, 1] },
              0,
            ],
          },
        },
      },
    ];

    const aggregated = await PurchaseOrder.aggregate(pipeline);

    const suppliers = aggregated
      .map((item) => {
        const { maxConsecutiveLate, currentConsecutiveLate } = computeConsecutiveLateMetrics(
          item.completedTimeline
        );
        const risk = evaluateSupplierRisk({
          completedOrders: item.completedOrders,
          otdRate: item.otdRate,
          maxConsecutiveLate,
          lateCount: item.lateCount,
          overduePendingOrders: item.overduePendingOrders,
        });

        return {
          supplierName: item.supplierName,
          totalOrders: item.totalOrders,
          completedOrders: item.completedOrders,
          pendingOrders: item.pendingOrders,
          overduePendingOrders: item.overduePendingOrders,
          cancelledOrders: item.cancelledOrders,
          onTimeCount: item.onTimeCount,
          lateCount: item.lateCount,
          otdRate: item.otdRate,
          avgDelayDays: item.avgDelayDays,
          maxConsecutiveLate,
          currentConsecutiveLate,
          totalOrderValue: item.totalOrderValue,
          isFlagged: risk.isFlagged,
          flagReasons: risk.flagReasons,
          reason: risk.reason,
          riskStatus: risk.riskStatus,
        };
      })
      .sort((a, b) => {
        // Rank suppliers by OTD % descending (nulls last), then totalOrders descending
        if (a.otdRate === null && b.otdRate === null) return b.totalOrders - a.totalOrders;
        if (a.otdRate === null) return 1;
        if (b.otdRate === null) return -1;
        if (b.otdRate !== a.otdRate) return b.otdRate - a.otdRate;
        return b.totalOrders - a.totalOrders;
      });

    const totalPOs = suppliers.reduce((sum, s) => sum + s.totalOrders, 0);
    const totalCompletedOrders = suppliers.reduce((sum, s) => sum + s.completedOrders, 0);
    const totalOnTimeOrders = suppliers.reduce((sum, s) => sum + s.onTimeCount, 0);
    const activePendingOrders = suppliers.reduce((sum, s) => sum + s.pendingOrders, 0);
    const activeOverdueOrders = suppliers.reduce((sum, s) => sum + s.overduePendingOrders, 0);
    const flaggedSuppliersCount = suppliers.filter((s) => s.isFlagged).length;

    const overallOtdRate =
      totalCompletedOrders > 0
        ? Math.round((totalOnTimeOrders / totalCompletedOrders) * 1000) / 10
        : null;

    res.json({
      success: true,
      summary: {
        totalPOs,
        overallOtdRate,
        totalCompletedOrders,
        totalOnTimeOrders,
        activePendingOrders,
        activeOverdueOrders,
        flaggedSuppliersCount,
        totalSuppliersCount: suppliers.length,
      },
      suppliers,
    });
  } catch (err) {
    next(err);
  }
}
