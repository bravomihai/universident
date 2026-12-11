import type { Language } from "./language";

type Translation = { name: string; description: string };

const treatments: Record<string, Record<Exclude<Language, "ro">, Translation>> = {
  consultatie: {
    en: { name: "Dental consultation", description: "An overall assessment of your oral health and a discussion of next steps." },
    fr: { name: "Consultation dentaire", description: "Bilan général de votre santé bucco-dentaire et définition des prochaines étapes." },
  },
  igienizare: {
    en: { name: "Dental cleaning", description: "Scaling, professional polishing and other procedures to remove plaque and tartar." },
    fr: { name: "Nettoyage dentaire", description: "Détartrage, polissage professionnel et autres soins pour retirer la plaque et le tartre." },
  },
  "carii-si-obturatii": {
    en: { name: "Cavities and fillings", description: "Assessment and treatment of tooth decay with fillings and restorations." },
    fr: { name: "Caries et obturations", description: "Évaluation et traitement des caries par obturation ou restauration dentaire." },
  },
  "tratament-de-canal": {
    en: { name: "Root canal treatment", description: "Endodontic treatment for infection or inflammation inside the tooth." },
    fr: { name: "Traitement de canal", description: "Soins endodontiques pour traiter une infection ou une inflammation à l’intérieur de la dent." },
  },
  "afectiuni-gingivale": {
    en: { name: "Gum conditions", description: "Assessment and treatment of gum and periodontal conditions." },
    fr: { name: "Affections des gencives", description: "Évaluation et traitement des affections gingivales et parodontales." },
  },
  "protetica-dentara": {
    en: { name: "Dental prosthetics", description: "Consultations and treatment for crowns, bridges, dentures and other prosthetic restorations." },
    fr: { name: "Prothèses dentaires", description: "Consultations et soins pour les couronnes, bridges, appareils et autres restaurations prothétiques." },
  },
  "stomatologie-pediatrica": {
    en: { name: "Paediatric dentistry", description: "Dental consultations and care tailored to children and adolescents." },
    fr: { name: "Dentisterie pédiatrique", description: "Consultations et soins dentaires adaptés aux enfants et aux adolescents." },
  },
  "chirurgie-dento-alveolara": {
    en: { name: "Dentoalveolar surgery", description: "Assessment and dental surgery, including extractions." },
    fr: { name: "Chirurgie dento-alvéolaire", description: "Évaluation et interventions chirurgicales dentaires, dont les extractions." },
  },
  ortodontie: {
    en: { name: "Orthodontics", description: "Assessment of tooth alignment and bite, and follow-up for orthodontic treatment." },
    fr: { name: "Orthodontie", description: "Évaluation de l’alignement des dents et de l’occlusion, et suivi des traitements orthodontiques." },
  },
};

// Older appointments and reviews retain the catalog name as a snapshot.
const treatmentSlugsByName = new Map([
  ["Consultație", "consultatie"],
  ["Igienizare", "igienizare"],
  ["Igienizare dentară", "igienizare"],
  ["Carii și obturații", "carii-si-obturatii"],
  ["Tratament de canal", "tratament-de-canal"],
  ["Afecțiuni gingivale", "afectiuni-gingivale"],
  ["Protetică dentară", "protetica-dentara"],
  ["Stomatologie pediatrică", "stomatologie-pediatrica"],
  ["Chirurgie dento-alveolară", "chirurgie-dento-alveolara"],
  ["Ortodonție", "ortodontie"],
]);

export function treatmentSnapshotName(name: string, language: Language) {
  const slug = treatmentSlugsByName.get(name);
  return slug ? treatmentName({ name, slug }, language) : name;
}

export function treatmentSnapshotDescription(name: string, description: string, language: Language) {
  const slug = treatmentSlugsByName.get(name);
  return slug
    ? treatmentDescription({ name, slug, catalogDescription: description, studentDescription: null }, language)
    : description;
}

type TreatmentName = { slug: string; name: string };
type TreatmentDetails = TreatmentName & { studentDescription: string | null; catalogDescription: string };

export function treatmentName(treatment: TreatmentName, language: Language) {
  return (language === "ro" ? undefined : treatments[treatment.slug]?.[language]?.name) ?? treatment.name;
}

export function treatmentDescription(treatment: TreatmentDetails, language: Language) {
  const translation = language === "ro" ? undefined : treatments[treatment.slug]?.[language]?.description;
  return treatment.studentDescription ?? translation ?? treatment.catalogDescription;
}

export function catalogDescriptionText(treatment: TreatmentDetails, language: Language) {
  const original = treatment.catalogDescription;
  const text = treatmentDescription({ ...treatment, studentDescription: null }, language);
  return { original, originalLanguage: "ro" as const, translation: text !== original ? text : null };
}
