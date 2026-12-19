import { CopyEmail, mailto } from "../components/Contact";
import ContactForm from "../components/ContactForm";
import { profile } from "../data/profile";
import park from "../relevia/park-wide.webp";
import parkTall from "../relevia/park-tall.webp";

/** The last chapter. The bench from the homepage is empty now: its letter lies open, waiting to be written. */
export default function ContactPage() {
  return (
    <div className="farewell">
      <picture className="farewell__place" aria-hidden="true">
        <source media="(max-aspect-ratio: 1/1)" srcSet={parkTall} />
        <img src={park} alt="" fetchPriority="high" />
      </picture>
      <div className="wrap farewell__grid">
        <div className="farewell__words">
          <h1 className="page-header__title">The next letter is <em className="red">yours</em></h1>
          <p className="farewell__line">If you’d like to talk about research, postgraduate study or something you’re building, I’d be glad to hear from you.</p>
          <p className="farewell__mail">Or write to <a href={mailto()}>{profile.email}</a> <CopyEmail /></p>
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
