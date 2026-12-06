"use client";

export default function PeopleError({ reset }: { reset: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800"
    >
      Couldn&apos;t load the board. Check the database connection.{" "}
      <button onClick={reset} className="underline">
        Try again
      </button>
    </div>
  );
}
