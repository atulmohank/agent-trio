const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** ₹54,000 / ₹1,20,000 (Indian grouping). */
export function formatINR(amount: number): string {
  return `₹${inr.format(amount)}`;
}

/** "13:30" → 810. Input is already validated as HH:MM. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Today's date in IST as YYYY-MM-DD. */
export function todayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}
