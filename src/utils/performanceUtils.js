/**
 * ===========================================================
 * TBPMIS Performance Computation Engine
 * TESDA Bukidnon Performance Monitoring Information System
 * ===========================================================
 *
 * Official Business Rules:
 *
 * 1. Actual accomplishments may exceed targets.
 * 2. Performance computation is capped at 100% per KPI.
 * 3. No KPI may offset another KPI by exceeding 100%.
 * 4. KPIs with Target <= 0 are excluded from
 *    percentage performance calculations.
 * 5. Invalid numeric target/accomplishment values are excluded.
 *
 * ===========================================================
 */

/**
 * Returns the effective accomplishment.
 *
 * Accomplishment cannot exceed Target.
 *
 * Example:
 * Target = 100
 * Accomplishment = 120
 * Effective Accomplishment = 100
 */
export const getEffectiveAccomplishment = (
  target,
  accomplishment
) => {

  const t = Number(target);
  const a = Number(accomplishment);

  if (
    !Number.isFinite(t) ||
    !Number.isFinite(a) ||
    t <= 0
  ) {
    return 0;
  }

  return Math.min(
    Math.max(a, 0),
    t
  );

};


/**
 * Returns KPI Performance Rating.
 *
 * Value returned:
 * 0.00 → 1.00
 *
 * Example:
 * Target = 100
 * Accomplishment = 80
 * Rating = 0.80
 */
export const getKPIRating = (
  target,
  accomplishment
) => {

  const t = Number(target);
  const a = Number(accomplishment);

  if (
    !Number.isFinite(t) ||
    !Number.isFinite(a) ||
    t <= 0
  ) {
    return 0;
  }

  return (
    getEffectiveAccomplishment(
      t,
      a
    ) / t
  );

};


/**
 * Overall Organizational Accomplishment.
 *
 * Returns:
 * 0.00 → 1.00
 *
 * Formula:
 *
 * Total Effective Accomplishment
 * --------------------------------
 * Total Valid Target
 *
 * Each KPI is capped at 100%.
 *
 * Records with Target <= 0 or invalid
 * numeric values are excluded.
 */
export const getOverallAccomplishment = (
  records
) => {

  const validRecords = records.filter(
    (item) => {

      const target = Number(item.target);
      const accomplishment =
        Number(item.accomplishment);

      return (
        Number.isFinite(target) &&
        target > 0 &&
        Number.isFinite(accomplishment)
      );

    }
  );

  if (!validRecords.length) {
    return 0;
  }

  const totalTarget =
    validRecords.reduce(
      (sum, item) => {

        return (
          sum +
          Number(item.target)
        );

      },
      0
    );

  const totalEffectiveAccomplishment =
    validRecords.reduce(
      (sum, item) => {

        return (
          sum +
          getEffectiveAccomplishment(
            item.target,
            item.accomplishment
          )
        );

      },
      0
    );

  if (
    !Number.isFinite(totalTarget) ||
    totalTarget <= 0
  ) {
    return 0;
  }

  return Math.min(
    totalEffectiveAccomplishment /
      totalTarget,
    1
  );

};


/**
 * Average KPI Performance.
 *
 * Used for:
 * Overall Performance Rating
 *
 * Each valid KPI is treated equally.
 *
 * KPIs with Target <= 0 or invalid
 * numeric values are excluded.
 *
 * Returns:
 * 0.00 → 1.00
 */
export const getAverageKPIPerformance = (
  records
) => {

  const validRecords = records.filter(
    (item) => {

      const target = Number(item.target);
      const accomplishment =
        Number(item.accomplishment);

      return (
        Number.isFinite(target) &&
        target > 0 &&
        Number.isFinite(accomplishment)
      );

    }
  );

  if (!validRecords.length) {
    return 0;
  }

  const totalRating =
    validRecords.reduce(
      (sum, item) => {

        return (
          sum +
          getKPIRating(
            item.target,
            item.accomplishment
          )
        );

      },
      0
    );

  return (
    totalRating /
    validRecords.length
  );

};