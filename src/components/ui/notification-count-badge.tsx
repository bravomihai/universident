export function NotificationCountBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <span aria-hidden="true" className="absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-4 text-primary-foreground">
      {count > 99 ? "99+" : count}
    </span>
  );
}
