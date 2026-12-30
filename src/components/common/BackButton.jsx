import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/** Returns to the page the visitor came from, or to the home page when there is none in this tab. */
export default function BackButton({ className = '' }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))}
      className={`flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary ${className}`}
    >
      <ArrowRight size={18} aria-hidden="true" />
      חזרה
    </button>
  );
}
