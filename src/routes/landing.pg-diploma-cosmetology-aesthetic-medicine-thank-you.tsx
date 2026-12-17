import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, ClipboardCheck, GraduationCap, Headphones, Phone } from "lucide-react";
import "@/landing-cosmetology.css";

export const Route = createFileRoute(
  "/landing/pg-diploma-cosmetology-aesthetic-medicine-thank-you",
)({
  head: () => ({
    meta: [
      { title: "Thank You for Your Enquiry | DMHCA" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ThankYou,
});

function ThankYou() {
  const steps = [
    {
      icon: ClipboardCheck,
      title: "Enquiry Received",
      text: "Your enquiry has been submitted to the DMHCA team.",
    },
    {
      icon: Headphones,
      title: "Counselling Assistance",
      text: "Our academic counsellor will review your enquiry and contact you.",
    },
    {
      icon: GraduationCap,
      title: "Admission Guidance",
      text: "Get information about programme details, eligibility and the admission process.",
    },
  ];
  return (
    <div className="lp lp-thanks">
      <header className="lp-thanks-logo">
        <Link to="/" aria-label="DMHCA home">
          <img src="/dmhca-brand-logo-320.webp" alt="DMHCA" />
        </Link>
      </header>
      <div className="lp-container">
        <section className="lp-thanks-card">
          <span className="lp-success-icon">
            <CheckCircle2 />
          </span>
          <h1>Thank You for Your Enquiry!</h1>
          <h2>Your Enquiry Has Been Successfully Submitted.</h2>
          <p>
            Thank you for your interest in DMHCA. We appreciate you taking the time to connect with
            us.
          </p>
          <p>
            Our academic counselling team has received your enquiry and will contact you to provide
            further information about your selected programme, eligibility and admission process.
          </p>
          <div className="lp-thanks-notice">
            Your programme enquiry has been received successfully.
          </div>
          <div className="lp-thanks-badge">Our team will be in touch with you soon!</div>
          <div className="lp-thanks-actions">
            <Link className="lp-button lp-button-navy" to="/">
              Visit official website
            </Link>
            <Link className="lp-button lp-button-primary" to="/contact-us">
              <Phone /> Contact DMHCA
            </Link>
          </div>
        </section>
        <section className="lp-next">
          <div className="lp-heading">
            <span>The road ahead</span>
            <h2>What Happens Next?</h2>
          </div>
          <div className="lp-card-grid">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <article className="lp-card" key={title}>
                <div className="lp-step-top">
                  <span className="lp-icon">
                    <Icon />
                  </span>
                  <span>Step {index + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
