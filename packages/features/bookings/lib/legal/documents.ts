import {
  LEGAL_DOCUMENT_VERSION,
  type LegalLanguage,
} from "@calcom/features/bookings/lib/legal/bookingAcknowledgement";

export type LegalDocumentKind = "TERMS" | "PRIVACY" | "LEGAL_NOTICE" | "COOKIES";

export type LegalSection = {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: { caption: string; headers: string[]; rows: string[][] };
};

export type LegalDocument = {
  kind: LegalDocumentKind;
  version: string;
  title: string;
  updatedLabel: string;
  updated: string;
  sections: LegalSection[];
};

const version = LEGAL_DOCUMENT_VERSION;

const enTerms: LegalDocument = {
  kind: "TERMS",
  version,
  title: "Booking Terms & Conditions",
  updatedLabel: "Last updated",
  updated: "17 December 2026",
  sections: [
    {
      id: "appointments",
      title: "Appointments",
      paragraphs: [
        "I am Haim Ganancia, a physiotherapist registered with the Colegio Profesional de Fisioterapeutas de Andalucía (number 7595). I see patients at home, from Calahonda to Estepona on the Costa del Sol.",
        "An appointment is confirmed only when you receive a confirmation email. Choosing a time on this website does not reserve it until that confirmation is sent. Times are offered subject to availability.",
        "Please give me your current name, email address, telephone number and the full address where I should visit you. If any of those details change, tell me before the visit. I rely on them to reach you and to find the property.",
      ],
    },
    {
      id: "cancellations",
      title: "Cancellations and rescheduling",
      paragraphs: [
        "Please give me at least 24 hours' notice if you need to cancel or move an appointment. Use the management link in your confirmation email. That link is the surest way for me to free the time for someone else.",
        "I do not charge a cancellation fee. If a cancellation arrives late, or the visit cannot go ahead because I cannot reach you, I may be less able to offer you another short-notice appointment afterwards. I will still consider unexpected illness, an emergency, or another circumstance you could not reasonably plan for.",
      ],
    },
    {
      id: "home-visits",
      title: "Home visits",
      paragraphs: [
        "Every appointment takes place at your home or at the accommodation you book, within the area from Calahonda to Estepona. I do not see patients at a clinic.",
        "Please leave enough clear, flat space for a portable treatment table, and send clear instructions for entering the property: door code, floor, parking, or who will meet me. Tell me about stairs, pets or anything else I should know so the visit can start safely.",
        "Any charge for travel outside the usual area is agreed with you before the appointment is confirmed. It is never added afterwards.",
      ],
    },
    {
      id: "arrival",
      title: "Arrival and punctuality",
      paragraphs: [
        "I plan to arrive at the time we have agreed. Traffic on the Costa del Sol can occasionally delay me. If I am running late I will contact you.",
        "If the visit starts late because I am kept waiting at the property, or because the space is not ready, the appointment may have to finish at the original end time so that I can reach the next patient.",
      ],
    },
    {
      id: "fees",
      title: "Fees and payment",
      paragraphs: [
        "I tell you the fee for the visit before the appointment is confirmed. This page does not fix a price list, because the fee depends on the appointment you choose.",
        "The way you pay is the method we agree before the visit. I do not take payment through this booking page unless that has been agreed with you in advance and is shown before you confirm.",
      ],
    },
    {
      id: "health",
      title: "Health information and informed consent",
      paragraphs: [
        "Please tell me about anything that could affect your treatment, including relevant injuries, operations, symptoms, medicines and other care you are receiving. Use the clinical questions I ask you. The general booking form is for your contact details, the address and how I get into the property. Please do not put a medical history in those fields.",
        "Before treatment I will explain what I propose to do, in language you can follow, and I will ask for your informed consent where the law requires it. That clinical consent is separate from these booking terms and from the privacy notice.",
        "You may refuse a technique or withdraw your consent to treatment at any time, including during a visit. Withdrawing consent does not by itself delete the clinical record I am required to keep.",
      ],
    },
    {
      id: "professional",
      title: "Professional care",
      paragraphs: [
        "I will use the skill and care expected of a registered physiotherapist. Physiotherapy cannot promise a particular result. How you respond depends on your condition and on many factors outside a single visit.",
        "Nothing in these terms limits rights you have as a consumer or as a patient under Spanish law, including rights that cannot legally be waived. I remain responsible for death or personal injury caused by my negligence, and for any other liability that the law does not allow me to exclude.",
      ],
    },
    {
      id: "privacy",
      title: "Privacy and confidentiality",
      paragraphs: [
        "I keep what you tell me about your health confidential, within the duties of a health professional and the exceptions set by law. How I use your personal information is explained in the Privacy Policy. Accepting these terms is not a consent to process your health data, and it is not a consent to receive marketing.",
      ],
    },
    {
      id: "law",
      title: "Governing law",
      paragraphs: [
        "These terms are governed by Spanish law. If you are a consumer, you may bring a claim in the courts of your place of residence where the law gives you that right. I may bring a claim in those courts or in the courts of Málaga. These terms do not require arbitration and do not remove any mandatory right to go to court.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: [
        "Questions about an appointment or these terms: jaimeganancia@gmail.com. Haim Ganancia, physiotherapist, 29680 Estepona, Málaga, Spain. Website: https://book.haimphysio.com/",
      ],
    },
  ],
};

