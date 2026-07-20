import { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

const base =
  "w-full font-display font-bold rounded-2xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
const variants = {
  primary: "bg-leaf text-white py-3.5 text-[0.95rem] hover:bg-leaf-dark",
  secondary: "bg-bg-card text-ink border-[1.5px] border-line py-3 text-[0.85rem]",
  ghost: "bg-transparent text-leaf-dark py-2 text-[0.85rem]",
};

export function Button({ variant = "primary", className = "", ...props }: Props) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}
