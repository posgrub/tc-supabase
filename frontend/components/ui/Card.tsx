import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
}

export function Card({ children }: CardProps) {
  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      {children}
    </div>
  );
} 