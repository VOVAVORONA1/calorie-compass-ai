export function calendarRange(today: string, day: string | null) {
  const startMonth = new Date(today.slice(0, 7) + "-01T12:00:00");
  const selectedDay = day ? new Date(day + "T12:00:00") : undefined;
  return {
    startMonth,
    defaultMonth: selectedDay && selectedDay >= startMonth ? selectedDay : startMonth,
    hidden: { before: startMonth },
  };
}