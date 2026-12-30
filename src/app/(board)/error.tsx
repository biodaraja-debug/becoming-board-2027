"use client";

export default function BoardError() {
  return (
    <section className="card mx-4 mt-8 text-center">
      <h1 className="font-head text-2xl font-semibold">The board didn&rsquo;t load</h1>
      <p className="mt-2">Your entries are safe. Check your internet, then try again.</p>
      <button onClick={() => window.location.reload()}
        className="mt-5 min-h-12 rounded-full bg-plum px-6 font-semibold text-white">
        Try again
      </button>
    </section>
  );
}
