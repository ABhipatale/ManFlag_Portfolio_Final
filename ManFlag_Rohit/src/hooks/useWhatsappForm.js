import { useState } from "react";
import { gymWhatsapp } from "../lib/site";

/**
 * Form state for the enquiry forms. `check` returns { field: "problem" }; `write` returns the message text.
 * The message opens in WhatsApp, where the visitor presses send.
 */
export function useWhatsappForm({ start, check, write }) {
  const [form, setForm] = useState(start);
  const [errors, setErrors] = useState({});
  const [link, setLink] = useState("");

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
    setLink("");
  };
  const bind = (name) => ({ name, value: form[name], error: errors[name], onChange: (e) => set(name, e.target.value) });

  const submit = (e) => {
    e.preventDefault();
    const problems = check(form);
    setErrors(problems);
    const first = Object.keys(problems)[0];
    if (first) {
      e.currentTarget.elements[first][0]?.focus?.() ?? e.currentTarget.elements[first].focus?.();
      return;
    }
    const url = gymWhatsapp(write(form));
    setLink(url);
    window.open(url, "_blank", "noopener");
  };

  return { form, errors, link, set, bind, submit };
}
