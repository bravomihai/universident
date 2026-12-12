export function ProfileIncompleteNotice({ children }: { children: string }) {
  return (
    <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-red-800 dark:text-red-300">
      {children}
    </p>
  );
}
