export class ChecklistAnalyzer {
  analyze(payload) {
    const requiredFields = [
      "submittedBy",
      "lanesSummary",
      "commodityHandling",
      "pickupDeliverySchedule",
      "opsContacts",
      "billingContacts"
    ];

    const filledRequiredFields = requiredFields.filter((field) => Boolean(payload[field]));
    const completenessScore = Math.round((filledRequiredFields.length / requiredFields.length) * 100);

    return {
      completenessScore,
      missingFields: requiredFields.filter((field) => !payload[field]),
      portalUsersCount: Array.isArray(payload.portalUsers) ? payload.portalUsers.length : 0,
      ediApiNeed: payload.ediApiNeed === true,
      ebillingRequired: payload.ebillingRequired !== false
    };
  }
}
