"use client";

export function DeleteButton({ action }: { action: () => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Delete this proposal? This can't be undone.")) e.preventDefault();
      }}
    >
      <button className="btn-ghost text-red-700">Delete</button>
    </form>
  );
}
