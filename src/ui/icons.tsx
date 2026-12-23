import type { ReactNode } from "react";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const StopIcon = () => <Icon><path d="M8 2.5h8L21.5 8v8L16 21.5H8L2.5 16V8z" /><path d="M8 12h8" /></Icon>;
export const TriangleIcon = () => <Icon><path d="M12 3.5 22 20.5H2z" /><path d="M12 10v4.5M12 17.5v.01" /></Icon>;
export const InfoIcon = () => <Icon><circle cx="12" cy="12" r="9.5" /><path d="M12 7.5v5.5M12 16.5v.01" /></Icon>;
export const CheckIcon = () => <Icon><path d="m4.5 12.5 5 5 10-11" /></Icon>;
export const BookIcon = () => <Icon><path d="M4 4.5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 4.5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" /></Icon>;
export const PersonIcon = () => <Icon><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" /></Icon>;
export const QuestionIcon = () => <Icon><path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3M12 18.5v.01" /></Icon>;
export const EmptyIcon = () => <Icon><circle cx="12" cy="12" r="8.5" strokeDasharray="3 3.5" /></Icon>;
