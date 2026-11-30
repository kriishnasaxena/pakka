import { LocalTime } from "@/components/LocalTime";

type Comment = { author: "owner" | "client"; body: string; created_at: string };

export function Comments({
  comments,
  action,
  viewer,
}: {
  comments: Comment[];
  action: (form: FormData) => Promise<void>;
  viewer: "owner" | "client";
}) {
  return (
    <section className="card">
      <h2 className="font-semibold">Comments</h2>
      <ul className="mt-3 space-y-3">
        {comments.length === 0 && <li className="text-sm text-stone-500">No comments yet.</li>}
        {comments.map((c, i) => (
          <li key={i} className={`rounded-lg p-3 text-sm ${c.author === viewer ? "bg-stone-100" : "bg-blue-50"}`}>
            <p className="text-xs font-medium text-stone-500">
              {c.author === viewer ? "You" : c.author === "owner" ? "Sender" : "Client"} ·{" "}
              <LocalTime iso={c.created_at} />
            </p>
            <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
          </li>
        ))}
      </ul>
      <form action={action} className="mt-4 space-y-2">
        <label className="sr-only" htmlFor="comment-body">Add a comment</label>
        <textarea id="comment-body" name="body" required maxLength={2000} rows={3}
          placeholder="Ask a question or suggest a change…" className="input" />
        <button className="btn-ghost">Post comment</button>
      </form>
    </section>
  );
}
