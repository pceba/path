/**
 * Plain-Spanish explanation of each ranking reason. The Rust matcher (`cw-match`) returns short
 * sentences ("coincide: SQL, Python"); this turns each into what matched and from which field of
 * the profile, so nobody has to guess what "sector: consultoría" means. The prefixes below are
 * pinned to the Rust strings by `reasons.test.ts`; a reason this file does not know is shown as
 * the engine wrote it, never dropped.
 */
export type Explained = {
  /** Short label, the part to scan. */
  title: string;
  /** One sentence: what matched and in which field of the profile. `null` for unknown reasons. */
  detail: string | null;
};

const FIELD = {
  industries: "«Sectores que te interesan»",
  roles: "«Puestos que buscas»",
  skills: "«Habilidades»",
  locations: "«Ciudades»",
  remote: "«Trabajo en remoto»",
} as const;

function explainOne(reason: string): Explained {
  let rest: string | null;

  if ((rest = after(reason, "sector: "))) {
    return {
      title: `Sector: ${rest}`,
      detail: `Está en un sector que marcaste en ${FIELD.industries}.`,
    };
  }
  if ((rest = after(reason, "puesto: "))) {
    return {
      title: `Puesto: ${rest}`,
      detail: `El título de la oferta se parece a lo que escribiste en ${FIELD.roles}.`,
    };
  }
  if ((rest = after(reason, "coincide: "))) {
    return {
      title: `Habilidades que nombra: ${rest}`,
      detail: `El título de la oferta nombra estas habilidades de tu campo ${FIELD.skills}.`,
    };
  }
  if ((rest = after(reason, "tus habilidades sirven en "))) {
    const [sector = "", skills = ""] = splitOnce(rest, ": ");
    return {
      title: `Habilidades útiles en ${sector}: ${skills}`,
      detail: `Tu campo ${FIELD.skills} las incluye y se usan en ese sector, aunque la oferta no las nombre.`,
    };
  }
  if (reason === "ubicación: en remoto") {
    return {
      title: "Se puede hacer en remoto",
      detail: `Es remota y marcaste «Prefiero remoto» en ${FIELD.remote}, así que la ciudad no pesa.`,
    };
  }
  if ((rest = after(reason, "ubicación: "))) {
    return {
      title: `Ciudad: ${rest}`,
      detail: `Está en una de las ciudades de tu campo ${FIELD.locations}.`,
    };
  }
  if (reason === "se puede hacer en remoto") {
    return {
      title: "Se puede hacer en remoto",
      detail: `Marcaste «Prefiero remoto» en ${FIELD.remote}.`,
    };
  }
  if (reason === "presencial, como prefieres") {
    return {
      title: "Presencial",
      detail: `Marcaste «Prefiero presencial» en ${FIELD.remote}.`,
    };
  }
  return { title: reason, detail: null };
}

const after = (text: string, prefix: string): string | null =>
  text.startsWith(prefix) && text.length > prefix.length ? text.slice(prefix.length) : null;

const splitOnce = (text: string, sep: string): [string, string] => {
  const at = text.indexOf(sep);
  return at < 0 ? [text, ""] : [text.slice(0, at), text.slice(at + sep.length)];
};

/**
 * Explain every reason of one posting. A remote posting for someone who wants remote work fires
 * two engine reasons about the same fact; they are shown once.
 */
export function explainReasons(reasons: string[]): Explained[] {
  const hasRemoteLocation = reasons.includes("ubicación: en remoto");
  return reasons
    .filter((r) => !(hasRemoteLocation && r === "se puede hacer en remoto"))
    .map(explainOne);
}
