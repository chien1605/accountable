import { money } from "../lib/format";

/** A headline amount, with the currency sign set smaller than the number. */
export function Figure({ value }: { value: number }) {
  const text = money(value);
  return (
    <>
      <span className="currency">{text[0]}</span>
      {text.slice(1)}
    </>
  );
}
