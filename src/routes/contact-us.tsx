import React, { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { submitContactForm } from "@/lib/api/contact-form.function";
import { ResourceHero } from "@/components/site/ResourceHero";
import contactStyles from "../contact.css?url";

function Contact() {
  // Remove any trailing hash from URL (e.g., /contact-us/#) on mount
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const url = window.location.href.replace(/#.*$/, "");
      window.history.replaceState({}, "", url);
    }
  }, []);

  const faqs = [
    {
      q: "How can I contact your support team?",
      a: "You can reach our support team via email at info@dmhca.in or by phone at +91 70420 11441. We are available Monday to Saturday, from 9:30 a.m. to 6:30 p.m.",
    },
    {
      q: "What is the response time for inquiries?",
      a: "We typically respond to inquiries within the same day between 9:30 a.m. to 6:30 p.m. During peak periods, it may take longer, but we strive to assist you as quickly as possible.",
    },
    {
      q: "Do you offer live chat support?",
      a: "Yes, we provide live chat support on WhatsApp during our operating hours, i.e., 9:30 a.m. to 6:30 p.m. You can access live chat by clicking the icon on the bottom right of our website.",
    },
    {
      q: "What should I do if I have technical issues with a course?",
      a: "If you experience any technical problems with our courses, please contact us at info@delhimedical.net or call +91 9899711530. Providing detailed information about the issue will help us resolve it faster.",
    },
    {
      q: "Do you offer customer support outside regular business hours?",
      a: "Our support team is available during business hours at 9:30 a.m. to 6:30 p.m. For urgent issues outside these hours, please email us at info@delhimedical.net, and we will get back to you as soon as possible.",
    },
  ];

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const toggleFaq = (i: number) => setOpenIndex(openIndex === i ? null : i);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const eventId = useRef<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Validate form
      if (!formData.name.trim()) {
        throw new Error("Name is required");
      }
      if (!formData.email.trim()) {
        throw new Error("Email is required");
      }
      if (!formData.phone.trim()) {
        throw new Error("Mobile number is required");
      }
      const phone = parsePhoneNumberFromString(formData.phone.trim());
      if (!phone?.isPossible()) {
        throw new Error("Enter a possible number with + and country code.");
      }
      if (!formData.message.trim()) {
        throw new Error("Message is required");
      }

      eventId.current ??= crypto.randomUUID();
      await submitContactForm({
        data: {
          event_id: eventId.current,
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          message: formData.message.trim(),
        },
      });

      // Success
      eventId.current = null;
      setSubmitted(true);
      setFormData({ name: "", email: "", phone: "", message: "" });

      // Reset success message after 5 seconds
      setTimeout(() => {
        setSubmitted(false);
      }, 5000);
    } catch (err: any) {
      setError(err.message || "Failed to send message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="home-page resource-page resource-contact-page contact-reference-page">
      {/* Hero Header */}
      <ResourceHero
        eyebrow="We're here to help"
        title="Contact Us"
        description="Get in touch — we're here to help with any questions or support you need."
      />

      <div className="container-home py-12 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            <div className="lg:col-span-2 space-y-6">
              <section className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-[#29334a]/15">
                <div className="flex items-start gap-4 mb-2">
                  <div className="w-8 h-8 bg-[#f7cbd7]/25 rounded-lg flex items-center justify-center flex-shrink-0">
                    <svg
                      className="w-5 h-5 text-[#800020]"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
                    </svg>
                  </div>
                  <h2 className="font-display text-2xl text-navy-deep">Our Addresses</h2>
                </div>
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 bg-gradient-to-br from-[#f7cbd7]/25 to-[#f7cbd7]/25 rounded-lg border border-[#f7cbd7]">
                    <h3 className="font-bold text-navy-deep text-lg">Delhi</h3>
                    <p className="text-sm mt-3 text-[#29334a] leading-relaxed">
                      Buliding No.-581/2, First Floor, Khatana Farm, Mandi Rd, Sultanpur, New
                      Delhi-30
                    </p>
                    <div className="mt-3 space-y-1">
                      <p className="text-sm font-semibold text-navy-deep">+91 9899711530</p>
                      <p className="text-sm text-[#6b5b68]">info@dmhca.in</p>
                    </div>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-[#f7cbd7]/25 to-[#f7cbd7]/25 rounded-lg border border-[#f7cbd7]">
                    <h3 className="font-bold text-navy-deep text-lg">Hyderabad</h3>
                    <p className="text-sm mt-3 text-[#29334a] leading-relaxed">
                      DMHCA, 8-2-351/W/B 1st Floor, Green Valley, Navodaya society, Banjara Hills
                      Road no-3, Behind Times of India, Hyderabad, Telangana 500034
                    </p>
                    <div className="mt-3 space-y-1">
                      <p className="text-sm font-semibold text-navy-deep">+91 9899711530</p>
                      <p className="text-sm text-[#6b5b68]">info@dmhca.in</p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-[#29334a]/15">
                <div className="flex items-start gap-4 mb-2">
                  <div className="w-8 h-8 bg-[#f7cbd7]/25 rounded-lg flex items-center justify-center flex-shrink-0">
                    <svg
                      className="w-5 h-5 text-[#800020]"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6z" />
                    </svg>
                  </div>
                  <h2 className="font-display text-2xl text-navy-deep">For Academic Support</h2>
                </div>
                <p className="mt-3 text-sm text-[#6b5b68]">
                  Contact our academic services team for guidance, resources, and personalized
                  assistance.
                </p>
                <div className="mt-4 p-4 bg-[#f7cbd7]/25 rounded-lg border border-[#f7cbd7]">
                  <p className="font-semibold text-navy-deep">M. No. – 9289980479</p>
                  <p className="text-sm text-[#6b5b68] mt-1">Email – support@dmhca.in</p>
                </div>
              </section>

              <section className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-[#29334a]/15">
                <h2 className="font-display text-2xl text-navy-deep">Send a Message</h2>
                <p className="mt-2 text-sm text-[#6b5b68]">
                  Send us a message and we'll get back to you shortly.
                </p>
                <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
                  {submitted && (
                    <div
                      role="status"
                      className="p-4 bg-[#f7cbd7]/25 border border-[#f7cbd7] rounded-lg flex items-start gap-3"
                    >
                      <svg
                        className="w-5 h-5 text-[#800020] mt-0.5 flex-shrink-0"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                      </svg>
                      <p className="text-[#800020] font-medium">
                        Thank you! Your message has been sent successfully. We'll get back to you
                        shortly.
                      </p>
                    </div>
                  )}
                  {error && (
                    <div
                      role="alert"
                      className="p-4 bg-[#f7cbd7]/25 border border-[#f7cbd7] rounded-lg flex items-start gap-3"
                    >
                      <svg
                        className="w-5 h-5 text-[#800020] mt-0.5 flex-shrink-0"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                      </svg>
                      <p className="text-[#800020] font-medium">{error}</p>
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-semibold text-navy-deep mb-2"
                    >
                      Name *
                    </label>
                    <input
                      type="text"
                      id="contact-name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border-2 border-[#29334a]/15 rounded-lg focus:outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#f7cbd7] transition text-[#29334a] placeholder-[#6b5b68]"
                      placeholder="Your name"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-semibold text-navy-deep mb-2"
                    >
                      Email *
                    </label>
                    <input
                      type="email"
                      id="contact-email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border-2 border-[#29334a]/15 rounded-lg focus:outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#f7cbd7] transition text-[#29334a] placeholder-[#6b5b68]"
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-semibold text-navy-deep mb-2"
                    >
                      Mobile No *
                    </label>
                    <input
                      type="tel"
                      id="contact-phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border-2 border-[#29334a]/15 rounded-lg focus:outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#f7cbd7] transition text-[#29334a] placeholder-[#6b5b68]"
                      placeholder="+91 98765 43210"
                      title="Enter a valid mobile number with + and country code"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-semibold text-navy-deep mb-2"
                    >
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border-2 border-[#29334a]/15 rounded-lg focus:outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#f7cbd7] transition text-[#29334a] placeholder-[#6b5b68] resize-none h-36"
                      placeholder="Write your message..."
                      required
                    ></textarea>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-br from-navy-deep via-navy-deep/95 to-navy-deep/90 hover:from-navy-deep/90 hover:via-navy-deep/85 hover:to-navy-deep/80 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg shadow-lg font-semibold transition"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M16.6915026,12.4744748 L3.50612381,13.2599618 C3.19218622,13.2599618 3.03521743,13.4170592 3.03521743,13.5741566 L1.15159189,20.0151496 C0.8376543,20.8006365 0.99,21.89 1.77946707,22.52 C2.41,22.99 3.50612381,23.1 4.13399899,22.9429026 L21.714504,14.0454487 C22.6563168,13.5741566 23.1272231,12.6315722 22.9702544,11.6889879 L4.13399899,1.11270045 C3.34915502,0.9 2.40734225,0.9 1.77946707,1.38775721 C0.994623095,2.03399899 0.837654308,3.0765834 1.15159189,3.86207722 L3.03521743,10.3030703 C3.03521743,10.4601677 3.19218622,10.6172651 3.50612381,10.6172651 L16.6915026,11.4027521 C16.6915026,11.4027521 17.1624089,11.4027521 17.1624089,11.9740536 C17.1624089,12.4744748 16.6915026,12.4744748 16.6915026,12.4744748 Z" />
                    </svg>
                    {loading ? "Sending..." : "Send Message"}
                  </button>
                </form>
              </section>
            </div>

            <aside className="space-y-6">
              <section className="bg-gradient-to-br from-navy-deep to-[#29334a] text-white p-6 md:p-8 rounded-2xl shadow-lg border">
                <div className="flex items-start gap-3 mb-4">
                  <svg className="w-6 h-6 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                  </svg>
                  <h3 className="font-bold text-lg">Quick Contact</h3>
                </div>
                <p className="text-sm text-[#f7cbd7] mb-4">
                  Reach us via phone or email for quick assistance.
                </p>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 pb-3 border-b border-[#29334a]/15">
                    <span className="inline-block w-2 h-2 bg-[#800020] rounded-full" />
                    <div>
                      <div className="font-semibold">Phone</div>
                      <div className="text-[#f7cbd7]">+91 9899711530</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pb-3 border-b border-[#29334a]/15">
                    <span className="inline-block w-2 h-2 bg-[#800020] rounded-full" />
                    <div>
                      <div className="font-semibold">Email</div>
                      <div className="text-[#f7cbd7]">info@dmhca.in</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-block w-2 h-2 bg-[#800020] rounded-full" />
                    <div>
                      <div className="font-semibold">Address (Primary)</div>
                      <div className="text-[#f7cbd7]">New Delhi</div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="bg-white rounded-2xl shadow-lg border border-[#29334a]/15 overflow-hidden">
                <div className="p-6 md:p-8 border-b border-[#29334a]/15">
                  <h4 className="font-bold text-navy-deep text-lg">Frequently Asked Questions</h4>
                </div>
                <div className="divide-y divide-[#29334a]/15">
                  {faqs.map((f, i) => (
                    <div key={i}>
                      <button
                        type="button"
                        aria-expanded={openIndex === i}
                        onClick={() => toggleFaq(i)}
                        className="w-full text-left py-4 px-6 flex justify-between items-center hover:bg-[#f8f9fc] transition"
                      >
                        <span className="font-medium text-[#29334a] text-sm">{f.q}</span>
                        <span className="text-[#6b5b68] font-bold text-lg flex-shrink-0">
                          {openIndex === i ? "−" : "+"}
                        </span>
                      </button>
                      {openIndex === i && (
                        <div className="px-6 pb-4 text-sm text-[#6b5b68] bg-[#f8f9fc]">{f.a}</div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

// Register route so file-based router picks up /contact-us
export const Route = createFileRoute("/contact-us")({
  head: () => ({
    links: [{ rel: "stylesheet", href: contactStyles }],
    meta: [
      { title: "Contact DMHCA | Medical Course & Student Support Team" },
      {
        name: "description",
        content:
          "Contact DMHCA for medical course enquiries, admissions and academic support. Find our Delhi and Hyderabad addresses, phone numbers and email contacts.",
      },
    ],
  }),
  component: Contact,
});
