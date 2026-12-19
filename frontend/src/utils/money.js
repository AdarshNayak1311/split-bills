export function paise(input) {
  const value = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    throw Error("Enter rupees with up to two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const amount = Number(whole + fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(amount) || amount < 1)
    throw Error("Enter a positive amount within range.");
  return amount;
}
export function decimal(amount) {
  return Math.floor(amount / 100) + "." + String(amount % 100).padStart(2, "0");
}
export function rupees(amount) {
  const [whole, fraction] = decimal(Math.abs(amount)).split(".");
  return (
    (amount < 0 ? "−" : "") +
    "₹" +
    Number(whole).toLocaleString("en-IN") +
    "." +
    fraction
  );
}
