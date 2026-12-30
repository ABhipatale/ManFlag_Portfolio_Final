import React from "react";
import { GYM } from "../../lib/site";

const RELOAD_KEY = "manflag_reloaded_at";
const isOldVersion = (error) => /dynamically imported module|module script|Loading chunk|preload CSS/i.test(String(error?.message));

/** The site was updated while this tab was open, so its page files are gone. One reload gets the new ones. */
const reloadOnce = () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) < 30000) return false;
    sessionStorage.setItem(RELOAD_KEY, Date.now());
  } catch {
    return false; // without storage we could not stop a reload loop
  }
  window.location.reload();
  return true;
};

/** Shows a way forward instead of an empty screen when a page breaks. */
export default class ErrorBoundary extends React.Component {
  state = { error: null, reloading: false };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (isOldVersion(error) && reloadOnce()) this.setState({ reloading: true });
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.state.reloading) return <div className="min-h-screen bg-black" role="status" aria-label="Loading" />;
    const button = "inline-flex items-center justify-center min-h-12 px-7 rounded-full text-sm font-bold cursor-pointer";
    return (
      <main role="alert" className="min-h-screen bg-black text-white flex flex-col items-center justify-center text-center gap-5 p-6">
        <h1 className="title text-3xl sm:text-4xl">This page could not open</h1>
        <p lang="mr" className="text-lg text-white/75">हे पान उघडता आले नाही. कृपया पुन्हा प्रयत्न करा.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className={`${button} bg-red-600`}>Try again</button>
          <a href="/" className={`${button} border border-white/30`}>Home</a>
          <a href={`tel:${GYM.phone}`} className={`${button} border border-white/30`}>{GYM.phoneText}</a>
        </div>
      </main>
    );
  }
}
