import Header from "@shared/components/layout/Header/Header";
import Footer from "@shared/components/layout/Footer/Footer";
import Direction from "@shared/components/layout/Direction/Direction";
import ContactComponent from "../components/Contact/Contact";
function Contact() {
  return (
    <>
      <Header />
      <Direction directions="Liên hệ" />
      <ContactComponent />
      <Footer />
    </>
  );
}

export default Contact;
