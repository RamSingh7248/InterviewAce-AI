export const normalizePrepPlanResponse = (responseData) => {
  const planDetails = responseData?.data;
  const plan = planDetails?.plan;
  if (!plan) return null;

  return {
    ...plan,
    currentDay: planDetails.currentDayNumber || 1,
    totalDays: plan.durationDays || plan.days?.length || 0,
    streakDays: planDetails.streakCount ?? plan.streakCount ?? 0,
    schedule: plan.days || []
  };
};
