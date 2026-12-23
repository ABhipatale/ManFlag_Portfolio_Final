import React, { useState } from "react";
import { submitContact } from "../../api/api";

const ContactForm = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    fitness_goal: "",
    message: "",
  });

  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null); // null | "loading" | "success" | "error"
  const [feedback, setFeedback] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("loading");
    setErrors({});
    setFeedback("");

    try {
      const res = await submitContact(form);
      setStatus("success");
      setFeedback(res.data.message);
      setForm({ name: "", email: "", fitness_goal: "", message: "" });
    } catch (err) {
      setStatus("error");
      if (err.errors) {
        setErrors(err.errors);
        setFeedback("Please fix the errors below.");
      } else {
        setFeedback(err.message || "Something went wrong. Please try again.");
      }
    }
  };

  return (
    <section className="w-full px-4 py-20 bg-red-800 text-white mt-4">
      <div className="max-w-[1200px] mx-auto grid md:grid-cols-2 gap-20">

        {/* LEFT INFO */}
        <div className="font-[t1]">
          <h2 className="text-[2.5vw] leading-[1.1] font-bold mb-6">
            Let's start your <span className="text-red-600">transformation</span>
          </h2>

          <p className="text-black/60 leading-relaxed max-w-[420px]">
            Whether you want to lose weight, gain muscle or completely
            transform your body, send a message and we'll guide you through the
            first step of your fitness journey.
          </p>

          <div className="mt-10 space-y-3 text-sm text-white/85 leading-relaxed">
            <p>
              <span className="text-white/55 uppercase tracking-wider text-xs block">Email</span>
              <a href="mailto:waskeganesh890@gmail.com" className="hover:underline">
                waskeganesh890@gmail.com
              </a>
            </p>
            <p>
              <span className="text-white/55 uppercase tracking-wider text-xs block">Phone</span>
              <a href="tel:+919730502098" className="hover:underline">+91 97305 02098</a>
              {" · "}
              <a href="tel:08598808598" className="hover:underline">085988 08598</a>
            </p>
            <p>
              <span className="text-white/55 uppercase tracking-wider text-xs block">Address</span>
              63Q2+6XX Bus Stop, Karad - Dhebewadi Rd, near Kusur, Kusur, Maharashtra 415103
            </p>
            <p>
              <span className="text-white/55 uppercase tracking-wider text-xs block">Hours</span>
              Opens 4 PM
            </p>
          </div>
        </div>

        {/* FORM */}
        <form className="flex flex-col gap-10 font-[t1]" onSubmit={handleSubmit}>

          {/* NAME */}
          <div className="flex flex-col">
            <label className="text-sm uppercase tracking-widest text-black/50 mb-2">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your name"
              className="border-b border-black/30 focus:border-red-600 outline-none py-3 transition-all duration-300"
            />
            {errors.name && <span className="text-xs text-yellow-200 mt-1">{errors.name[0]}</span>}
          </div>

          {/* EMAIL */}
          <div className="flex flex-col">
            <label className="text-sm uppercase tracking-widest text-black/50 mb-2">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
              className="border-b border-black/30 focus:border-red-600 outline-none py-3 transition-all duration-300"
            />
            {errors.email && <span className="text-xs text-yellow-200 mt-1">{errors.email[0]}</span>}
          </div>

          {/* GOAL */}
          <div className="flex flex-col">
            <label className="text-sm uppercase tracking-widest text-black/50 mb-2">
              Fitness Goal
            </label>
            <input
              type="text"
              name="fitness_goal"
              value={form.fitness_goal}
              onChange={handleChange}
              placeholder="Weight loss / Muscle gain / Transformation"
              className="border-b border-black/30 focus:border-red-600 outline-none py-3 transition-all duration-300"
            />
            {errors.fitness_goal && <span className="text-xs text-yellow-200 mt-1">{errors.fitness_goal[0]}</span>}
          </div>

          {/* MESSAGE */}
          <div className="flex flex-col">
            <label className="text-sm uppercase tracking-widest text-black/50 mb-2">
              Message
            </label>
            <textarea
              rows="4"
              name="message"
              value={form.message}
              onChange={handleChange}
              placeholder="Tell us about your goal..."
              className="border-b border-black/30 focus:border-red-600 outline-none py-3 resize-none transition-all duration-300"
            />
            {errors.message && <span className="text-xs text-yellow-200 mt-1">{errors.message[0]}</span>}
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <p className={`text-sm font-medium ${status === "success" ? "text-green-300" : "text-yellow-200"}`}>
              {status === "success" ? "✅ " : "⚠️ "}{feedback}
            </p>
          )}

          {/* BUTTON */}
          <button
            type="submit"
            disabled={status === "loading"}
            className="mt-6 w-fit bg-red-600 text-white px-8 py-4 rounded-full text-sm tracking-wide hover:bg-black hover:text-white transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {status === "loading" ? "Sending..." : "Send Message"}
          </button>

        </form>
      </div>
    </section>
  );
};

export default ContactForm;