const enPrivacy: LegalDocument = {
  kind: "PRIVACY",
  version,
  title: "Privacy Policy",
  updatedLabel: "Last updated",
  updated: "20 December 2026",
  sections: [
    {
      id: "controller",
      title: "Data controller",
      paragraphs: [
        "The data controller is Haim Ganancia, a physiotherapist registered with the Colegio Profesional de Fisioterapeutas de Andalucía, number 7595. I practise as a sole professional. I am not a clinic and I do not publish a healthcare-centre authorisation number.",
        "Postal locality: 29680 Estepona, Málaga, Spain. Email: jaimeganancia@gmail.com. Website: https://book.haimphysio.com/. You can ask me for the full professional contact address.",
      ],
    },
    {
      id: "collect",
      title: "Information I collect",
      paragraphs: [
        "To arrange a home visit I collect your name, email address, telephone number, the address of the home or accommodation, property access instructions, the appointment you choose, and the history of bookings made with me. I do not ask for your date of birth or identity document on the booking form.",
        "Health information is a special category of personal data under Article 9 of Regulation (EU) 2016/679. I collect it when it is needed for your care: for example symptoms, injuries, operations, medicines, the assessment, the treatment and how you progress. Please share that with me in the clinical conversation or the informed-consent process, not in the general booking fields.",
        "Where you sign an electronic informed consent, I keep your identification as given, the signature drawn on screen, the version of the document, the date and time of the signature, and the signed PDF. This is an electronic signature captured by the practice. It is not a qualified electronic signature.",
        "A waiting list, if you choose to join one, is offered on a separate page. This booking service does not treat that registration as consent for treatment or for marketing.",
      ],
    },
    {
      id: "use",
      title: "How your information is used",
      paragraphs: [
        "I use your information to arrange and provide the home visit, to contact you about that appointment, to keep the clinical record the law requires, and to protect the service against misuse. Booking an appointment, acknowledging this policy, giving clinical consent, joining a waiting list and agreeing to marketing are separate decisions. I do not bundle them. I do not send marketing because you have booked.",
      ],
      table: {
        caption: "Purpose and legal basis",
        headers: [
          "Purpose",
          "Ordinary basis (Article 6)",
          "Health-data condition (Article 9), where health data is used",
        ],
        rows: [
          [
            "Arrange and carry out the appointment you request",
            "Article 6(1)(b), steps towards and performance of the contract",
            "Article 9(2)(h), care, together with Article 9(3), professional confidentiality",
          ],
          [
            "Keep the clinical record, including a signed consent document",
            "Article 6(1)(c), legal obligation",
            "Article 9(2)(h) and Article 9(3)",
          ],
          [
            "Show you this privacy information",
            "Article 6(1)(c). Your acknowledgement is a record that you saw it, not a consent to treatment or to health-data processing",
            "Not used as the basis for health data",
          ],
          [
            "Defend a legal claim",
            "Article 6(1)(f), legitimate interests, or Article 6(1)(c) where the law requires it",
            "Article 9(2)(f), where health data is necessary for the claim",
          ],
          [
            "Security of the website and booking service",
            "Article 6(1)(f), legitimate interests",
            "Health data is not placed in security logs for this purpose",
          ],
          [
            "A waiting list or a message that is not about your care",
            "Article 6(1)(a), consent, and only if you are asked separately",
            "Not requested on this booking form",
          ],
        ],
      },
    },
    {
      id: "confidentiality",
      title: "Medical confidentiality and informed consent",
      paragraphs: [
        "I owe you a duty of confidentiality as a health professional. Clinical informed consent, when it is required, is the consent described by Law 41/2002 on patient autonomy. It is not the same as accepting these booking terms, and it is not the same as acknowledging this privacy policy.",
        "You may withdraw consent to a treatment. I will stop that treatment unless the law requires me to continue or to keep the existing record. The signed document is kept as part of the clinical history.",
      ],
    },
    {
      id: "processors",
      title: "Third-party service providers",
      paragraphs: [
        "I use service providers to run the booking website and, where needed, the clinical record. I do not sell personal information. The list below is limited to providers the software actually uses or can be configured to use. A contract with a provider is mentioned only where I have verified it. I have not verified a data-processing agreement for the providers below, and I do not claim that their servers are in the European Union.",
      ],
      table: {
        caption: "Providers",
        headers: ["Provider", "Role", "Information", "Location and transfer"],
        rows: [
          [
            "Railway",
            "Hosting of the booking service and its database",
            "The booking and account information stored by the service",
            "Region not verified in this policy. No transfer tool is claimed here.",
          ],
          [
            "Email delivery used by the booking service",
            "Confirmation, reminder, cancellation and rescheduling messages",
            "Your name, contact details, appointment time and visit address. Not your clinical notes or signature",
            "The software sends mail through Resend if that key is configured, otherwise through the SMTP server I configure. The active provider and its region are not stated here as settled.",
          ],
          [
            "Calendar connected to my professional account",
            "So I can see when and where to visit",
            "Time, your name, email, telephone and visit address. Clinical notes, diagnoses and signatures are not put in the calendar event",
            "Depends on the calendar I connect, which may include Apple Calendar, Google Calendar or another supported calendar. Not claimed to be in the EU.",
          ],
          [
            "My clinical record application",
            "Stores the clinical history and, when the consent workflow is in use, the signed consent PDF",
            "Identity details needed for the record, the consent document and clinical information",
            "Hosted separately. The production booking site does not send consent documents unless that workflow is deliberately enabled.",
          ],
          [
            "Sentry, if a DSN is configured",
            "Error reports for the website",
            "Technical error data. Booking bodies, cookies and email addresses are removed before sending",
            "Sentry is a company outside the EU. No transfer safeguard is claimed in this policy.",
          ],
          [
            "Brevo or Gmail, for messages sent from the clinical application",
            "Email from the clinical record when that application is configured to send it",
            "The content of the particular message",
            "Which of these is active depends on configuration. Brevo is established in the EU. Gmail is a Google service and may involve a transfer outside the EU. I do not claim a signed transfer tool here.",
          ],
        ],
      },
    },
    {
      id: "transfers",
      title: "International data transfers",
      paragraphs: [
        "Some providers may process information outside the European Economic Area. Where that happens, a transfer needs a lawful safeguard, such as an adequacy decision or standard contractual clauses. This policy does not state that those safeguards are already in place for a named provider. Until I have confirmed the region and the safeguard, I do not describe the hosting as EU-only.",
      ],
    },
    {
      id: "retention",
      title: "Data retention",
      paragraphs: [
        "I do not keep every category of information for the same time, and this website does not delete clinical records automatically.",
        "Booking details are kept for as long as I need them to provide the visit, to deal with a question about it, and to meet any accounting duty that applies to that booking.",
        "The clinical record, including signed informed-consent documents, is kept for at least five years from the end of each episode of care, as required by Article 17 of Law 41/2002. A longer period applies where another law requires it. Withdrawing consent does not erase that historical record.",
        "Invoices and accounting records are kept for the periods required by Spanish tax and commercial law. Those periods are not the same as the clinical-record period.",
        "Waiting-list entries are not stored by this booking service.",
        "Technical and security logs are kept for a limited time needed to protect the service. Backups keep a copy until the backup is overwritten. The exact number of days for logs and backups is an operational setting and is not published here as a fixed promise.",
      ],
    },
    {
      id: "security",
      title: "Data security",
      paragraphs: [
        "The booking site is served over HTTPS. Access to the professional account is authenticated. Signed consent files kept in the clinical application are encrypted at rest. No method of storage is free of risk, and I do not claim a certification I do not hold.",
      ],
    },
    {
      id: "rights",
      title: "Your rights",
      paragraphs: [
        "You may ask me for access, rectification, erasure where the law allows it, restriction, and objection. You may ask for portability where the processing is based on a contract or on consent and is carried out by automated means. Where a processing activity is based on consent, you may withdraw that consent. You may also ask for access to your clinical documentation under Law 41/2002.",
        "Erasure of a clinical record can be refused where I must keep it, including during the legal retention period. I will explain the reason if I cannot do what you ask.",
        "I respond within one month. That period can be extended by two further months where the request is complex or numerous, and I will tell you if that happens. The law also sets other limits, for example where a request is manifestly unfounded.",
        "You can complain to the Agencia Española de Protección de Datos, https://www.aepd.es/. Writing to me first does not remove that right.",
      ],
    },
    {
      id: "children",
      title: "Children and minors",
      paragraphs: [
        "A parent or legal guardian may book a visit for a child and may give the clinical consent the law requires for that child. I do not ask a child to accept these terms on their own behalf, and I do not use this form to collect a child's data for marketing.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies",
      paragraphs: [
        "The public booking pages use only cookies and storage that are needed to run the page, such as a sign-in cookie for my own account, a saved time zone, and contact details remembered on your device after a booking. I do not use advertising cookies. Details are in the Cookie Policy. Optional analytics are not switched on for these pages.",
      ],
    },
    {
      id: "automated",
      title: "Automated decision-making",
      paragraphs: [
        "I do not make decisions that produce legal effects about you, or that similarly significantly affect you, based solely on automated processing. The booking page does not profile you for care.",
      ],
    },
    {
      id: "legislation",
      title: "Applicable legislation",
      paragraphs: [
        "This policy is written against Regulation (EU) 2016/679, Organic Law 3/2018 on personal data protection and digital rights, Law 41/2002 on patient autonomy and clinical documentation, and Law 34/2002 on information-society services, together with the professional rules that apply to a physiotherapist in Andalusia.",
      ],
    },
    {
      id: "changes",
      title: "Changes to this Privacy Policy",
      paragraphs: [
        "If I change this policy I will publish the new version on this page with a new date. The version you acknowledged is the version recorded with your booking. A later version does not rewrite that record.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: [
        "To use your rights, email jaimeganancia@gmail.com. Please describe the request and the appointment it relates to, if you have one. I may need to confirm that I am writing to the right person before I release clinical information.",
      ],
    },
  ],
};

const enNotice: LegalDocument = {
  kind: "LEGAL_NOTICE",
  version,
  title: "Legal notice",
  updatedLabel: "Last updated",
  updated: "17 December 2026",
  sections: [
    {
      id: "identity",
      title: "Service provider",
      paragraphs: [
        "This website, https://book.haimphysio.com/, is operated by Haim Ganancia, who practises under the name Haim Physio. The service is home-visit physiotherapy from Calahonda to Estepona, Costa del Sol, Spain.",
        "Postal locality: 29680 Estepona, Málaga, Spain. Email: jaimeganancia@gmail.com. The full street address and the tax identification number are available on request. They are not printed here.",
      ],
    },
    {
      id: "qualifications",
      title: "Professional qualifications",
      paragraphs: [
        "Haim Ganancia is a physiotherapist registered with the Colegio Profesional de Fisioterapeutas de Andalucía, registration number 7595. The professional rules of that college, and the laws that govern physiotherapy in Spain and in Andalusia, apply to the care I provide.",
      ],
    },
    {
      id: "website",
      title: "Website",
      paragraphs: [
        "I own this website and use it so that patients can request a home visit. The pages are operated for that practice. They are not a general clinic directory and they do not offer emergency care. If you need urgent medical help, contact the emergency services.",
      ],
    },
    {
      id: "ip",
      title: "Intellectual property",
      paragraphs: [
        "The text of these legal pages, the name Haim Physio and the arrangement of this website belong to me, unless a credit says otherwise. You may read them and keep a copy for your own booking. You may not copy them for another service or present them as your own.",
      ],
    },
    {
      id: "use",
      title: "Acceptable use",
      paragraphs: [
        "Please use the website to request or manage a genuine appointment. Do not attempt to break the service, probe other patients' bookings, or submit information about a person who has not asked you to book for them, unless you are their parent, guardian or another person legally entitled to act for them.",
      ],
    },
    {
      id: "links",
      title: "External links",
      paragraphs: [
        "A link to the waiting list or to another site leaves this website. I am not responsible for the content of a page I do not operate. The privacy information for that page is its own.",
      ],
    },
    {
      id: "legislation",
      title: "Applicable legislation",
      paragraphs: [
        "Use of this website is governed by Spanish law, including Law 34/2002 on information-society services and electronic commerce, consumer legislation that applies to a patient who books as a consumer, and the healthcare legislation that applies to the visit itself.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: ["jaimeganancia@gmail.com"],
    },
  ],
};

const enCookies: LegalDocument = {
  kind: "COOKIES",
  version,
  title: "Cookie Policy",
  updatedLabel: "Last updated",
  updated: "20 December 2026",
  sections: [
    {
      id: "what",
      title: "What this page uses",
      paragraphs: [
        "The public booking pages do not use advertising or analytics cookies. I do not show a consent banner for a choice that does not exist. A banner will be added if I later switch on a non-essential cookie, and that cookie will stay off until you choose it.",
      ],
    },
    {
      id: "necessary",
      title: "Strictly necessary cookies",
      paragraphs: [
        "If I sign in to manage the practice, the site stores a sign-in cookie so that the account stays logged in. The cookie names follow the NextAuth pattern, with a __Secure- prefix when the site is served over HTTPS: session token, callback URL, CSRF token, PKCE verifier, state and nonce. The session token is HTTP-only. Patients booking a visit are not asked to create an account.",
        "These cookies are exempt from consent because the page cannot keep a signed-in session without them. They are not used to advertise.",
      ],
    },
    {
      id: "storage",
      title: "Local storage",
      paragraphs: [
        "The booking page may save your chosen time zone and time format in the browser (timeOption.preferredTimeZone) so that the times stay as you left them. It may also remember whether the calendar overlay was opened. After a successful booking, it may remember your name, email, telephone number and visit address in this browser so the next booking on this device can fill those fields. You can clear that saved contact from the booking form. This stays on your device. It is not sent to an advertising network.",
      ],
    },
    {
      id: "manage",
      title: "How to limit storage",
      paragraphs: [
        "You can delete cookies and site data in your browser settings. If you delete the sign-in cookie, I will need to sign in again. Deleting the time-zone entry only resets the clock display. Clearing the saved booking contact removes the name, email, telephone and address remembered for the next visit.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: ["Questions: jaimeganancia@gmail.com."],
    },
  ],
};

const esTerms: LegalDocument = {
  kind: "TERMS",
  version,
  title: "Condiciones de reserva",
  updatedLabel: "Última actualización",
  updated: "17 de diciembre de 2026",
  sections: [
    {
      id: "appointments",
      title: "Citas",
      paragraphs: [
        "Soy Haim Ganancia, fisioterapeuta colegiado en el Colegio Profesional de Fisioterapeutas de Andalucía con el número 7595. Atiendo exclusivamente a domicilio, de Calahonda a Estepona, en la Costa del Sol.",
        "La cita queda confirmada cuando recibe el correo de confirmación. Elegir una hora en esta página no la reserva hasta que ese correo se envía. Las horas se ofrecen según disponibilidad.",
        "Indíqueme su nombre, su correo electrónico, su teléfono y la dirección completa donde debo acudir. Si alguno de estos datos cambia, avíseme antes de la visita. Los necesito para localizarle y llegar al inmueble.",
      ],
    },
    {
      id: "cancellations",
      title: "Cancelaciones y cambios",
      paragraphs: [
        "Le ruego que me avise con al menos 24 horas si necesita cancelar o cambiar la cita. Utilice el enlace de gestión que figura en el correo de confirmación. Es la forma más segura de liberar esa hora.",
        "No aplico una penalización económica por cancelar. Si el aviso llega tarde, o si no puedo realizar la visita porque no consigo localizarle, es posible que después me resulte más difícil ofrecerle otra cita con poca antelación. Tendré en cuenta una enfermedad imprevista, una urgencia u otra circunstancia que no pudiera razonablemente prever.",
      ],
    },
    {
      id: "home-visits",
      title: "Visitas a domicilio",
      paragraphs: [
        "Todas las citas tienen lugar en su domicilio o en el alojamiento que reserve, dentro de la zona de Calahonda a Estepona. No atiendo en un centro.",
        "Deje, por favor, espacio suficiente, despejado y estable para una camilla portátil, y envíeme instrucciones claras de acceso: código, planta, aparcamiento o quién me recibirá. Indíqueme escaleras, animales u otro extremo que deba conocer para que la visita empiece con seguridad.",
        "Cualquier suplemento por desplazamiento fuera de la zona habitual se acuerda con usted antes de confirmar la cita. No se añade después.",
      ],
    },
    {
      id: "arrival",
      title: "Llegada y puntualidad",
      paragraphs: [
        "Organizo la ruta para llegar a la hora acordada. El tráfico en la Costa del Sol puede retrasarme en alguna ocasión. Si voy con retraso, me pondré en contacto con usted.",
        "Si la visita empieza tarde porque se me hace esperar en el inmueble, o porque el espacio no está preparado, es posible que tenga que terminar a la hora prevista para llegar a la siguiente persona.",
      ],
    },
    {
      id: "fees",
      title: "Honorarios y pago",
      paragraphs: [
        "Le comunico los honorarios de la visita antes de confirmar la cita. Esta página no fija una tarifa, porque el importe depende de la cita que elija.",
        "La forma de pago es la que acordemos antes de la visita. No cobro a través de esta página de reservas salvo que lo hayamos acordado y se muestre antes de confirmar.",
      ],
    },
    {
      id: "health",
      title: "Información sanitaria y consentimiento informado",
      paragraphs: [
        "Comuníqueme lo que pueda influir en el tratamiento: lesiones, intervenciones, síntomas, medicación y otra atención que esté recibiendo. Hágalo en las preguntas clínicas. El formulario general de reserva sirve para sus datos de contacto, la dirección y el acceso al inmueble. No escriba ahí una historia clínica.",
        "Antes del tratamiento le explicaré lo que propongo, de forma comprensible, y le pediré el consentimiento informado cuando la ley lo exija. Ese consentimiento clínico es distinto de estas condiciones y del aviso de privacidad.",
        "Puede rechazar una técnica o retirar su consentimiento al tratamiento en cualquier momento, también durante la visita. Retirar el consentimiento no borra por sí solo la historia clínica que estoy obligado a conservar.",
      ],
    },
    {
      id: "professional",
      title: "Actuación profesional",
      paragraphs: [
        "Actuaré con la diligencia exigible a un fisioterapeuta colegiado. La fisioterapia no garantiza un resultado concreto. La evolución depende de su estado y de factores ajenos a una sola visita.",
        "Nada de lo aquí escrito limita los derechos que le corresponden como consumidor o como paciente conforme al Derecho español, incluidos los que la ley declara irrenunciables. Sigo respondiendo de los daños personales causados por negligencia y de cualquier otra responsabilidad que la ley no permita excluir.",
      ],
    },
    {
      id: "privacy",
      title: "Privacidad y confidencialidad",
      paragraphs: [
        "Mantengo la confidencialidad de lo que me cuente sobre su salud, dentro del secreto profesional y de las excepciones legales. El uso de sus datos se explica en la Política de privacidad. Aceptar estas condiciones no es un consentimiento para tratar datos de salud ni para recibir publicidad.",
      ],
    },
    {
      id: "law",
      title: "Ley aplicable",
      paragraphs: [
        "Estas condiciones se rigen por la ley española. Si contrata como consumidor, puede reclamar ante los juzgados de su domicilio cuando la ley le reconozca ese fuero. Yo puedo reclamar ante esos juzgados o ante los de Málaga. Estas condiciones no imponen un arbitraje ni le privan de un derecho imperativo a acudir a los tribunales.",
      ],
    },
    {
      id: "contact",
      title: "Contacto",
      paragraphs: [
        "Para una duda sobre la cita o sobre estas condiciones: jaimeganancia@gmail.com. Haim Ganancia, fisioterapeuta, 29680 Estepona, Málaga, España. Sitio: https://book.haimphysio.com/",
      ],
    },
  ],
};

const esPrivacy: LegalDocument = {
  kind: "PRIVACY",
  version,
  title: "Política de privacidad",
  updatedLabel: "Última actualización",
  updated: "20 de diciembre de 2026",
  sections: [
    {
      id: "controller",
      title: "Responsable del tratamiento",
      paragraphs: [
        "El responsable es Haim Ganancia, fisioterapeuta colegiado en el Colegio Profesional de Fisioterapeutas de Andalucía con el número 7595. Ejerzo la profesión por cuenta propia. No soy un centro sanitario y no publico un número de autorización de centro.",
        "Localidad postal: 29680 Estepona, Málaga, España. Correo: jaimeganancia@gmail.com. Sitio: https://book.haimphysio.com/. Puede pedirme la dirección profesional completa.",
      ],
    },
    {
      id: "collect",
      title: "Información que recojo",
      paragraphs: [
        "Para organizar la visita a domicilio recojo su nombre, correo electrónico, teléfono, la dirección del domicilio o alojamiento, las instrucciones de acceso, la cita elegida y el historial de reservas conmigo. En el formulario de reserva no pido la fecha de nacimiento ni un documento de identidad.",
        "Los datos de salud son una categoría especial del artículo 9 del Reglamento (UE) 2016/679. Los recojo cuando hacen falta para la asistencia: síntomas, lesiones, intervenciones, medicación, la valoración, el tratamiento y la evolución. Compartálos en la conversación clínica o en el consentimiento informado, no en los campos generales de la reserva.",
        "Si firma un consentimiento informado electrónico, conservo la identificación que facilite, la firma trazada en pantalla, la versión del documento, la fecha y la hora de la firma, y el PDF firmado. Es una firma electrónica recabada por la consulta. No es una firma electrónica cualificada.",
        "La lista de espera, si decide apuntarse, se ofrece en una página distinta. Esta web de reservas no trata esa inscripción como consentimiento para el tratamiento ni para publicidad.",
      ],
    },
    {
      id: "use",
      title: "Cómo utilizo la información",
      paragraphs: [
        "Utilizo sus datos para concertar y prestar la visita, para escribirle sobre esa cita, para conservar la historia clínica que exige la ley y para proteger el servicio frente a un uso indebido. Reservar, acusar recibo de esta política, prestar el consentimiento clínico, apuntarse a una lista de espera y aceptar publicidad son decisiones separadas. No las agrupo. No envío publicidad por el hecho de reservar.",
      ],
      table: {
        caption: "Finalidad y base jurídica",
        headers: [
          "Finalidad",
          "Base ordinaria (artículo 6)",
          "Condición para datos de salud (artículo 9), cuando se usan",
        ],
        rows: [
          [
            "Concertar y realizar la cita que solicita",
            "Artículo 6.1.b), medidas precontractuales y ejecución del contrato",
            "Artículo 9.2.h), asistencia, junto con el artículo 9.3, secreto profesional",
          ],
          [
            "Conservar la historia clínica, incluido el consentimiento firmado",
            "Artículo 6.1.c), obligación legal",
            "Artículo 9.2.h) y artículo 9.3",
          ],
          [
            "Facilitarle esta información de privacidad",
            "Artículo 6.1.c). El acuse es constancia de que la ha leído, no un consentimiento para el tratamiento asistencial ni para los datos de salud",
            "No se usa como base de los datos de salud",
          ],
          [
            "Defender una reclamación",
            "Artículo 6.1.f), interés legítimo, o artículo 6.1.c) cuando la ley lo exija",
            "Artículo 9.2.f), si los datos de salud son necesarios para la reclamación",
          ],
          [
            "Seguridad del sitio y de las reservas",
            "Artículo 6.1.f), interés legítimo",
            "No se incorporan datos de salud a los registros de seguridad con esta finalidad",
          ],
          [
            "Lista de espera o un mensaje que no sea sobre su asistencia",
            "Artículo 6.1.a), consentimiento, y solo si se le pide por separado",
            "No se solicita en este formulario de reserva",
          ],
        ],
      },
    },
    {
      id: "confidentiality",
      title: "Secreto profesional y consentimiento informado",
      paragraphs: [
        "Le debo confidencialidad como profesional sanitario. El consentimiento informado clínico, cuando es exigible, es el previsto en la Ley 41/2002 de autonomía del paciente. No equivale a aceptar estas condiciones de reserva ni a acusar recibo de esta política.",
        "Puede retirar el consentimiento a un tratamiento. Interrumpiré esa técnica salvo que la ley me obligue a continuar o a conservar la historia ya existente. El documento firmado permanece en la historia clínica.",
      ],
    },
    {
      id: "processors",
      title: "Encargados y proveedores",
      paragraphs: [
        "Utilizo proveedores para el funcionamiento de la web de reservas y, cuando hace falta, de la historia clínica. No vendo datos personales. La lista se limita a proveedores que el programa utiliza o puede utilizar según su configuración. Solo menciono un contrato cuando lo he comprobado. No he verificado un contrato de encargo con los proveedores siguientes, y no afirmo que sus servidores estén en la Unión Europea.",
      ],
      table: {
        caption: "Proveedores",
        headers: ["Proveedor", "Función", "Información", "Ubicación y transferencia"],
        rows: [
          [
            "Railway",
            "Alojamiento de la web de reservas y de su base de datos",
            "Los datos de reserva y de cuenta que guarda el servicio",
            "La región no está verificada en esta política. No se afirma aquí una garantía de transferencia.",
          ],
          [
            "Envío de correo de la web de reservas",
            "Confirmación, avisos, cancelación y cambio de cita",
            "Nombre, contacto, hora y dirección de la visita. No las notas clínicas ni la firma",
            "El programa envía el correo por Resend si esa clave está configurada; si no, por el servidor SMTP que yo configure. El proveedor activo y su región no se dan aquí por cerrados.",
          ],
          [
            "Calendario conectado a mi cuenta profesional",
            "Para saber cuándo y dónde acudir",
            "Hora, nombre, correo, teléfono y dirección. No se incluyen notas clínicas, diagnósticos ni firmas",
            "Depende del calendario que conecte, que puede ser Calendario de Apple, Google Calendar u otro compatible. No se afirma que esté en la UE.",
          ],
          [
            "Mi aplicación de historia clínica",
            "Conserva la historia y, cuando el flujo de consentimiento está activo, el PDF firmado",
            "Los datos de identidad necesarios, el documento de consentimiento y la información clínica",
            "Se aloja aparte. La web de reservas en producción no envía consentimientos salvo que ese flujo se active de forma deliberada.",
          ],
          [
            "Sentry, si hay un DSN configurado",
            "Avisos de error del sitio",
            "Datos técnicos del error. El cuerpo de la reserva, las cookies y el correo se retiran antes del envío",
            "Sentry es una empresa fuera de la UE. Esta política no afirma una garantía de transferencia.",
          ],
          [
            "Brevo o Gmail, para los mensajes de la aplicación clínica",
            "Correo enviado desde la historia clínica cuando esa aplicación está configurada para enviarlo",
            "El contenido de ese mensaje",
            "Cuál esté activo depende de la configuración. Brevo está establecido en la UE. Gmail es un servicio de Google y puede suponer una transferencia fuera de la UE. No afirmo aquí un instrumento de transferencia firmado.",
          ],
        ],
      },
    },
    {
      id: "transfers",
      title: "Transferencias internacionales",
      paragraphs: [
        "Algunos proveedores pueden tratar información fuera del Espacio Económico Europeo. Esa transferencia necesita una garantía, como una decisión de adecuación o cláusulas contractuales tipo. Esta política no afirma que esas garantías estén ya formalizadas con un proveedor concreto. Mientras no confirme la región y la garantía, no describo el alojamiento como limitado a la UE.",
      ],
    },
    {
      id: "retention",
      title: "Conservación",
      paragraphs: [
        "No aplico el mismo plazo a todas las categorías, y este sitio no borra historias clínicas de forma automática.",
        "Los datos de la reserva se conservan el tiempo necesario para prestar la visita, atender una consulta sobre ella y cumplir el deber contable que corresponda a esa reserva.",
        "La historia clínica, incluidos los consentimientos informados firmados, se conserva como mínimo cinco años desde el fin de cada proceso asistencial, conforme al artículo 17 de la Ley 41/2002. El plazo es mayor si otra norma lo exige. Retirar el consentimiento no borra ese antecedente.",
        "Las facturas y la documentación contable se conservan durante los plazos del Derecho tributario y mercantil español. Esos plazos no coinciden con el de la historia clínica.",
        "Esta web de reservas no guarda inscripciones de lista de espera.",
        "Los registros técnicos y de seguridad se conservan el tiempo limitado necesario para proteger el servicio. Las copias de seguridad mantienen un duplicado hasta que se sobrescriben. El número exacto de días de registros y copias es un ajuste operativo y no se publica aquí como una cifra cerrada.",
      ],
    },
    {
      id: "security",
      title: "Seguridad",
      paragraphs: [
        "La web de reservas se sirve por HTTPS. El acceso a la cuenta profesional está autenticado. Los consentimientos firmados que guarda la aplicación clínica se cifran en reposo. Ningún sistema está libre de riesgo, y no alego una certificación que no tenga.",
      ],
    },
    {
      id: "rights",
      title: "Sus derechos",
      paragraphs: [
        "Puede solicitar acceso, rectificación, supresión cuando la ley lo permita, limitación y oposición. Puede solicitar la portabilidad cuando el tratamiento se base en un contrato o en el consentimiento y se realice por medios automatizados. Cuando una actividad se base en el consentimiento, puede retirarlo. También puede solicitar el acceso a la documentación clínica conforme a la Ley 41/2002.",
        "La supresión de la historia clínica puede denegarse cuando debo conservarla, incluido el plazo legal de conservación. Le explicaré el motivo si no puedo atender lo que pide.",
        "Respondo en el plazo de un mes. Ese plazo puede ampliarse otros dos meses si la solicitud es compleja o numerosa, y se lo comunicaré. La ley prevé otros límites, por ejemplo cuando la solicitud es manifiestamente infundada.",
        "Puede reclamar ante la Agencia Española de Protección de Datos, https://www.aepd.es/. Escribirme antes no le quita ese derecho.",
      ],
    },
    {
      id: "children",
      title: "Menores",
      paragraphs: [
        "El padre, la madre o el tutor legal puede reservar una visita para un menor y prestar el consentimiento clínico que la ley exija. No pido a un menor que acepte estas condiciones por sí mismo, ni uso este formulario para recoger sus datos con fines publicitarios.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies",
      paragraphs: [
        "Las páginas públicas de reserva solo usan cookies y almacenamiento necesarios para funcionar, como la cookie de sesión de mi propia cuenta, la zona horaria guardada y los datos de contacto recordados en su dispositivo después de una reserva. No uso cookies publicitarias. El detalle está en la Política de cookies. La analítica opcional no está activada en estas páginas.",
      ],
    },
    {
      id: "automated",
      title: "Decisiones automatizadas",
      paragraphs: [
        "No adopto decisiones que produzcan efectos jurídicos sobre usted, o que le afecten significativamente de modo similar, basadas únicamente en un tratamiento automatizado. La página de reservas no elabora un perfil para decidir la asistencia.",
      ],
    },
    {
      id: "legislation",
      title: "Normativa aplicable",
      paragraphs: [
        "Esta política se redacta conforme al Reglamento (UE) 2016/679, la Ley Orgánica 3/2018 de protección de datos y garantía de los derechos digitales, la Ley 41/2002 de autonomía del paciente y de documentación clínica, y la Ley 34/2002 de servicios de la sociedad de la información, junto con las normas profesionales del fisioterapeuta en Andalucía.",
      ],
    },
    {
      id: "changes",
      title: "Cambios de esta política",
      paragraphs: [
        "Si modifico esta política, publicaré la nueva versión en esta página con una fecha nueva. La versión cuyo recibo conste en su reserva es la que queda registrada. Una versión posterior no reescribe ese registro.",
      ],
    },
    {
      id: "contact",
      title: "Contacto",
      paragraphs: [
        "Para ejercer sus derechos, escriba a jaimeganancia@gmail.com. Indique la solicitud y, si la tiene, la cita a la que se refiere. Puede que necesite comprobar que escribo a la persona correcta antes de facilitar información clínica.",
      ],
    },
  ],
};

const esNotice: LegalDocument = {
  kind: "LEGAL_NOTICE",
  version,
  title: "Aviso legal",
  updatedLabel: "Última actualización",
  updated: "17 de diciembre de 2026",
  sections: [
    {
      id: "identity",
      title: "Prestador del servicio",
      paragraphs: [
        "Este sitio, https://book.haimphysio.com/, lo gestiona Haim Ganancia, que ejerce con el nombre Haim Physio. El servicio es fisioterapia a domicilio de Calahonda a Estepona, Costa del Sol, España.",
        "Localidad postal: 29680 Estepona, Málaga, España. Correo: jaimeganancia@gmail.com. La dirección completa y el número de identificación fiscal se facilitan previa solicitud. No se imprimen aquí.",
      ],
    },
    {
      id: "qualifications",
      title: "Titulación profesional",
      paragraphs: [
        "Haim Ganancia es fisioterapeuta colegiado en el Colegio Profesional de Fisioterapeutas de Andalucía, número 7595. La normativa de ese colegio, y las leyes que regulan la fisioterapia en España y en Andalucía, se aplican a la asistencia.",
      ],
    },
    {
      id: "website",
      title: "Sitio web",
      paragraphs: [
        "Este sitio me pertenece y sirve para que los pacientes soliciten una visita a domicilio. No es un directorio de clínicas ni ofrece atención de urgencia. Si necesita ayuda médica urgente, contacte con los servicios de emergencia.",
      ],
    },
    {
      id: "ip",
      title: "Propiedad intelectual",
      paragraphs: [
        "El texto de estas páginas, el nombre Haim Physio y la disposición del sitio me pertenecen, salvo que se indique otro crédito. Puede leerlos y guardar una copia para su reserva. No puede copiarlos para otro servicio ni presentarlos como propios.",
      ],
    },
    {
      id: "use",
      title: "Uso admitido",
      paragraphs: [
        "Utilice el sitio para solicitar o gestionar una cita real. No intente inutilizar el servicio, consultar la reserva de otra persona ni enviar datos de alguien que no le haya pedido que reserve por él, salvo que sea su padre, su madre, su tutor u otra persona legitimada.",
      ],
    },
    {
      id: "links",
      title: "Enlaces externos",
      paragraphs: [
        "Un enlace a la lista de espera o a otro sitio abandona esta web. No respondo del contenido de una página que no gestiono. La información de privacidad de esa página es la suya.",
      ],
    },
    {
      id: "legislation",
      title: "Normativa aplicable",
      paragraphs: [
        "El uso de este sitio se rige por la ley española, incluida la Ley 34/2002 de servicios de la sociedad de la información y de comercio electrónico, la normativa de consumo aplicable a quien reserva como consumidor, y la normativa sanitaria aplicable a la visita.",
      ],
    },
    {
      id: "contact",
      title: "Contacto",
      paragraphs: ["jaimeganancia@gmail.com"],
    },
  ],
};

const esCookies: LegalDocument = {
  kind: "COOKIES",
  version,
  title: "Política de cookies",
  updatedLabel: "Última actualización",
  updated: "20 de diciembre de 2026",
  sections: [
    {
      id: "what",
      title: "Qué utiliza esta página",
      paragraphs: [
        "Las páginas públicas de reserva no utilizan cookies publicitarias ni de analítica. No muestro un banner de consentimiento para una elección que no existe. Si más adelante activo una cookie no necesaria, permanecerá desconectada hasta que usted la acepte, y habrá un medio igual de visible para rechazarla.",
      ],
    },
    {
      id: "necessary",
      title: "Cookies estrictamente necesarias",
      paragraphs: [
        "Si inicio sesión para gestionar la consulta, el sitio guarda una cookie de sesión. Los nombres siguen el patrón de NextAuth, con el prefijo __Secure- cuando el sitio se sirve por HTTPS: session token, callback URL, CSRF, verificador PKCE, state y nonce. La cookie de sesión es HTTP-only. Quien reserva una visita no tiene que crear una cuenta.",
        "Estas cookies están exceptuadas del consentimiento porque la sesión no puede mantenerse sin ellas. No se usan para publicidad.",
      ],
    },
    {
      id: "storage",
      title: "Almacenamiento local",
      paragraphs: [
        "La página puede guardar en su navegador la zona horaria y el formato de hora elegidos (timeOption.preferredTimeZone), y si abrió la vista de calendario. Después de una reserva confirmada, también puede recordar en este navegador su nombre, correo, teléfono y dirección de la visita, para rellenar esos campos en la siguiente reserva de este dispositivo. Puede borrar esos datos guardados desde el formulario de reserva. Permanecen en su dispositivo. No se envían a una red publicitaria.",
      ],
    },
    {
      id: "manage",
      title: "Cómo limitar el almacenamiento",
      paragraphs: [
        "Puede borrar las cookies y los datos del sitio en el navegador. Si borra la cookie de sesión, tendré que volver a iniciar sesión. Borrar la zona horaria solo restablece la presentación de las horas. Borrar los datos de reserva guardados elimina el nombre, el correo, el teléfono y la dirección recordados para la siguiente visita.",
      ],
    },
    {
      id: "contact",
      title: "Contacto",
      paragraphs: ["Consultas: jaimeganancia@gmail.com."],
    },
  ],
};

const frTerms: LegalDocument = {
  kind: "TERMS",
  version,
  title: "Conditions de réservation",
  updatedLabel: "Dernière mise à jour",
  updated: "17 décembre 2026",
  sections: [
    {
      id: "appointments",
      title: "Rendez-vous",
      paragraphs: [
        "Je suis Haim Ganancia, kinésithérapeute inscrit au Colegio Profesional de Fisioterapeutas de Andalucía sous le numéro 7595. Je me déplace uniquement à domicile, de Calahonda à Estepona, sur la Costa del Sol.",
        "Le rendez-vous n'est confirmé que lorsque vous recevez le courriel de confirmation. Choisir un horaire sur ce site ne le réserve pas tant que ce courriel n'est pas envoyé. Les horaires sont proposés selon les disponibilités.",
        "Indiquez-moi votre nom, votre adresse électronique, votre téléphone et l'adresse complète du lieu où je dois me rendre. Si l'un de ces éléments change, prévenez-moi avant la visite. J'en ai besoin pour vous joindre et trouver le logement.",
      ],
    },
    {
      id: "cancellations",
      title: "Annulations et reports",
      paragraphs: [
        "Merci de me prévenir au moins 24 heures à l'avance si vous devez annuler ou déplacer un rendez-vous. Utilisez le lien de gestion qui figure dans le courriel de confirmation. C'est le moyen le plus sûr de libérer ce créneau.",
        "Je ne facture pas de frais d'annulation. Si l'annulation est tardive, ou si la visite ne peut pas avoir lieu parce que je ne parviens pas à vous joindre, il me sera peut-être plus difficile de vous proposer ensuite un autre rendez-vous à court préavis. Je tiendrai compte d'une maladie imprévue, d'une urgence ou d'une autre circonstance que vous ne pouviez pas raisonnablement prévoir.",
      ],
    },
    {
      id: "home-visits",
      title: "Visites à domicile",
      paragraphs: [
        "Tous les rendez-vous ont lieu à votre domicile ou dans le logement que vous réservez, dans la zone de Calahonda à Estepona. Je ne reçois pas en cabinet.",
        "Laissez un espace suffisant, dégagé et stable pour une table de traitement portable, et envoyez-moi des indications claires pour entrer : code, étage, stationnement ou personne qui m'accueillera. Signalez les escaliers, les animaux ou tout autre élément utile pour commencer la visite en sécurité.",
        "Tout supplément de déplacement en dehors de la zone habituelle est convenu avec vous avant la confirmation. Il n'est pas ajouté ensuite.",
      ],
    },
    {
      id: "arrival",
      title: "Arrivée et ponctualité",
      paragraphs: [
        "J'organise mon trajet pour arriver à l'heure convenue. La circulation sur la Costa del Sol peut parfois me retarder. Si je suis en retard, je vous contacte.",
        "Si la visite commence en retard parce que l'on me fait attendre sur place, ou parce que l'espace n'est pas prêt, elle peut devoir se terminer à l'heure initialement prévue afin que je puisse me rendre au rendez-vous suivant.",
      ],
    },
    {
      id: "fees",
      title: "Honoraires et paiement",
      paragraphs: [
        "Je vous indique les honoraires de la visite avant la confirmation. Cette page ne fixe pas de tarif, car le montant dépend du rendez-vous que vous choisissez.",
        "Le mode de paiement est celui que nous convenons avant la visite. Je n'encaisse pas par cette page de réservation, sauf si cela a été convenu et affiché avant votre confirmation.",
      ],
    },
    {
      id: "health",
      title: "Informations de santé et consentement éclairé",
      paragraphs: [
        "Indiquez-moi ce qui peut influencer le traitement : lésions, opérations, symptômes, médicaments et autres soins en cours. Faites-le dans les questions cliniques. Le formulaire général de réservation sert à vos coordonnées, à l'adresse et à l'accès au logement. N'y écrivez pas d'antécédents médicaux.",
        "Avant le traitement, j'explique ce que je propose, dans des termes que vous pouvez suivre, et je recueille votre consentement éclairé lorsque la loi l'exige. Ce consentement clinique est distinct des présentes conditions et de l'information sur la vie privée.",
        "Vous pouvez refuser une technique ou retirer votre consentement au traitement à tout moment, y compris pendant la visite. Retirer ce consentement n'efface pas, à lui seul, le dossier clinique que je dois conserver.",
      ],
    },
    {
      id: "professional",
      title: "Exercice professionnel",
      paragraphs: [
        "J'agis avec le soin attendu d'un kinésithérapeute inscrit. La kinésithérapie ne promet pas un résultat déterminé. L'évolution dépend de votre état et de facteurs extérieurs à une seule visite.",
        "Rien dans ces conditions ne limite les droits que vous tenez, en tant que consommateur ou en tant que patient, du droit espagnol, y compris les droits auxquels il n'est pas permis de renoncer. Je reste responsable d'un dommage corporel causé par une négligence et de toute autre responsabilité que la loi n'autorise pas à écarter.",
      ],
    },
    {
      id: "privacy",
      title: "Confidentialité",
      paragraphs: [
        "Je garde confidentiel ce que vous me dites sur votre santé, dans le cadre du secret professionnel et des exceptions prévues par la loi. L'usage de vos informations est décrit dans la Politique de confidentialité. Accepter ces conditions n'est pas un consentement au traitement des données de santé, ni un consentement à recevoir de la prospection.",
      ],
    },
    {
      id: "law",
      title: "Droit applicable",
      paragraphs: [
        "Ces conditions sont régies par le droit espagnol. Si vous contractez en tant que consommateur, vous pouvez saisir les tribunaux de votre domicile lorsque la loi vous reconnaît ce for. Je peux saisir ces tribunaux ou ceux de Málaga. Ces conditions n'imposent pas d'arbitrage et ne retirent aucun droit impératif d'agir en justice.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: [
        "Pour une question sur le rendez-vous ou sur ces conditions : jaimeganancia@gmail.com. Haim Ganancia, kinésithérapeute, 29680 Estepona, Málaga, Espagne. Site : https://book.haimphysio.com/",
      ],
    },
  ],
};

const frPrivacy: LegalDocument = {
  kind: "PRIVACY",
  version,
  title: "Politique de confidentialité",
  updatedLabel: "Dernière mise à jour",
  updated: "20 décembre 2026",
  sections: [
    {
      id: "controller",
      title: "Responsable du traitement",
      paragraphs: [
        "Le responsable est Haim Ganancia, kinésithérapeute inscrit au Colegio Profesional de Fisioterapeutas de Andalucía, numéro 7595. J'exerce à titre individuel. Je ne suis pas un établissement de santé et je ne publie pas de numéro d'autorisation d'établissement.",
        "Localité postale : 29680 Estepona, Málaga, Espagne. Courriel : jaimeganancia@gmail.com. Site : https://book.haimphysio.com/. Vous pouvez me demander l'adresse professionnelle complète.",
      ],
    },
    {
      id: "collect",
      title: "Informations que je collecte",
      paragraphs: [
        "Pour organiser la visite à domicile, je collecte votre nom, votre courriel, votre téléphone, l'adresse du domicile ou du logement, les indications d'accès, le rendez-vous choisi et l'historique des réservations avec moi. Le formulaire de réservation ne demande ni la date de naissance ni une pièce d'identité.",
        "Les données de santé sont une catégorie particulière au sens de l'article 9 du règlement (UE) 2016/679. Je les collecte lorsqu'elles sont nécessaires aux soins : symptômes, lésions, opérations, médicaments, l'évaluation, le traitement et l'évolution. Communiquez-les dans l'échange clinique ou lors du consentement éclairé, pas dans les champs généraux de réservation.",
        "Si vous signez un consentement éclairé électronique, je conserve l'identification que vous indiquez, la signature tracée à l'écran, la version du document, la date et l'heure de la signature, et le PDF signé. Il s'agit d'une signature électronique recueillie par le cabinet. Ce n'est pas une signature électronique qualifiée.",
        "La liste d'attente, si vous choisissez de vous y inscrire, est proposée sur une page distincte. Ce service de réservation ne traite pas cette inscription comme un consentement aux soins ou à la prospection.",
      ],
    },
    {
      id: "use",
      title: "Usage des informations",
      paragraphs: [
        "J'utilise vos informations pour organiser et réaliser la visite, vous écrire au sujet de ce rendez-vous, conserver le dossier clinique exigé par la loi et protéger le service contre un usage abusif. Réserver, accuser réception de cette politique, donner un consentement clinique, rejoindre une liste d'attente et accepter de la prospection sont des décisions séparées. Je ne les regroupe pas. Je n'envoie pas de prospection parce que vous avez réservé.",
      ],
      table: {
        caption: "Finalité et base juridique",
        headers: [
          "Finalité",
          "Base ordinaire (article 6)",
          "Condition pour les données de santé (article 9), lorsqu'elles sont utilisées",
        ],
        rows: [
          [
            "Organiser et réaliser le rendez-vous demandé",
            "Article 6, paragraphe 1, point b), mesures précontractuelles et exécution du contrat",
            "Article 9, paragraphe 2, point h), soins, avec l'article 9, paragraphe 3, secret professionnel",
          ],
          [
            "Conserver le dossier clinique, y compris un consentement signé",
            "Article 6, paragraphe 1, point c), obligation légale",
            "Article 9, paragraphe 2, point h), et article 9, paragraphe 3",
          ],
          [
            "Vous présenter cette information",
            "Article 6, paragraphe 1, point c). L'accusé est la trace que vous l'avez lue, pas un consentement aux soins ni au traitement des données de santé",
            "N'est pas la base des données de santé",
          ],
          [
            "Défendre une réclamation",
            "Article 6, paragraphe 1, point f), intérêts légitimes, ou point c) lorsque la loi l'exige",
            "Article 9, paragraphe 2, point f), si les données de santé sont nécessaires à la réclamation",
          ],
          [
            "Sécurité du site et des réservations",
            "Article 6, paragraphe 1, point f), intérêts légitimes",
            "Les données de santé ne sont pas placées dans les journaux de sécurité à cette fin",
          ],
          [
            "Liste d'attente ou message qui ne concerne pas vos soins",
            "Article 6, paragraphe 1, point a), consentement, et seulement si la question vous est posée à part",
            "Non demandé sur ce formulaire de réservation",
          ],
        ],
      },
    },
    {
      id: "confidentiality",
      title: "Secret professionnel et consentement éclairé",
      paragraphs: [
        "Je vous dois la confidentialité d'un professionnel de santé. Le consentement éclairé clinique, lorsqu'il est exigé, est celui prévu par la loi espagnole 41/2002 sur l'autonomie du patient. Il n'est pas l'acceptation de ces conditions de réservation, ni l'accusé de réception de cette politique.",
        "Vous pouvez retirer votre consentement à un traitement. J'interromprai cette technique, sauf si la loi m'oblige à la poursuivre ou à conserver le dossier déjà constitué. Le document signé reste dans le dossier clinique.",
      ],
    },
    {
      id: "processors",
      title: "Prestataires",
      paragraphs: [
        "Je fais appel à des prestataires pour faire fonctionner le site de réservation et, lorsque c'est nécessaire, le dossier clinique. Je ne vends pas d'informations personnelles. La liste se limite aux prestataires que le logiciel utilise ou peut utiliser selon sa configuration. Je ne mentionne un contrat que si je l'ai vérifié. Je n'ai pas vérifié d'accord de sous-traitance pour les prestataires ci-dessous, et je n'affirme pas que leurs serveurs se trouvent dans l'Union européenne.",
      ],
      table: {
        caption: "Prestataires",
        headers: ["Prestataire", "Rôle", "Informations", "Lieu et transfert"],
        rows: [
          [
            "Railway",
            "Hébergement du service de réservation et de sa base de données",
            "Les informations de réservation et de compte conservées par le service",
            "La région n'est pas vérifiée dans cette politique. Aucune garantie de transfert n'est affirmée ici.",
          ],
          [
            "Acheminement du courriel du service de réservation",
            "Confirmation, rappel, annulation et report",
            "Nom, coordonnées, horaire et adresse de la visite. Pas les notes cliniques ni la signature",
            "Le logiciel envoie le courriel par Resend si cette clé est configurée, sinon par le serveur SMTP que je configure. Le prestataire actif et sa région ne sont pas présentés ici comme établis.",
          ],
          [
            "Agenda connecté à mon compte professionnel",
            "Pour savoir quand et où me rendre",
            "Horaire, nom, courriel, téléphone et adresse. Les notes cliniques, diagnostics et signatures n'y figurent pas",
            "Selon l'agenda connecté, qui peut être Calendrier Apple, Google Agenda ou un autre agenda pris en charge. Non affirmé comme situé dans l'UE.",
          ],
          [
            "Mon application de dossier clinique",
            "Conserve le dossier et, lorsque le parcours de consentement est actif, le PDF signé",
            "Les éléments d'identité nécessaires, le document de consentement et les informations cliniques",
            "Hébergée à part. Le site de réservation en production n'envoie pas de consentements sauf si ce parcours est activé délibérément.",
          ],
          [
            "Sentry, si un DSN est configuré",
            "Rapports d'erreur du site",
            "Données techniques de l'erreur. Le corps de la réservation, les cookies et l'adresse électronique sont retirés avant l'envoi",
            "Sentry est une société hors de l'UE. Cette politique n'affirme pas de garantie de transfert.",
          ],
          [
            "Brevo ou Gmail, pour les messages de l'application clinique",
            "Courriel envoyé depuis le dossier clinique lorsque cette application est configurée pour l'envoyer",
            "Le contenu de ce message",
            "Le service actif dépend de la configuration. Brevo est établi dans l'UE. Gmail est un service de Google et peut impliquer un transfert hors de l'UE. Je n'affirme pas ici d'instrument de transfert signé.",
          ],
        ],
      },
    },
    {
      id: "transfers",
      title: "Transferts internationaux",
      paragraphs: [
        "Certains prestataires peuvent traiter des informations en dehors de l'Espace économique européen. Un tel transfert exige une garantie, telle qu'une décision d'adéquation ou des clauses contractuelles types. Cette politique n'affirme pas que ces garanties sont déjà en place pour un prestataire nommé. Tant que je n'ai pas confirmé la région et la garantie, je ne décris pas l'hébergement comme limité à l'UE.",
      ],
    },
    {
      id: "retention",
      title: "Durées de conservation",
      paragraphs: [
        "Je n'applique pas la même durée à chaque catégorie, et ce site ne supprime pas automatiquement les dossiers cliniques.",
        "Les données de réservation sont conservées le temps nécessaire pour réaliser la visite, répondre à une question à son sujet et respecter l'obligation comptable qui s'y attache.",
        "Le dossier clinique, y compris les consentements éclairés signés, est conservé au moins cinq ans à compter de la fin de chaque épisode de soins, conformément à l'article 17 de la loi 41/2002. Une durée plus longue s'applique si une autre règle l'exige. Retirer le consentement n'efface pas cet historique.",
        "Les factures et pièces comptables sont conservées pendant les délais du droit fiscal et commercial espagnol. Ces délais ne sont pas ceux du dossier clinique.",
        "Ce service de réservation ne conserve pas les inscriptions à une liste d'attente.",
        "Les journaux techniques et de sécurité sont conservés pendant une durée limitée, nécessaire à la protection du service. Les sauvegardes gardent une copie jusqu'à leur remplacement. Le nombre exact de jours n'est pas publié ici comme un engagement chiffré.",
      ],
    },
    {
      id: "security",
      title: "Sécurité",
      paragraphs: [
        "Le site de réservation est servi en HTTPS. L'accès au compte professionnel est authentifié. Les consentements signés conservés dans l'application clinique sont chiffrés au repos. Aucun procédé n'est sans risque, et je n'invoque pas une certification que je ne détiens pas.",
      ],
    },
    {
      id: "rights",
      title: "Vos droits",
      paragraphs: [
        "Vous pouvez demander l'accès, la rectification, l'effacement lorsque la loi le permet, la limitation et l'opposition. Vous pouvez demander la portabilité lorsque le traitement est fondé sur un contrat ou sur un consentement et qu'il est effectué par des moyens automatisés. Lorsqu'une activité est fondée sur le consentement, vous pouvez le retirer. Vous pouvez aussi demander l'accès à votre documentation clinique au titre de la loi 41/2002.",
        "L'effacement d'un dossier clinique peut être refusé lorsque je dois le conserver, y compris pendant le délai légal. J'expliquerai le motif si je ne peux pas faire droit à votre demande.",
        "Je réponds dans un délai d'un mois. Ce délai peut être prolongé de deux mois lorsque la demande est complexe ou nombreuse, et je vous en informe. La loi prévoit d'autres limites, par exemple lorsque la demande est manifestement infondée.",
        "Vous pouvez introduire une réclamation auprès de l'Agencia Española de Protección de Datos, https://www.aepd.es/. M'écrire d'abord ne retire pas ce droit.",
      ],
    },
    {
      id: "children",
      title: "Mineurs",
      paragraphs: [
        "Un parent ou le tuteur légal peut réserver une visite pour un enfant et donner le consentement clinique exigé par la loi. Je ne demande pas à un enfant d'accepter ces conditions pour son propre compte, et je n'utilise pas ce formulaire pour collecter ses données à des fins de prospection.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies",
      paragraphs: [
        "Les pages publiques de réservation n'utilisent que des cookies et un stockage nécessaires au fonctionnement, comme le cookie de session de mon propre compte, le fuseau horaire enregistré et les coordonnées mémorisées sur votre appareil après une réservation. Je n'utilise pas de cookies publicitaires. Le détail figure dans la Politique relative aux cookies. L'analytique facultative n'est pas activée sur ces pages.",
      ],
    },
    {
      id: "automated",
      title: "Décisions automatisées",
      paragraphs: [
        "Je ne prends pas de décision produisant des effets juridiques à votre égard, ou vous affectant de manière significative de façon similaire, fondée exclusivement sur un traitement automatisé. La page de réservation ne établit pas de profil pour décider des soins.",
      ],
    },
    {
      id: "legislation",
      title: "Textes applicables",
      paragraphs: [
        "Cette politique est rédigée au regard du règlement (UE) 2016/679, de la loi organique espagnole 3/2018 sur la protection des données, de la loi 41/2002 sur l'autonomie du patient et la documentation clinique, et de la loi 34/2002 sur les services de la société de l'information, ainsi que des règles professionnelles applicables à un kinésithérapeute en Andalousie.",
      ],
    },
    {
      id: "changes",
      title: "Modifications de cette politique",
      paragraphs: [
        "Si je modifie cette politique, je publie la nouvelle version sur cette page avec une nouvelle date. La version dont vous avez accusé réception est celle enregistrée avec votre réservation. Une version ultérieure ne réécrit pas cet enregistrement.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: [
        "Pour exercer vos droits, écrivez à jaimeganancia@gmail.com. Décrivez la demande et, si vous en avez un, le rendez-vous concerné. Je peux avoir besoin de vérifier que j'écris à la bonne personne avant de communiquer une information clinique.",
      ],
    },
  ],
};

const frNotice: LegalDocument = {
  kind: "LEGAL_NOTICE",
  version,
  title: "Mentions légales",
  updatedLabel: "Dernière mise à jour",
  updated: "17 décembre 2026",
  sections: [
    {
      id: "identity",
      title: "Éditeur du service",
      paragraphs: [
        "Ce site, https://book.haimphysio.com/, est exploité par Haim Ganancia, qui exerce sous le nom Haim Physio. Le service est la kinésithérapie à domicile de Calahonda à Estepona, Costa del Sol, Espagne.",
        "Localité postale : 29680 Estepona, Málaga, Espagne. Courriel : jaimeganancia@gmail.com. L'adresse complète et le numéro d'identification fiscale sont communiqués sur demande. Ils ne sont pas imprimés ici.",
      ],
    },
    {
      id: "qualifications",
      title: "Qualification professionnelle",
      paragraphs: [
        "Haim Ganancia est kinésithérapeute inscrit au Colegio Profesional de Fisioterapeutas de Andalucía, numéro 7595. Les règles de ce collège, et les lois qui régissent la kinésithérapie en Espagne et en Andalousie, s'appliquent aux soins.",
      ],
    },
    {
      id: "website",
      title: "Site",
      paragraphs: [
        "Ce site m'appartient et permet aux patients de demander une visite à domicile. Ce n'est pas un annuaire de cabinets et il ne fournit pas de soins d'urgence. Si vous avez besoin d'une aide médicale urgente, contactez les services d'urgence.",
      ],
    },
    {
      id: "ip",
      title: "Propriété intellectuelle",
      paragraphs: [
        "Le texte de ces pages, le nom Haim Physio et la présentation du site m'appartiennent, sauf mention contraire. Vous pouvez les lire et en garder une copie pour votre réservation. Vous ne pouvez pas les copier pour un autre service ni les présenter comme les vôtres.",
      ],
    },
    {
      id: "use",
      title: "Usage acceptable",
      paragraphs: [
        "Utilisez le site pour demander ou gérer un rendez-vous réel. N'essayez pas de compromettre le service, de consulter la réservation d'une autre personne, ni de transmettre les informations d'une personne qui ne vous a pas demandé de réserver pour elle, sauf si vous êtes son parent, son tuteur ou une autre personne habilitée.",
      ],
    },
    {
      id: "links",
      title: "Liens externes",
      paragraphs: [
        "Un lien vers la liste d'attente ou vers un autre site quitte celui-ci. Je ne réponds pas du contenu d'une page que je n'exploite pas. L'information sur la vie privée de cette page est la sienne.",
      ],
    },
    {
      id: "legislation",
      title: "Droit applicable",
      paragraphs: [
        "L'usage de ce site est régi par le droit espagnol, y compris la loi 34/2002 sur les services de la société de l'information et le commerce électronique, la réglementation de la consommation applicable à un patient qui réserve en tant que consommateur, et la réglementation sanitaire applicable à la visite.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: ["jaimeganancia@gmail.com"],
    },
  ],
};

const frCookies: LegalDocument = {
  kind: "COOKIES",
  version,
  title: "Politique relative aux cookies",
  updatedLabel: "Dernière mise à jour",
  updated: "20 décembre 2026",
  sections: [
    {
      id: "what",
      title: "Ce que cette page utilise",
      paragraphs: [
        "Les pages publiques de réservation n'utilisent pas de cookies publicitaires ni de mesure d'audience. Je n'affiche pas de bandeau de consentement pour un choix qui n'existe pas. Si j'active plus tard un cookie non nécessaire, il restera bloqué tant que vous ne l'aurez pas accepté, et le refus sera aussi accessible que l'acceptation.",
      ],
    },
    {
      id: "necessary",
      title: "Cookies strictement nécessaires",
      paragraphs: [
        "Lorsque je me connecte pour gérer le cabinet, le site enregistre un cookie de session. Les noms suivent le modèle NextAuth, avec le préfixe __Secure- lorsque le site est servi en HTTPS : jeton de session, URL de retour, jeton CSRF, vérificateur PKCE, state et nonce. Le jeton de session est HTTP-only. La personne qui réserve n'a pas à créer de compte.",
        "Ces cookies sont dispensés de consentement parce que la session ne peut pas être maintenue sans eux. Ils ne servent pas à de la publicité.",
      ],
    },
    {
      id: "storage",
      title: "Stockage local",
      paragraphs: [
        "La page peut enregistrer dans votre navigateur le fuseau horaire et le format d'heure choisis (timeOption.preferredTimeZone), ainsi que l'ouverture du calendrier. Après une réservation confirmée, elle peut aussi mémoriser dans ce navigateur votre nom, votre courriel, votre téléphone et l'adresse de la visite, afin de remplir ces champs lors de la réservation suivante sur cet appareil. Vous pouvez effacer ces informations depuis le formulaire de réservation. Elles restent sur votre appareil. Elles ne sont pas envoyées à un réseau publicitaire.",
      ],
    },
    {
      id: "manage",
      title: "Limiter ce stockage",
      paragraphs: [
        "Vous pouvez effacer les cookies et les données du site dans les réglages du navigateur. Si vous effacez le cookie de session, je devrai me reconnecter. Effacer le fuseau horaire ne fait que rétablir l'affichage des heures. Effacer les informations de réservation enregistrées supprime le nom, le courriel, le téléphone et l'adresse mémorisés pour la visite suivante.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      paragraphs: ["Questions : jaimeganancia@gmail.com."],
    },
  ],
};

export const legalDocuments: Record<LegalLanguage, Record<LegalDocumentKind, LegalDocument>> = {
  en: { TERMS: enTerms, PRIVACY: enPrivacy, LEGAL_NOTICE: enNotice, COOKIES: enCookies },
  es: { TERMS: esTerms, PRIVACY: esPrivacy, LEGAL_NOTICE: esNotice, COOKIES: esCookies },
  fr: { TERMS: frTerms, PRIVACY: frPrivacy, LEGAL_NOTICE: frNotice, COOKIES: frCookies },
};

export const legalPaths: Record<LegalDocumentKind, string> = {
  TERMS: "/booking-terms",
  PRIVACY: "/privacy",
  LEGAL_NOTICE: "/legal-notice",
  COOKIES: "/cookies",
};

const navLabels: Record<LegalLanguage, Record<LegalDocumentKind, string>> = {
  en: {
    TERMS: "Booking Terms & Conditions",
    PRIVACY: "Privacy Policy",
    LEGAL_NOTICE: "Legal notice",
    COOKIES: "Cookie Policy",
  },
  es: {
    TERMS: "Condiciones de reserva",
    PRIVACY: "Política de privacidad",
    LEGAL_NOTICE: "Aviso legal",
    COOKIES: "Política de cookies",
  },
  fr: {
    TERMS: "Conditions de réservation",
    PRIVACY: "Politique de confidentialité",
    LEGAL_NOTICE: "Mentions légales",
    COOKIES: "Politique relative aux cookies",
  },
};

export function legalNav(language: LegalLanguage) {
  return (Object.keys(legalPaths) as LegalDocumentKind[]).map((kind) => ({
    kind,
    href: `${legalPaths[kind]}?lang=${language}`,
    label: navLabels[language][kind],
  }));
}

export const backToBookingLabel: Record<LegalLanguage, string> = {
  en: "Back to booking",
  es: "Volver a la reserva",
  fr: "Retour à la réservation",
};

export const contentsLabel: Record<LegalLanguage, string> = {
  en: "On this page",
  es: "En esta página",
  fr: "Sur cette page",
};
