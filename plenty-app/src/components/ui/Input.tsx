import { InputHTMLAttributes } from "react";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className = "", ...rest } = props;
  return (
    <input
      className={`w-full border-[1.5px] border-line rounded-xl px-3.5 py-2.5 text-[0.9rem] bg-bg-card text-ink placeholder:text-ink-soft outline-none focus:border-leaf ${className}`}
      {...rest}
    />
  );
}
