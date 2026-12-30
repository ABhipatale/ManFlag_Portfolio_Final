import React from "react";
import { MessageCircle } from "lucide-react";
import { useLang } from "../../i18n/LanguageContext";
import { GOALS } from "../../lib/goals";

/** Input on a white background: label on top, a strong line below, its own error underneath. */
export function Field({ label, error, name, multiline, ...props }) {
  const Tag = multiline ? "textarea" : "input";
  const id = `site-${name}`;
  return (
    <div>
      <label htmlFor={id} className="block text-base font-semibold text-black">{label}</label>
      <Tag
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
        className={`mt-1 w-full min-h-12 bg-transparent text-black border-b-2 ${error ? "border-red-600" : "border-black/30"} focus:border-red-600 py-2.5 text-lg placeholder:text-black/45 outline-none transition-colors resize-none scheme-light`}
      />
      {error && <p id={`${id}-error`} className="mt-1.5 text-base text-red-700">{error}</p>}
    </div>
  );
}

export function GoalPicker({ value, onChange, error }) {
  const { L } = useLang();
  return (
    <fieldset aria-describedby={error ? "goal-error" : undefined}>
      <legend className="text-base font-semibold text-black mb-3">{L("Your goal", "तुमचे ध्येय")}</legend>
      <div className="grid sm:grid-cols-2 gap-2.5">
        {GOALS.map((g) => (
          <label key={g.key} className="flex items-center min-h-13 px-5 rounded-full border-2 border-black/20 text-base font-semibold cursor-pointer transition-colors duration-300 hover:border-red-600 has-checked:bg-red-600 has-checked:border-red-600 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-red-600">
            <input type="radio" name="goal" value={g.key} checked={value === g.key} onChange={() => onChange(g.key)} className="sr-only" />
            {L(g.en, g.mr)}
          </label>
        ))}
      </div>
      {error && <p id="goal-error" className="mt-2 text-base text-red-700">{error}</p>}
    </fieldset>
  );
}

/** Says plainly that the message still has to be sent from WhatsApp. */
export function WhatsappNote({ link }) {
  const { L } = useLang();
  return (
    <div role="status">
      {link && (
        <p className="flex items-start gap-3 bg-black text-white p-5 text-base leading-relaxed">
          <MessageCircle size={22} className="shrink-0 mt-0.5 text-red-500" />
          <span>
            {L("Your message is ready in WhatsApp. Press send there to finish.", "तुमचा मेसेज WhatsApp मध्ये तयार आहे. तिथे Send दाबा, म्हणजे तो आमच्यापर्यंत पोहोचेल.")}{" "}
            <a href={link} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-4">{L("Open WhatsApp again", "WhatsApp पुन्हा उघडा")}</a>
          </span>
        </p>
      )}
    </div>
  );
}
