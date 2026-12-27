import React from 'react';
export default function EmptyState({ icon: Icon, title, message, action }) {
  return <div className="flex flex-col items-center justify-center text-center py-12 px-6">
    {Icon&&<div className="flex items-center justify-center w-16 h-16 rounded-full bg-secondary mb-4"><Icon className="w-8 h-8 text-accent" /></div>}
    <h3 className="text-xl font-bold font-heading text-foreground break-words">{title}</h3><p className="mt-3 text-sm text-muted-foreground max-w-sm break-words">{message}</p>{action&&<div className="mt-5">{action}</div>}
  </div>;
}